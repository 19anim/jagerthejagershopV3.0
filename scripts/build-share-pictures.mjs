// Draws the fixed preview pictures in public/share: node scripts/build-share-pictures.mjs [name...]
// Products and categories are drawn when asked for, see netlify/functions/share-picture.js.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { drawPicture, kitPhoto } from "../netlify/lib/picture.js";
import { GAME_TEXT, TEXT } from "../src/utils/page-text.js";

const asset = (name) => readFile(`src/assets/${name}`);
const art = async (name, { width, height, left, top, turn = 0, source }) => {
  let image = sharp(source || (await asset(name))).resize({ width, height, fit: "inside" });
  if (turn) image = sharp(await image.png().toBuffer()).rotate(turn, { background: "#0000" });
  const { data, info } = await image.png().toBuffer({ resolveWithObject: true });
  // sharp refuses art that hangs over the edge, so it is cut to the picture first.
  const from = { left: Math.max(0, -left), top: Math.max(0, -top) };
  const size = { width: Math.min(info.width - from.left, 1200 - Math.max(0, left)), height: Math.min(info.height - from.top, 630 - Math.max(0, top)) };
  return { input: await sharp(data).extract({ ...from, ...size }).png().toBuffer(), left: Math.max(0, left), top: Math.max(0, top) };
};
const cut = async (name, region) => sharp(await asset(name)).extract(region).toBuffer();
// Part of a wide village drawing, standing on the lower edge and melting into the dark on its left.
const village = async (name, left) => {
  const fade = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="354"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.3" stop-color="#fff"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>');
  const part = await sharp(await cut(`game/${name}.webp`, { left, top: 0, width: 976, height: 480 })).resize(720, 354).extract({ left: 0, top: 0, width: 600, height: 354 }).png().toBuffer();
  return { input: await sharp(part).composite([{ input: fade, blend: "dest-in" }]).png().toBuffer(), left: 600, top: 276 };
};
// The stag is a strip of nine steps, 260 wide each.
const deer = async (place = { height: 320, left: 830, top: 290 }) => art("", { ...place, source: await cut("game/deer.webp", { left: 260, top: 0, width: 260, height: 322 }) });

const game = (kind) => (locale) => ({ title: GAME_TEXT[locale][kind][0], note: { vi: "Trò chơi của JagerTheJager Shop", en: "A game by JagerTheJager Shop" }[locale] });
const page = (kind, note) => (locale) => ({ title: TEXT[locale][kind][0], note: note?.[locale] });

const PICTURES = {
  home: {
    words: (locale) => ({
      title: { vi: "Ở đây iem bán thuốc ho con\u00a0hươu", en: "Stag herbal liqueur, delivered" }[locale],
      note: { vi: "Giao tận nơi ở TP. Hồ Chí Minh, gửi đi toàn quốc", en: "Ho Chi Minh City, and shipped nationwide" }[locale],
    }),
    glow: "#54301a",
    layers: () => Promise.all([art("home/hero-bottle.webp", { height: 820, left: 760, top: -60, turn: 9 })]),
  },
  products: { words: page("products", { vi: "Từ chai 20ml tới chai 1 lít", en: "From 20ml to a full litre" }), photo: () => kitPhoto("goc"), position: "left" },
  shop3d: {
    words: page("shop3d", { vi: "Xem cận cảnh từng chai", en: "Walk around and look closer" }),
    photo: () => cut("home/shop3d.webp", { left: 640, top: 40, width: 740, height: 706 }),
  },
  challenge: {
    words: page("challenge", { vi: "Vào xem ai leo cao hơn", en: "Who climbs higher on the posts?" }),
    photo: () => cut("lion/band.webp", { left: 1020, top: 0, width: 943, height: 900 }),
  },
  "game-lion": { words: game("lion"), photo: () => cut("lion/card.webp", { left: 290, top: 0, width: 670, height: 640 }) },
  "game-night": { words: game("night"), photo: () => cut("night/band-guest.webp", { left: 400, top: 0, width: 1048, height: 1000 }) },
  "game-tet": {
    words: game("tet"),
    glow: "#6b2317",
    layers: () => Promise.all([art("season/mai.webp", { width: 760, left: 560, top: -70 }), art("season/lantern.webp", { height: 300, left: 640, top: -40 }), deer({ height: 350, left: 850, top: 262 })]),
  },
  "game-christmas": { words: game("christmas"), glow: "#23406b", layers: () => Promise.all([village("scene-christmas", 560), art("season/garland.webp", { width: 760, left: 500, top: -50 }), deer()]) },
  "game-midautumn": { words: game("midautumn"), glow: "#4a3a1c", layers: () => Promise.all([art("season/full-moon.webp", { width: 330, left: 790, top: 30 }), village("scene-midautumn", 560), deer()]) },
  "game-halloween": { words: game("halloween"), glow: "#3d2358", layers: () => Promise.all([art("season/full-moon.webp", { width: 300, left: 830, top: 30 }), village("scene-halloween", 200), deer()]) },
};

await mkdir("public/share", { recursive: true });
const wanted = process.argv.slice(2);
for (const [name, { words, photo, layers, ...look }] of Object.entries(PICTURES)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const parts = { photo: await photo?.(), layers: await layers?.() };
  for (const locale of ["vi", "en"]) await writeFile(`public/share/${name}-${locale}.jpg`, await drawPicture({ ...words(locale), ...look, ...parts }));
  console.log(name);
}
