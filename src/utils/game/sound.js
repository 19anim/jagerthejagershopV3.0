// Short sounds made on the spot, so there is nothing to download. Browsers only allow sound after a
// tap, which is why the first call has to come from one (the start button).
const MUTED_KEY = "game_muted";

// [start frequency, end frequency, seconds, delay, wave, volume]
const SOUNDS = {
  jump: [[330, 620, 0.12, 0, "triangle", 0.14]],
  prize: [[880, 880, 0.07, 0, "triangle", 0.12], [1320, 1320, 0.11, 0.06, "triangle", 0.12]],
  big: [[784, 784, 0.08, 0, "triangle", 0.14], [1175, 1175, 0.08, 0.07, "triangle", 0.14], [1568, 1568, 0.18, 0.14, "triangle", 0.14]],
  power: [[392, 1175, 0.3, 0, "triangle", 0.16], [1175, 1568, 0.2, 0.22, "triangle", 0.12]],
  close: [[1400, 2100, 0.08, 0, "sine", 0.1]],
  smash: [[240, 70, 0.16, 0, "square", 0.08], [900, 300, 0.1, 0, "sawtooth", 0.05]],
  party: [[523, 523, 0.1, 0, "triangle", 0.18], [659, 659, 0.1, 0.09, "triangle", 0.18], [784, 784, 0.1, 0.18, "triangle", 0.18], [1047, 1047, 0.4, 0.27, "triangle", 0.18]],
  hit: [[190, 60, 0.28, 0, "sawtooth", 0.14]],
  milestone: [[523, 523, 0.12, 0, "triangle", 0.16], [659, 659, 0.12, 0.11, "triangle", 0.16], [784, 784, 0.24, 0.22, "triangle", 0.16]],
  over: [[440, 220, 0.4, 0, "triangle", 0.16]],
};

let context;

export const isMuted = () => localStorage.getItem(MUTED_KEY) === "1";
export const setMuted = (muted) => localStorage.setItem(MUTED_KEY, muted ? "1" : "0");

// The browser's sound output, or undefined where there is none.
export const getAudio = () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return undefined;
  context ||= new Audio();
  if (context.state === "suspended") context.resume();
  return context;
};

export const tone = (audio, { from, to = from, start, length, wave, volume }) => {
  const source = audio.createOscillator(), gain = audio.createGain();
  source.type = wave;
  source.frequency.setValueAtTime(from, start);
  source.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(gain).connect(audio.destination);
  source.start(start);
  source.stop(start + length);
};

export const play = (name) => {
  const audio = !isMuted() && getAudio();
  if (!audio) return;
  SOUNDS[name].forEach(([from, to, length, delay, wave, volume]) => tone(audio, { from, to, length, wave, volume, start: audio.currentTime + delay }));
};
