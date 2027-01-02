// The picture of a finished climb, to be saved or sent along with the link: the player's lion in
// mid-leap in front of a red sun, yellow mai in the corner, the points big and the nickname under them.
import gold from "../../assets/lion/leap-gold.webp";
import red from "../../assets/lion/leap-red.webp";
import teal from "../../assets/lion/leap-teal.webp";
import { verdictOf, withName } from "./challenge";
import { JUMPS, stageOf } from "./engine";

const LIONS = { red, gold, teal };
const WIDTH = 1080, HEIGHT = 1350, EDGE = 80;
const FONT = '"Bricolage Grotesque Variable", "Be Vietnam Pro", sans-serif';
const CREAM = "#fff3dc", GOLD = "#ffc83d";

const load = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

const fade = (c, [x0, y0, x1, y1], stops) => {
  const paint = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, color]) => paint.addColorStop(at, color));
  return paint;
};

// Five round petals around a darker heart, each flower turned so that no two look stamped.
const blossom = (c, x, y, size, turn) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  for (let i = 0; i < 5; i += 1) {
    c.save();
    c.rotate((i * Math.PI * 2) / 5);
    c.fillStyle = fade(c, [0, 0, 0, -size], [[0, "#f2a10c"], [0.45, "#ffc928"], [1, "#ffe680"]]);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-size * 0.75, -size * 0.35, -size * 0.55, -size * 1.08, 0, -size);
    c.bezierCurveTo(size * 0.55, -size * 1.08, size * 0.75, -size * 0.35, 0, 0);
    c.fill();
    c.restore();
  }
  for (let i = 0; i < 10; i += 1) {
    const angle = (i * Math.PI) / 5 + 0.2, far = size * (i % 2 ? 0.34 : 0.26);
    c.fillStyle = "#b4530a";
    c.beginPath();
    c.arc(Math.cos(angle) * far, Math.sin(angle) * far, size * 0.055, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
};

const bud = (c, x, y, size) => {
  c.fillStyle = "#7c9a2e";
  c.beginPath();
  c.ellipse(x, y + size * 0.5, size * 0.5, size * 0.6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#ffd44d";
  c.beginPath();
  c.ellipse(x, y, size * 0.6, size * 0.8, 0, 0, Math.PI * 2);
  c.fill();
};

const TWIGS = [ // width, start, curve
  [15, [1100, 40], [960, 60, 900, 130, 760, 110]],
  [9, [930, 95], [900, 160, 880, 190, 890, 250]],
  [9, [1100, 190], [1040, 210, 1020, 270, 1000, 330]],
  [6, [820, 118], [760, 60, 720, 60, 670, 40]],
];
const FLOWERS = [[1010, 70, 54, 0.2], [905, 118, 44, 0.9], [780, 104, 36, 0.4], [890, 232, 34, 1.3], [1040, 232, 42, 0.7], [1000, 322, 30, 0.1], [700, 48, 26, 1]];
const BUDS = [[752, 128, 15], [838, 70, 14], [660, 38, 12], [942, 190, 13], [985, 372, 11]];
const drawMai = (c) => {
  c.strokeStyle = "#95583a";
  c.lineCap = "round";
  TWIGS.forEach(([width, start, curve]) => {
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(...start);
    c.bezierCurveTo(...curve);
    c.stroke();
  });
  FLOWERS.forEach((flower) => blossom(c, ...flower));
  BUDS.forEach((one) => bud(c, ...one));
};

// A post of the climb: a red pole with gold rings and a flat top to land on.
const drawPost = (c, x, y, width) => {
  const half = width / 2, pole = width * 0.3;
  const brass = (reach) => fade(c, [x - reach, 0, x + reach, 0], [[0, "#8a5a10"], [0.35, "#ffd257"], [1, "#7a4b0c"]]);
  c.fillStyle = fade(c, [x - pole, 0, x + pole, 0], [[0, "#5c0b0e"], [0.35, "#c22a20"], [1, "#4a070a"]]);
  c.fillRect(x - pole, y, pole * 2, HEIGHT - y);
  c.fillStyle = brass(pole);
  [70, 92, 250, 272].forEach((down) => c.fillRect(x - pole, y + down, pole * 2, 8));
  c.fillStyle = brass(half);
  c.beginPath();
  c.ellipse(x, y + 26, half, half * 0.24, 0, 0, Math.PI);
  c.ellipse(x, y, half, half * 0.24, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = "#a81c1a";
  c.beginPath();
  c.ellipse(x, y, half, half * 0.24, 0, 0, Math.PI * 2);
  c.fill();
};

/**
 * Draws the climb `{ score, jump, ending, skin, name }` and, when it answers a friend's challenge, how
 * it stands against `rival` (called `friend`). Resolves to a JPEG file.
 */
export const drawPicture = async ({ score, jump, ending, skin, name, rival, friend, t }) => {
  const [lion] = await Promise.all([load(LIONS[skin] || red), document.fonts?.load(`800 64px ${FONT}`, "Lân").catch(() => {})]);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const c = canvas.getContext("2d");

  c.fillStyle = fade(c, [0, 0, 0, HEIGHT], [[0, "#4a0a12"], [0.55, "#6e0f14"], [1, "#240509"]]);
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = fade(c, [0, 180, 0, 940], [[0, "#e8402a"], [1, "#a3161a"]]);
  c.beginPath();
  c.arc(640, 590, 348, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = GOLD;
  c.lineWidth = 5;
  c.beginPath();
  c.arc(640, 590, 370, 0, Math.PI * 2);
  c.stroke();

  drawPost(c, 395, 946, 210);
  drawPost(c, 965, 770, 180);
  c.fillStyle = fade(c, [0, 930, 0, 1080], [[0, "rgba(36, 5, 9, 0)"], [1, "rgba(36, 5, 9, 0.97)"]]);
  c.fillRect(0, 930, WIDTH, HEIGHT - 930);
  c.drawImage(lion, 350, 165, 525, 780);
  drawMai(c);

  // Writes one line and returns its width; one that is too long gets smaller instead of running off.
  const write = (text, x, y, size, color, weight = 800) => {
    const room = WIDTH - EDGE - x;
    c.fillStyle = color;
    c.font = `${weight} ${size}px ${FONT}`;
    const wide = c.measureText(text).width;
    if (wide > room) c.font = `${weight} ${Math.floor((size * room) / wide)}px ${FONT}`;
    c.fillText(text, x, y);
    return Math.min(wide, room);
  };
  const number = (n) => n.toLocaleString("vi-VN");

  t("lionPictureTitle").split("|").forEach((line, i) => write(line, EDGE, 122 + i * 64, 58, CREAM));
  write("JagerTheJager Shop", EDGE, 234, 28, "#e9b9a0", 600);
  const wide = write(number(score), EDGE - 6, 1160, 190, GOLD);
  write(t("lionPicturePoints"), EDGE + wide + 14, 1160, 54, GOLD);
  const place = ending === "top" ? t("lionPictureTop") : t("lionPicturePlace").replace("{n}", jump).replace("{place}", t(`lionStage_${stageOf(Math.min(jump, JUMPS - 1))}`));
  write(name ? `${name}: ${place}` : place.charAt(0).toUpperCase() + place.slice(1), EDGE, 1226, 40, CREAM, 600);
  const dare = rival ? withName(t(`lionPicture_${verdictOf({ score }, rival)}`), friend).replace("{n}", number(Math.abs(score - rival.score))) : t("lionPictureDare");
  write(dare, EDGE, 1284, 40, GOLD);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  return new File([blob], `mai-hoa-thung-${score}.jpg`, { type: "image/jpeg" });
};
