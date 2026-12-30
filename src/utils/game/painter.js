// Draws the running game on a canvas. Knows nothing about scores or rules: it is handed a game from
// engine.js and shows it. Lengths are in world units, the same ones the engine uses.
import deer from "../../assets/game/deer.webp";
import goat from "../../assets/game/goat.webp";
import gold from "../../assets/game/gold.webp";
import { MAGNET_TICKS, OBSTACLES, PARTY_TICKS, RUNNER } from "./engine";
import { SKINS } from "./skins";

const RUNNERS = { deer, goat, gold };
const FRAMES = 8; // frame 8 of each sheet is the jump
const SPRITE_SCALE = 0.36;
const GROUND = 92; // height of the paving under the runner, more on tall screens
const SCENE = { height: 300, speed: 0.3 };
const SKY_TICKS = 2100; // how long each sky lasts
const SKY_BLEND = 300;
const FONT = '"Bricolage Grotesque Variable", "Be Vietnam Pro", sans-serif';
const BANNER_SECONDS = 1.5;

const load = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

export const loadArt = async (theme) => {
  const { art, scene, moon } = SKINS[theme];
  const sources = { scene, ...(moon && { moon }), ...RUNNERS, ...Object.fromEntries(Object.entries(art).map(([kind, [src]]) => [kind, src])) };
  const names = Object.keys(sources);
  const images = await Promise.all(names.map((name) => load(sources[name])));
  return Object.fromEntries(names.map((name, i) => [name, images[i]]));
};

// The houses sit back in the dark so the runner and the obstacles stand out.
const dimmed = (image, tint) => {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
};

const PAVING_WIDTH = 160;
const drawPaving = (ground, { base, stones, edge }) => {
  const canvas = document.createElement("canvas");
  canvas.width = PAVING_WIDTH * 2;
  canvas.height = ground * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, PAVING_WIDTH, ground);
  // Rows get taller towards the viewer.
  for (let y = 7, h = 17, row = 0; y < ground; y += h, h = Math.round(h * 1.4), row++) {
    const w = PAVING_WIDTH / 2;
    for (let i = -1; i < 3; i++) {
      ctx.fillStyle = stones[(row * 2 + (i + 2) % 2) % 4];
      ctx.fillRect(i * w + (row % 2) * (w / 2) + 1, y, w - 2, h - 2);
    }
  }
  edge.forEach((colour, i) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, i * 3, PAVING_WIDTH, 3);
  });
  return canvas;
};

// Always the same number for the same i, between 0 and 1.
const spread = (i, salt) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, part) => {
  const from = channels(a), to = channels(b);
  return `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * part)).join(" ")})`;
};

