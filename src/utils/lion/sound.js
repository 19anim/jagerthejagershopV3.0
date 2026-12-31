// The drums, cymbals and flute of a lion dance, all made on the spot so there is nothing to download.
// The band keeps its own clock, so the lion nods in time even when the sound is off.
import { getAudio, isMuted, tone } from "../game/sound";

let noise;

const noiseBuffer = (audio) => {
  if (!noise || noise.sampleRate !== audio.sampleRate) {
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noise;
};

const burst = (audio, start, { from, to = from, length, volume, kind = "lowpass", q = 0.8, rise = 0.003 }) => {
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = noiseBuffer(audio);
  source.loop = true;
  filter.type = kind;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(start, Math.random());
  source.stop(start + length + 0.02);
};
const note = (audio, start, from, to, length, wave, volume) => tone(audio, { from, to, length, wave, volume, start });

// ---- the instruments
const boom = (audio, at, hard = 1) => {
  note(audio, at, 168, 58, 0.34, "sine", 0.34 * hard);
  note(audio, at, 92, 46, 0.42, "sine", 0.2 * hard);
  burst(audio, at, { from: 900, to: 120, length: 0.09, volume: 0.16 * hard });
};
const rim = (audio, at, hard = 1) => {
  burst(audio, at, { from: 2300, to: 1500, length: 0.05, volume: 0.16 * hard, kind: "bandpass", q: 2.2 });
  note(audio, at, 720, 420, 0.04, "square", 0.022 * hard);
};
const cymbal = (audio, at, hard = 1, length = 0.42) => {
  burst(audio, at, { from: 7200, to: 4800, length, volume: 0.075 * hard, kind: "highpass", q: 0.6 });
  [2310, 3170, 4430].forEach((f, i) => note(audio, at, f, f * 0.99, length * (0.7 - i * 0.12), "square", 0.007 * hard));
};
const flute = (audio, at, pitch, length, volume) => {
  const f = 440 * 2 ** ((pitch - 69) / 12);
  note(audio, at, f, f, length, "triangle", volume);
  note(audio, at, f * 2.003, f * 2, length * 0.6, "sine", volume * 0.3);
};

// ---- the band. One text for each bar of eight steps: T drum, t soft drum, k rim, x drum and cymbal, - rest
const BARS = [
  ["T - t - T - k -", "T - t t T - k k"],
  ["T - t t T k t k", "T t - t x - k k"],
  ["x t t k T t t k", "T t k t x t k k"],
];
const LEAD = ["79 - 81 79 76 - 79 -", "81 - 84 81 79 - - -", "76 - 79 76 74 - 76 -", "72 74 76 79 74 - - -", "79 - 81 84 81 - 79 -", "76 79 81 79 76 - 74 -", "72 - 74 76 79 76 74 -", "72 - 72 74 72 - - -"].map((bar) => bar.split(" ").map(Number));
const STEPS = [0.2, 0.172, 0.145]; // seconds between steps
const AHEAD = 0.28;
const EVERY = 90;

let timer, level = 0, hits = [];
const now = () => performance.now() / 1000;

// -1 is silence, 0 while walking, 1 with a run of perfect landings, 2 at the party.
export const setBand = (next) => {
  level = next;
};

export const stopBand = () => {
  clearInterval(timer);
  timer = undefined;
  hits = [];
};

export const startBand = () => {
  stopBand();
  level = 0;
  let i = 0, next = now() + 0.1;
  timer = setInterval(() => {
    if (next < now()) next = now() + 0.05; // the page was asleep
    if (level < 0) return;
    while (next < now() + AHEAD) {
      const bar = Math.floor(i / 8), place = i % 8, bars = BARS[level], hit = bars[bar % bars.length].split(" ")[place];
      const audio = !isMuted() && getAudio();
      if (hit === "T" || hit === "x") hits.push(next);
      if (audio) {
        const at = audio.currentTime + next - now();
        if (hit === "T" || hit === "x") boom(audio, at, 0.62 + level * 0.12);
        else if (hit === "t") boom(audio, at, 0.24 + level * 0.06);
        else if (hit === "k") rim(audio, at, 0.6);
        if (hit === "x") cymbal(audio, at, 0.7);
        else if (level === 2 && place % 2 === 0) cymbal(audio, at, 0.28, 0.12);
        const pitch = LEAD[bar % LEAD.length][place];
        if (pitch) flute(audio, at, pitch, STEPS[level] * 2.2, level === 2 ? 0.055 : 0.036);
      }
      next += STEPS[level];
      i += 1;
    }
    hits = hits.filter((at) => at > now() - 1);
  }, EVERY);
};

/** A beat that the game gives itself. */
export const strikeDrum = () => hits.push(now());

// How hard the drum sounds at this moment, 0 to 1.
export const drumNow = () => {
  const at = now(), last = hits.reduce((best, hit) => (hit <= at && hit > best ? hit : best), 0);
  return last ? Math.exp(-(at - last) * 11) : 0;
};

const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91];
const SOUNDS = {
  // `n` grows while the jump is being measured
  roll: (audio, at, n) => boom(audio, at, 0.12 + n * 0.3),
  jump: (audio, at) => {
    burst(audio, at, { from: 420, to: 1700, length: 0.26, volume: 0.13, kind: "bandpass", q: 1.6, rise: 0.04 });
    rim(audio, at, 0.7);
  },
  stretch: (audio, at) => burst(audio, at, { from: 900, to: 2900, length: 0.2, volume: 0.13, kind: "bandpass", q: 2.4, rise: 0.02 }),
  bite: (audio, at, isGold) => {
    burst(audio, at, { from: 1100, to: 300, length: 0.07, volume: 0.24, kind: "bandpass", q: 1 });
    (isGold ? [88, 91, 96, 100] : [88, 93]).forEach((pitch, i) => flute(audio, at + 0.03 + i * 0.06, pitch, 0.22, 0.12));
  },
  land: (audio, at) => boom(audio, at, 0.72),
  perfect: (audio, at, combo) => {
    boom(audio, at, 0.95);
    cymbal(audio, at, 0.75, 0.36);
    flute(audio, at, SCALE[Math.min(combo, SCALE.length) - 1], 0.34, 0.13);
  },
  hang: (audio, at) => {
    burst(audio, at, { from: 2600, to: 700, length: 0.24, volume: 0.14, kind: "bandpass", q: 3 });
    note(audio, at, 520, 230, 0.3, "triangle", 0.12);
  },
  grab: (audio, at, taps) => {
    rim(audio, at, 1.3);
    note(audio, at, 260 + taps * 90, 340 + taps * 110, 0.09, "triangle", 0.13);
  },
  climb: (audio, at) => [76, 81].forEach((pitch, i) => flute(audio, at + i * 0.07, pitch, 0.2, 0.12)),
  fall: (audio, at) => {
    note(audio, at, 620, 90, 0.75, "triangle", 0.16);
    cymbal(audio, at + 0.62, 0.9, 0.5);
    boom(audio, at + 0.62, 0.8);
  },
  // something hard, and hollow
  hit: (audio, at) => {
    note(audio, at, 240, 70, 0.26, "triangle", 0.3);
    burst(audio, at, { from: 1400, to: 200, length: 0.16, volume: 0.26, kind: "bandpass", q: 0.9 });
    cymbal(audio, at + 0.02, 0.5, 0.3);
  },
  dodge: (audio, at) => [88, 93].forEach((pitch, i) => flute(audio, at + i * 0.05, pitch, 0.14, 0.07)),
  splash: (audio, at, hard = 1) => {
    burst(audio, at, { from: 1800, to: 420, length: 0.34, volume: 0.13 * hard, kind: "bandpass", q: 0.7, rise: 0.02 });
    note(audio, at + 0.05, 340, 620, 0.09, "sine", 0.05 * hard);
  },
  rocket: (audio, at, n = 0) => {
    note(audio, at, 700 + n * 60, 2100 + n * 90, 0.42, "sine", 0.035);
    burst(audio, at, { from: 900, to: 3800, length: 0.42, volume: 0.06, kind: "bandpass", q: 2, rise: 0.05 });
  },
  guest: (audio, at) => {
    [76, 79, 84, 81, 88].forEach((pitch, i) => flute(audio, at + i * 0.09, pitch, 0.24, 0.13));
    [0, 0.18, 0.36].forEach((d) => rim(audio, at + d, 1.1));
  },
  saved: (audio, at) => {
    [0, 0.2, 0.4].forEach((d) => burst(audio, at + d, { from: 380, to: 1500, length: 0.24, volume: 0.17, kind: "bandpass", q: 1.1, rise: 0.09 }));
    [72, 76, 81, 86].forEach((pitch, i) => flute(audio, at + 0.3 + i * 0.1, pitch, 0.26, 0.12));
  },
  // `n` below 0 only gives the time
  beat: (audio, at, n) => {
    boom(audio, at, n < 0 ? 0.6 : 1.15);
    if (n < 0) rim(audio, at, 0.7);
    else cymbal(audio, at, 0.35, 0.16);
  },
  miss: (audio, at) => note(audio, at, 300, 170, 0.18, "triangle", 0.1),
  party: (audio, at) => {
    [72, 76, 79, 84, 88].forEach((pitch, i) => flute(audio, at + i * 0.08, pitch, 0.4, 0.14));
    [0, 0.1, 0.2, 0.3].forEach((d) => boom(audio, at + d, 0.7));
    cymbal(audio, at + 0.36, 1.4, 0.9);
  },
  stage: (audio, at) => {
    [196, 293, 392].forEach((f, i) => note(audio, at, f, f * 0.995, 1.5 - i * 0.3, "sine", 0.12 / (i + 1)));
    burst(audio, at, { from: 1500, to: 300, length: 0.9, volume: 0.05, kind: "bandpass" });
    [79, 84].forEach((pitch, i) => flute(audio, at + 0.12 + i * 0.13, pitch, 0.4, 0.1));
  },
  firework: (audio, at, hard = 1) => {
    burst(audio, at, { from: 420, to: 60, length: 0.55, volume: 0.13 * hard });
    for (let i = 0; i < 7; i += 1) burst(audio, at + 0.22 + Math.random() * 0.6, { from: 4200, length: 0.03, volume: 0.022 * hard, kind: "highpass" });
  },
  cracker: (audio, at) => burst(audio, at, { from: 1900, to: 500, length: 0.06, volume: 0.16, kind: "bandpass", q: 0.7 }),
  top: (audio, at) => {
    [72, 76, 79, 84, 79, 84, 88, 91].forEach((pitch, i) => flute(audio, at + i * 0.13, pitch, 0.5, 0.14));
    [0, 0.26, 0.52, 0.65, 0.78, 1.04].forEach((d) => boom(audio, at + d, 0.9));
    [0, 0.52, 1.04].forEach((d) => cymbal(audio, at + d, 1.2, 0.8));
  },
  over: (audio, at) => [76, 74, 72, 67].forEach((pitch, i) => flute(audio, at + i * 0.17, pitch, 0.36, 0.11)),
};

export const playLion = (name, how) => {
  const audio = !isMuted() && getAudio();
  if (audio) SOUNDS[name](audio, audio.currentTime + 0.001, how);
};
