// Draws the 1200x630 pictures of shared links. Letters are drawn as shapes from the site's own fonts, so
// Vietnamese accents never depend on the fonts of the server.
import { readFile } from "node:fs/promises";
import path from "node:path";
import opentype from "opentype.js";
import sharp from "sharp";

export const WIDTH = 1200;
export const HEIGHT = 630;
const KIT = path.join(process.cwd(), "netlify/picture-kit"); // shipped with the function, see netlify.toml
const NIGHT = "#0c1511";
const CREAM = "#f3efe3";
const SOFT = "#b3c0b6";
const ORANGE = "#ec6a1f";
const LEFT = 72;

const loaded = new Map();
const once = (name, make) => {
  if (!loaded.has(name)) loaded.set(name, make());
  return loaded.get(name);
};
const fontFiles = (face) =>
  once(face, () =>
    Promise.all(
      ["latin", "latin-ext", "vietnamese"].map(async (subset) => {
        const file = await readFile(path.join(KIT, `fonts/${face}-${subset}.ttf`));
        return opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
      })
    )
  );
export const kitPhoto = (name) => readFile(path.join(KIT, `photos/${name}.webp`));

// The fonts are split by alphabet: every letter comes from the first file that has it.
const glyphsOf = (fonts, text) =>
  [...text.normalize("NFC").replace(/\u00a0/g, " ")].map((letter) => {
    const font = fonts.find((one) => one.charToGlyphIndex(letter) > 0);
    return { font: font || fonts[0], glyph: (font || fonts[0]).charToGlyph(font ? letter : " ") };
  });
const widthOf = (fonts, text, size, spacing = 0) =>
  glyphsOf(fonts, text).reduce((sum, { font, glyph }) => sum + (glyph.advanceWidth / font.unitsPerEm) * size + spacing * size, 0);

const line = (fonts, text, { x, y, size, color, spacing = 0 }) => {
  let at = x;
  const shapes = glyphsOf(fonts, text).map(({ font, glyph }) => {
    const shape = glyph.getPath(at, y, size).toPathData(2);
    at += (glyph.advanceWidth / font.unitsPerEm + spacing) * size;
    return shape;
  });
  return `<path fill="${color}" d="${shapes.join("")}"/>`;
};

const wrap = (fonts, text, size, width, spacing) =>
  text.split(/ +/).filter(Boolean).reduce((lines, word) => {
    const last = lines.at(-1);
    if (last && widthOf(fonts, `${last} ${word}`, size, spacing) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);

// Names that read badly when a line breaks inside them.
const keepTogether = (text) => text.replace(/con hươu|nội địa Đức/gi, (name) => name.replace(/ /g, "\u00a0"));

// The largest size at which the title keeps to `maxLines` lines and no word sticks out.
const fitTitle = (fonts, title, width, sizes, maxLines) => {
  for (const size of sizes) {
    const lines = wrap(fonts, title, size, width, -0.02);
    if (lines.length <= maxLines && lines.every((one) => widthOf(fonts, one, size, -0.02) <= width)) return { size, lines };
  }
  const size = sizes.at(-1);
  return { size, lines: wrap(fonts, title, size, width, -0.02).slice(0, maxLines) };
};

// Title, one line under it, and the shop's sign at the bottom, as one see-through layer.
const words = async ({ title, note, width }) => {
  const small = note?.length > 12 ? 32 : 46; // a volume is short and matters; a sentence is quieter
  const [heading, body] = await Promise.all([fontFiles("heading"), fontFiles("body")]);
  const { size, lines } = fitTitle(heading, keepTogether(title), width, [104, 96, 88, 80, 72, 64, 56], 3);
  const step = size * 1.08; // room for the marks above and below Vietnamese capitals
  const notes = note ? wrap(body, note, small, width) : [];
  const height = lines.length * step + (notes.length ? 22 + notes.length * small * 1.35 : 0);
  let y = (HEIGHT - 110 - height) / 2 + size * 0.86 + 14;
  const parts = [];
  for (const one of lines) {
    parts.push(line(heading, one, { x: LEFT - 3, y, size, color: CREAM, spacing: -0.02 }));
    y += step;
  }
  y += 22 - size * 0.86 + small * 0.94;
  for (const one of notes) {
    parts.push(line(body, one, { x: LEFT, y, size: small, color: SOFT }));
    y += small * 1.35;
  }
  const foot = HEIGHT - 62;
  const adult = widthOf(body, "18+", 24);
  parts.push(line(body, "JagerTheJager Shop", { x: LEFT + 74, y: foot, size: 28, color: CREAM }));
  const after = LEFT + 74 + widthOf(body, "JagerTheJager Shop", 28) + 24;
  parts.push(`<rect x="${after}" y="${foot - 30}" width="${adult + 28}" height="40" rx="20" fill="none" stroke="${ORANGE}" stroke-width="2.5"/>`);
  parts.push(line(body, "18+", { x: after + 14, y: foot - 1.5, size: 24, color: ORANGE }));
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${parts.join("")}</svg>`);
};

const svg = (inside) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${inside}</svg>`);

// The photo fills the right side and melts into the dark page on its left edge.
const photoSide = async (photo, { left = 540, position = "centre" } = {}) => {
  const width = WIDTH - left;
  const fade = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.12" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.8"/><stop offset="0.42" stop-color="#fff"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`
  );
  // First the crop, then the fade: sharp would otherwise do both on the uncropped photo.
  const filled = await sharp(photo, { limitInputPixels: 50_000_000 }).rotate().resize(width, HEIGHT, { fit: "cover", position }).removeAlpha().png().toBuffer();
  const input = await sharp(filled).ensureAlpha().composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
  return { input, left, top: 0 };
};

/**
 * @param {object} picture
 * @param {string} picture.title
 * @param {string} [picture.note] one or two short lines under the title
 * @param {Buffer} [picture.photo] fills the right side
 * @param {string} [picture.position] which part of the photo to keep
 * @param {number} [picture.left] where the photo begins
 * @param {{input: Buffer, left: number, top: number}[]} [picture.layers] art of its own, under the words
 * @param {string} [picture.glow] colour of the light behind the art
 */
export const drawPicture = async ({ title, note, photo, position, left, layers = [], glow = "#1f3a2c", textWidth }) => {
  const back = svg(
    `<defs><radialGradient id="g" cx="0.74" cy="0.5" r="0.62"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="${NIGHT}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>`
  );
  const mark = await once("mark", async () => sharp(await readFile(path.join(KIT, "mark.webp"))).resize(58, 58).png().toBuffer());
  return sharp(back)
    .composite([
      ...(photo ? [await photoSide(photo, { left, position })] : []),
      ...layers,
      { input: await words({ title, note, width: textWidth || 560 }) },
      { input: mark, left: LEFT - 2, top: HEIGHT - 62 - 38 },
    ])
    .flatten({ background: NIGHT })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
};