export const createPainter = (canvas, art, { theme, reduce = false } = {}) => {
  const ctx = canvas.getContext("2d");
  const skin = SKINS[theme];
  const back = dimmed(art.scene, skin.tint);
  let scale = 1, width = 0, height = 0, ground = GROUND, paving;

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
    paving = drawPaving(ground, skin.paving);
  };

  const halo = (x, y, size, colour, strength) => {
    const light = ctx.createRadialGradient(x, y, size * 0.08, x, y, size);
    light.addColorStop(0, `rgb(${colour} / ${strength})`);
    light.addColorStop(1, `rgb(${colour} / 0)`);
    ctx.fillStyle = light;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  };

  const drawSky = (tick) => {
    const turn = Math.floor(tick / SKY_TICKS), into = tick - turn * SKY_TICKS;
    const now = skin.skies[turn % skin.skies.length], next = skin.skies[(turn + 1) % skin.skies.length];
    const part = Math.max(0, into - (SKY_TICKS - SKY_BLEND)) / SKY_BLEND;
    const sky = ctx.createLinearGradient(0, 0, 0, height - ground);
    [0, 0.55, 1].forEach((stop, i) => sky.addColorStop(stop, mix(now[i], next[i], part)));
    ctx.fillStyle = sky;
    ctx.fillRect(-10, -10, width + 20, height + 20);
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

  const drawMoon = () => {
    const size = Math.min(230, height * 0.34), x = width * 0.68, y = Math.max(36, (height - ground) * 0.12);
    halo(x + size / 2, y + size / 2, size, "255 236 190", 0.26);
    ctx.globalAlpha = 0.9;
    ctx.drawImage(art.moon, x, y, size, size);
    ctx.globalAlpha = 1;
  };

  // Fireworks take turns, each at a new place every time.
  const drawFireworks = (time, count) => {
    for (let k = 0; k < count; k++) {
      const clock = time / 2.6 + k / count;
      const turn = Math.floor(clock), age = clock - turn;
      if (age > 0.75) continue;
      const x = (0.15 + 0.75 * spread(turn, 5 + k)) * width;
      const y = (0.1 + 0.28 * spread(turn, 7 + k)) * (height - ground);
      const open = 1 - (1 - age / 0.75) ** 3;
      const radius = (60 + 50 * spread(turn, 9 + k)) * open;
      ctx.strokeStyle = ["#ffc65a", "#ff7a4a", "#ffe3b0"][(turn + k) % 3];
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
    ctx.fillStyle = skin.hills;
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

  // Petals and leaves tumble, snow falls straighter, sky lanterns rise.
  const drawDrift = (time, run) => {
    const { kind, colour } = skin.drift;
    const rises = kind === "lantern";
    const count = { snow: 42, lantern: 9 }[kind] || 12;
    const span = height - ground + 40, across = width + 60;
    ctx.fillStyle = colour;
    for (let i = 0; i < count; i++) {
      const way = spread(i, 12) * span + time * ((rises ? 12 : 30) + 26 * spread(i, 11));
      const y = (rises ? span - (way % span) : way % span) - 20;
      const drag = rises ? 0.12 : 0.6;
      const x = ((((spread(i, 13) * across - run * drag + 22 * Math.sin(time * 1.3 + i)) % across) + across) % across) - 30;
      ctx.globalAlpha = kind === "snow" ? 0.4 + 0.4 * spread(i, 14) : 0.6;
      ctx.beginPath();
      if (kind === "snow") ctx.arc(x, y, 1.4 + 2 * spread(i, 15), 0, Math.PI * 2);
      else if (rises) ctx.rect(x, y, 8, 11);
      else ctx.ellipse(x, y, kind === "leaf" ? 6 : 4, 2.6, time * 1.6 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const shadow = (x, w, strength = 0.4) => {
    ctx.fillStyle = `rgb(6 2 6 / ${strength})`;
    ctx.beginPath();
    ctx.ellipse(x, height - ground + 7, w, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const place = (kind, x, bottom, grow = 1) => {
    const h = skin.art[kind][1] * grow, w = (h * art[kind].width) / art[kind].height;
    ctx.drawImage(art[kind], x - w / 2, height - ground - bottom - h, w, h);
  };

  // Hangs from a cord that goes up out of the picture, and sways a little.
  const drawHanging = (id, x, time) => {
    const cord = height - ground - OBSTACLES.hang.from + 6;
    const h = skin.art.hang[1], w = (h * art.hang.width) / art.hang.height;
    ctx.save();
    ctx.translate(x, 0);
    if (!reduce) ctx.rotate(0.012 * Math.sin(time * 2.2 + id));
    ctx.strokeStyle = "rgb(243 239 227 / 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, cord - h + 3);
    ctx.stroke();
    ctx.drawImage(art.hang, -w / 2, cord - h, w, h);
    ctx.restore();
  };

  const middle = RUNNER.x + RUNNER.w / 2;
  const sprite = (name, run, x, y, stretch = 1) => {
    const sheet = art[name];
    const w = sheet.width / (FRAMES + 1), h = sheet.height;
    const frame = y > 0 ? FRAMES : Math.floor(run / 20) % FRAMES;
    const dw = (w * SPRITE_SCALE) / Math.sqrt(stretch), dh = h * SPRITE_SCALE * stretch;
    ctx.drawImage(sheet, frame * w, 0, w, h, x - dw / 2, height - ground - y - dh + 5, dw, dh);
  };

  const drawRunner = ({ runner, run, y, stretch, hidden, trail, partying, magnet, time }) => {
    shadow(middle, 38 - Math.min(y / 12, 18), 0.42);
    const cy = height - ground - y - 40;
    if (partying) halo(middle, cy, 118, skin.glow, 0.55);
    else if (magnet) halo(middle, cy, 88, skin.glow, 0.24);
    if (magnet) {
      // Rings closing in on the runner, fading out as the magnet runs dry.
      ctx.strokeStyle = `rgb(${skin.glow})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const part = reduce ? (i + 1) / 4 : 1 - ((time * 0.9 + i / 3) % 1);
        ctx.globalAlpha = 0.5 * (1 - part) * Math.min(1, magnet * 5);
        ctx.beginPath();
        ctx.arc(middle, cy, 40 + part * 110, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (partying && !reduce) {
      trail.forEach((past, i) => {
        ctx.globalAlpha = 0.1 + 0.09 * i;
        sprite(runner, past.run, middle - (run - past.run) * 0.8, past.y);
      });
      ctx.globalAlpha = 1;
    }
    if (!hidden) sprite(runner, run, middle, y, stretch);
  };

  const drawDust = (x, y, age, seed) => {
    ctx.fillStyle = skin.paving.edge[0];
    ctx.globalAlpha = 0.5 * Math.max(0, 1 - age / 0.4);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(x + (i - 2.5) * (6 + age * 90), y - 2 - age * 46 * spread(i, seed), 3 + 2 * spread(i, 21), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // A broken obstacle is thrown up and away.
  const drawThrown = (kind, x, y, age) => {
    const h = skin.art[kind][1], w = (h * art[kind].width) / art[kind].height;
    ctx.save();
    ctx.translate(x + age * 700, y - age * 520 + age * age * 700);
    ctx.rotate(age * 11);
    ctx.drawImage(art[kind], -w / 2, -h / 2, w, h);
    ctx.restore();
  };

  const drawEffects = (effects, time, run) => {
    ctx.textAlign = "center";
    effects.forEach(({ kind, thing, text, x, y, at, seed }) => {
      const age = time - at, sx = x - run, sy = height - ground - y;
      ctx.globalAlpha = Math.max(0, 1 - age / 0.7);
      if (kind === "dust") {
        if (!reduce) drawDust(sx, sy, age, seed);
      } else if (kind === "smash") {
        if (!reduce) drawThrown(thing, sx, sy, age);
      } else {
        ctx.font = `800 26px ${FONT}`;
        ctx.fillStyle = kind === "close" ? "#bff0d8" : "#ffe08a";
        ctx.fillText(text, Math.max(sx, 60), sy - 26 - age * 60);
        for (let i = 0; i < 8 && kind === "prize" && !reduce; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.fillRect(sx + Math.cos(a) * age * 90 - 2, sy + Math.sin(a) * age * 90 - 2, 4, 4);
        }
      }
    });
    ctx.globalAlpha = 1;
  };

  const drawParty = (time, left) => {
    const colours = ["#ffc65a", "#ff6a4a", "#7fe0b0", "#ffe9c8", "#ff9ec0"];
    const across = width + 80;
    ctx.globalAlpha = Math.min(1, left * 6);
    for (let i = 0; i < 46; i++) {
      const x = (((spread(i, 31) * across - time * (260 + 220 * spread(i, 32))) % across) + across) % across;
      const y = (spread(i, 33) * height + time * (90 + 90 * spread(i, 34))) % (height - ground);
      ctx.fillStyle = colours[i % 5];
      ctx.save();
      ctx.translate(x - 40, y);
      ctx.rotate(time * 5 + i);
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.restore();
    }
    // Warm light from the edges, so the moment is felt without looking away from the runner.
    const edge = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.42, width / 2, height / 2, Math.max(width, height) * 0.62);
    edge.addColorStop(0, `rgb(${skin.glow} / 0)`);
    edge.addColorStop(1, `rgb(${skin.glow} / 0.42)`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  };

  const drawBanner = ({ text, small, at }, time) => {
    const age = time - at;
    if (age > BANNER_SECONDS) return;
    const grow = reduce ? 1 : 1 + 0.5 * Math.max(0, 1 - age / 0.16);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, age / 0.08, (BANNER_SECONDS - age) / 0.35));
    ctx.translate(width / 2, Math.max(height * 0.36, 170));
    ctx.scale(grow, grow);
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    const write = (line, size, y, colour) => {
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = "rgb(16 4 10 / 0.72)";
      ctx.strokeText(line, 0, y, width - 40);
      ctx.fillStyle = colour;
      ctx.fillText(line, 0, y, width - 40);
    };
    write(text, small ? 64 : 42, 0, "#ffd98a");
    if (small) write(small, 24, 38, "#fff4e2");
    ctx.restore();
  };

  const drawCount = (text) => {
    ctx.textAlign = "center";
    ctx.font = `800 120px ${FONT}`;
    ctx.fillStyle = "#f3efe3";
    ctx.fillText(text, width / 2, height * 0.42);
  };

  // `run` and `y` are where the runner is right now, between two steps of the game.
  const draw = ({ game, run, y, stretch, runner, time, effects = [], trail = [], banner, shake = 0, count }) => {
    if (!paving) return;
    const tick = game?.tick || 0;
    const left = (until, whole) => (game && !game.over ? Math.max(0, until - tick) / whole : 0);
    const party = left(game?.partyUntil, PARTY_TICKS), magnet = left(game?.magnetUntil, MAGNET_TICKS);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (shake > 0 && !reduce) ctx.translate(Math.sin(time * 90) * 7 * shake, Math.cos(time * 70) * 4 * shake);
    drawSky(tick);
    drawStars();
    if (art.moon) drawMoon();
    if (skin.fireworks && !reduce) drawFireworks(time, 2);
    drawHills(run);
    const w = (SCENE.height * back.width) / back.height;
    tiled(back, run * SCENE.speed + w * 0.16, w, height - ground - SCENE.height + 6, SCENE.height);
    tiled(paving, run, PAVING_WIDTH, height - ground, ground);

    game?.obstacles.forEach(({ id, kind, x }) => {
      const at = x + OBSTACLES[kind].w / 2 - run;
      if (at < -80 || at > width + 80) return;
      shadow(at, OBSTACLES[kind].w * 0.62, kind === "hang" ? 0.22 : 0.4);
      if (kind === "hang") drawHanging(id, at, time);
      else place(kind, at, -3);
    });
    game?.prizes.forEach(({ id, kind, x, y: up }) => {
      const at = x - run;
      if (at < -60 || at > width + 60) return;
      const power = kind === "magnet" || kind === "heart";
      if (power) halo(at, height - ground - up, 58, "255 244 214", 0.55);
      const grow = power && !reduce ? 1 + 0.06 * Math.sin(time * 7) : 1;
      place(kind, at, up - (skin.art[kind][1] * grow) / 2 + (reduce ? 0 : 3 * Math.sin(time * 4 + id)), grow);
    });
    // Blinks while a hit cannot hurt again.
    const safe = game && !game.over && !party && tick < game.safeUntil;
    drawRunner({ runner, run, y, stretch, trail, partying: party > 0, magnet, time, hidden: safe && Math.floor(tick / 6) % 2 === 1 });
    if (!reduce) drawDrift(time, run);
    if (party && !reduce) drawParty(time, party);
    drawEffects(effects, time, run);
    if (banner) drawBanner(banner, time);
    if (count) drawCount(count);
  };

  return { resize, draw };
};
