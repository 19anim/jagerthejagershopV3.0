// Rain, footsteps, the door and worse, all made on the spot so there is nothing to download.
import { getAudio, isMuted, tone } from "../game/sound";

let noise, rain;

const noiseBuffer = (audio) => {
  if (!noise || noise.sampleRate !== audio.sampleRate) {
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noise;
};

// A burst of filtered noise: a step, a slam, a breath.
const burst = (audio, { from, to = from, length, volume, delay = 0, kind = "lowpass", q = 0.8, rise = 0.004 }) => {
  const start = audio.currentTime + delay;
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
const note = (audio, from, to, length, delay, wave, volume) => tone(audio, { from, to, length, wave, volume, start: audio.currentTime + delay });

const SOUNDS = {
  // `near` 0 far away, 1 at the door
  step: (audio, near) => burst(audio, { from: 900, to: 260, length: 0.09, volume: 0.02 + near * near * 0.16, kind: "bandpass" }),
  heart: (audio, near) => {
    note(audio, 62, 40, 0.13, 0, "sine", 0.1 + near * 0.24);
    note(audio, 54, 36, 0.13, 0.17, "sine", 0.07 + near * 0.17);
  },
  bell: (audio) => [[2093, 0.9], [4186, 0.5], [6280, 0.3]].forEach(([f, length], i) => note(audio, f, f, length, 0, "sine", 0.11 / (i + 1))),
  press: (audio) => burst(audio, { from: 700, to: 1700, length: 0.4, volume: 0.17, kind: "bandpass", q: 2.4, rise: 0.05 }),
  slam: (audio) => {
    burst(audio, { from: 1500, to: 90, length: 0.32, volume: 0.6 });
    note(audio, 110, 38, 0.28, 0, "sine", 0.4);
  },
  open: (audio) => burst(audio, { from: 1300, to: 600, length: 0.36, volume: 0.06, kind: "bandpass", q: 2, rise: 0.08 }),
  bang: (audio) => [0.16, 0.4, 0.58].forEach((delay, i) => {
    burst(audio, { from: 700, to: 80, length: 0.2, volume: 0.5 - i * 0.1, delay });
    note(audio, 95, 44, 0.18, delay, "sine", 0.32 - i * 0.06);
  }),
  knock: (audio) => [0.2, 0.42].forEach((delay) => note(audio, 240, 130, 0.08, delay, "triangle", 0.2)),
  sad: (audio) => [[330, 0], [262, 0.16]].forEach(([f, delay]) => note(audio, f, f * 0.94, 0.26, 0.4 + delay, "triangle", 0.12)),
  near: (audio) => [[988, 0], [1319, 0.07]].forEach(([f, delay]) => note(audio, f, f, 0.16, delay, "triangle", 0.12)),
  flick: (audio) => [0, 0.05, 0.13].forEach((delay) => burst(audio, { from: 5200, length: 0.03, volume: 0.05, delay, kind: "highpass" })),
  growl: (audio) => {
    burst(audio, { from: 260, to: 120, length: 1, volume: 0.3, rise: 0.2 });
    note(audio, 58, 46, 1, 0, "sawtooth", 0.1);
  },
  scream: (audio) => {
    burst(audio, { from: 900, to: 3400, length: 0.95, volume: 0.42, kind: "bandpass", q: 3, rise: 0.02 });
    [[210, 640], [223, 702], [318, 905]].forEach(([from, to]) => note(audio, from, to, 0.95, 0, "sawtooth", 0.085));
    note(audio, 70, 30, 0.9, 0, "sine", 0.4);
  },
  out: (audio) => note(audio, 180, 60, 0.7, 0, "sine", 0.2),
  dawn: (audio) => [523, 659, 784, 1047, 1319].forEach((f, i) => note(audio, f, f, 1.3 - i * 0.12, i * 0.17, "triangle", 0.12)),
};

export const playNight = (name, near) => {
  const audio = !isMuted() && getAudio();
  if (audio) SOUNDS[name](audio, near);
};

export const stopRain = () => {
  rain?.forEach((source) => source.stop());
  rain = undefined;
};

// Rain on tin roofs, with the hum of a fridge somewhere under it.
export const startRain = () => {
  stopRain();
  const audio = !isMuted() && getAudio();
  if (!audio) return;
  const start = (source, volume, ...filters) => {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, audio.currentTime + 1.2);
    [...filters, gain, audio.destination].reduce((from, to) => from.connect(to), source);
    source.start();
    return source;
  };
  const pour = audio.createBufferSource(), low = audio.createBiquadFilter(), high = audio.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 3200;
  high.type = "highpass";
  high.frequency.value = 420;
  pour.buffer = noiseBuffer(audio);
  pour.loop = true;
  const hum = audio.createOscillator();
  hum.frequency.value = 49;
  rain = [start(pour, 0.045, high, low), start(hum, 0.035)];
};
