// Draws the running game on a canvas. Knows nothing about scores or rules: it is handed a game from
// engine.js and shows it. Lengths are in world units, the same ones the engine uses.
import blossom from "../../assets/game/blossom.webp";
import deer from "../../assets/game/deer.webp";
import envelope from "../../assets/game/envelope.webp";
import firecracker from "../../assets/game/firecracker.webp";
import goat from "../../assets/game/goat.webp";
import jar from "../../assets/game/jar.webp";
import kumquat from "../../assets/game/kumquat.webp";
import village from "../../assets/game/village.webp";
import { OBSTACLES, RUNNER } from "./engine";

const SOURCES = { blossom, deer, envelope, firecracker, goat, jar, kumquat, village };
const FRAMES = 8; // frame 8 of each sheet is the jump
const SPRITE_SCALE = 0.36;
const DRAWN_HEIGHT = { jar: 54, kumquat: 84, firecracker: 42, envelope: 48, blossom: 46 };
const GROUND = 92; // height of the paving under the runner, more on tall screens
const VILLAGE = { height: 300, speed: 0.3 };
const FONT = '"Bricolage Grotesque Variable", "Be Vietnam Pro", sans-serif';

const load = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

export const loadArt = async () => {
  const names = Object.keys(SOURCES);
  const images = await Promise.all(names.map((name) => load(SOURCES[name])));
  return Object.fromEntries(names.map((name, i) => [name, images[i]]));
};

// The village sits back in the dark so the runner and the obstacles stand out.
const dimmed = (image) => {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgb(30 6 12 / 0.34)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
};

const PAVING = { w: 160, colours: ["#5b2a1c", "#63301f", "#532518", "#5f2c1d"] };
const drawPaving = (ground) => {
  const canvas = document.createElement("canvas");
  canvas.width = PAVING.w * 2;
  canvas.height = ground * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#32120d";
  ctx.fillRect(0, 0, PAVING.w, ground);
  // Rows get taller towards the viewer.
  for (let y = 7, h = 17, row = 0; y < ground; y += h, h = Math.round(h * 1.4), row++) {
    const w = PAVING.w / 2;
    for (let i = -1; i < 3; i++) {
      ctx.fillStyle = PAVING.colours[(row * 2 + (i + 2) % 2) % 4];
      ctx.fillRect(i * w + (row % 2) * (w / 2) + 1, y, w - 2, h - 2);
    }
  }
  ctx.fillStyle = "#c2683a";
  ctx.fillRect(0, 0, PAVING.w, 3);
  ctx.fillStyle = "#8d4527";
  ctx.fillRect(0, 3, PAVING.w, 3);
  return canvas;
};

