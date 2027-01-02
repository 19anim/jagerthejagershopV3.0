// A picture to send or save: the paper of the card with the code that opens it. Only the receiver's name is on it.
import qrcode from "qrcode-generator";
import { INKS, artOf } from "./art";

const WIDE = 864, HIGH = 1440, TILE = 520, TOP = 606;
const load = (src) => new Promise((done, fail) => {
  const image = new Image();
  image.onload = () => done(image);
  image.onerror = fail;
  image.src = src;
});

/** Which squares of the code are dark, as rows of booleans. */
export const codeOf = (text) => {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (__, x) => code.isDark(y, x)));
};

export const paintQrCard = async (canvas, { url, design, title, help }) => {
  const c = canvas.getContext?.("2d");
  if (!c) return;
  const [paper] = await Promise.all([load(artOf(design).paper), document.fonts?.load(`700 60px Charm`, title)]);
  [canvas.width, canvas.height] = [WIDE, HIGH];
  c.drawImage(paper, 0, 0, WIDE, HIGH);
  c.fillStyle = "#fffaf0";
  c.beginPath();
  c.roundRect?.((WIDE - TILE) / 2, TOP, TILE, TILE, 26);
  if (!c.roundRect) c.rect((WIDE - TILE) / 2, TOP, TILE, TILE);
  c.fill();
  const rows = codeOf(url), step = Math.floor(TILE / (rows.length + 8)), edge = Math.round((WIDE - step * rows.length) / 2), down = TOP + Math.round((TILE - step * rows.length) / 2);
  c.fillStyle = "#3a0806";
  rows.forEach((row, y) => row.forEach((isDark, x) => isDark && c.fillRect(edge + x * step, down + y * step, step, step)));
  c.fillStyle = INKS[design];
  c.textAlign = "center";
  let size = 74;
  do {
    size -= 2;
    c.font = `700 ${size}px Charm, serif`;
  } while (size > 30 && c.measureText(title).width > WIDE - 200);
  c.fillText(title, WIDE / 2, TOP + TILE + 106);
  c.font = `500 30px "Be Vietnam Pro", Arial, sans-serif`;
  c.fillText(help, WIDE / 2, TOP + TILE + 172);
};