// Always the same number for the same i, between 0 and 1.
const spread = (i, salt) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export const createPainter = (canvas, art, { reduce = false } = {}) => {
  const ctx = canvas.getContext("2d");
  const back = dimmed(art.village);
  let scale = 1, width = 0, height = 0, ground = GROUND, paving, sky;

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    // Wide screens see far ahead, upright phones at least 600 units.
    const css = Math.max(w / 1200, Math.min(w / 600, h / 560));
    scale = css * ratio;
    width = w / css;
    height = h / css;
    ground = GROUND + Math.round(Math.max(0, height - 900) * 0.4);
    paving = drawPaving(ground);
    sky = ctx.createLinearGradient(0, 0, 0, height - ground);
    sky.addColorStop(0, "#12060d");
    sky.addColorStop(0.55, "#3b0d15");
    sky.addColorStop(1, "#8a3418");
  };

  const drawStars = () => {
    ctx.fillStyle = "#ffe6c4";
    for (let i = 0; i < 46; i++) {
      ctx.globalAlpha = 0.2 + 0.5 * spread(i, 1);
      const size = 1 + 1.4 * spread(i, 2);
      ctx.fillRect(spread(i, 3) * width, spread(i, 4) * (height - ground) * 0.6, size, size);
    }
    ctx.globalAlpha = 1;
  };

  // Two fireworks take turns, each at a new place every time.
  const drawFireworks = (time) => {
    for (let k = 0; k < 2; k++) {
      const clock = time / 2.6 + k * 0.5;
      const turn = Math.floor(clock), age = clock - turn;
      if (age > 0.75) continue;
      const x = (0.15 + 0.75 * spread(turn, 5 + k)) * width;
      const y = (0.1 + 0.28 * spread(turn, 7 + k)) * (height - ground);
      const open = 1 - (1 - age / 0.75) ** 3;
      const radius = (60 + 50 * spread(turn, 9 + k)) * open;
      ctx.strokeStyle = ["#ffc65a", "#ff7a4a", "#ffe3b0"][turn % 3];
      ctx.globalAlpha = 0.75 * (1 - age / 0.75);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, r = radius * (i % 2 ? 1 : 0.72);
        const drop = 26 * age * age;
        ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78 + drop);
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r + drop);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const drawHills = (run) => {
    const base = height - ground;
    ctx.fillStyle = "#2b0a10";
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= width + 20; x += 20) {
      const p = (x + run * 0.08) / 170;
      ctx.lineTo(x, base - 96 - 34 * Math.sin(p) - 20 * Math.sin(p * 2.3 + 1));
    }
    ctx.lineTo(width + 20, base);
    ctx.fill();
  };

  const tiled = (image, shift, w, top, h) => {
    for (let x = -(shift % w); x < width; x += w) ctx.drawImage(image, x, top, w + 0.6, h);
  };

  const drawPetals = (time, run) => {
    ctx.fillStyle = "#e88a98"; // pink, so nobody takes them for a prize
    for (let i = 0; i < 12; i++) {
      const fall = 30 + 26 * spread(i, 11);
      const span = height - ground + 40;
      const y = ((spread(i, 12) * span + time * fall) % span) - 20;
      const across = width + 60;
      const x = ((((spread(i, 13) * across - run * 0.6 + 22 * Math.sin(time * 1.3 + i)) % across) + across) % across) - 30;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(x, y, 4, 2.4, time * 1.6 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const shadow = (x, w, strength = 0.4) => {
    ctx.fillStyle = `rgb(10 2 4 / ${strength})`;
    ctx.beginPath();
    ctx.ellipse(x, height - ground + 7, w, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const place = (name, x, bottom) => {
    const h = DRAWN_HEIGHT[name], w = (h * art[name].width) / art[name].height;
    ctx.drawImage(art[name], x - w / 2, height - ground - bottom - h, w, h);
  };

  const drawRunner = (name, run, y, hidden) => {
    const sheet = art[name];
    const w = sheet.width / (FRAMES + 1), h = sheet.height;
    const frame = y > 0 ? FRAMES : Math.floor(run / 20) % FRAMES;
    const middle = RUNNER.x + RUNNER.w / 2;
    shadow(middle, 38 - Math.min(y / 12, 18), 0.42);
    if (hidden) return;
    ctx.drawImage(
      sheet, frame * w, 0, w, h,
      middle - (w * SPRITE_SCALE) / 2, height - ground - y - h * SPRITE_SCALE + 5, w * SPRITE_SCALE, h * SPRITE_SCALE
    );
  };

  const drawEffects = (effects, time, run) => {
    ctx.textAlign = "center";
    effects.forEach(({ kind, text, x, y, at }) => {
      const age = time - at;
      const sx = x - run, sy = height - ground - y;
      if (kind === "prize") {
        ctx.globalAlpha = Math.max(0, 1 - age / 0.7);
        ctx.font = `800 26px ${FONT}`;
        ctx.fillStyle = "#ffe08a";
        ctx.fillText(text, Math.max(sx, 40), sy - 26 - age * 60);
        if (!reduce) {
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            ctx.fillRect(sx + Math.cos(a) * age * 90 - 2, sy + Math.sin(a) * age * 90 - 2, 4, 4);
          }
        }
      }
      ctx.globalAlpha = 1;
    });
  };

  const drawCount = (text) => {
    ctx.textAlign = "center";
    ctx.font = `800 120px ${FONT}`;
    ctx.fillStyle = "#f3efe3";
    ctx.fillText(text, width / 2, height * 0.42);
  };

  // `run` and `y` are where the runner is right now, between two steps of the game.
  const draw = ({ game, run, y, runner, time, effects = [], shake = 0, count }) => {
    if (!sky) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (shake > 0 && !reduce) ctx.translate(Math.sin(time * 90) * 7 * shake, Math.cos(time * 70) * 4 * shake);
    ctx.fillStyle = sky;
    ctx.fillRect(-10, -10, width + 20, height + 20);
    drawStars();
    if (!reduce) drawFireworks(time);
    drawHills(run);
    const w = (VILLAGE.height * back.width) / back.height;
    tiled(back, run * VILLAGE.speed + w * 0.16, w, height - ground - VILLAGE.height + 6, VILLAGE.height);
    tiled(paving, run, PAVING.w, height - ground, ground);

    game?.obstacles.forEach(({ kind, x }) => {
      const middle = x + OBSTACLES[kind].w / 2 - run;
      if (middle < -80 || middle > width + 80) return;
      shadow(middle, OBSTACLES[kind].w * 0.62);
      place(kind, middle, -3);
    });
    game?.prizes.forEach(({ id, kind, x, y: up }) => {
      const sx = x - run;
      if (sx < -60 || sx > width + 60) return;
      place(kind, sx, up - DRAWN_HEIGHT[kind] / 2 + (reduce ? 0 : 3 * Math.sin(time * 4 + id)));
    });
    // Blinks while a hit cannot hurt again.
    const safe = game && !game.over && game.tick < game.safeUntil;
    drawRunner(runner, run, y, safe && Math.floor(game.tick / 6) % 2 === 1);
    if (!reduce) drawPetals(time, run);
    drawEffects(effects, time, run);
    if (count) drawCount(count);
  };

  return { resize, draw };
};
