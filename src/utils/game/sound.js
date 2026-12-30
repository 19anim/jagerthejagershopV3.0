// Short sounds made on the spot, so there is nothing to download. Browsers only allow sound after a
// tap, which is why the first call has to come from one (the start button).
const MUTED_KEY = "game_muted";

// [start frequency, end frequency, seconds, delay, wave, volume]
const SOUNDS = {
  jump: [[330, 620, 0.12, 0, "triangle", 0.16]],
  prize: [[880, 880, 0.07, 0, "triangle", 0.13], [1320, 1320, 0.11, 0.06, "triangle", 0.13]],
  hit: [[190, 60, 0.28, 0, "sawtooth", 0.14]],
  milestone: [[523, 523, 0.12, 0, "triangle", 0.16], [659, 659, 0.12, 0.11, "triangle", 0.16], [784, 784, 0.24, 0.22, "triangle", 0.16]],
  over: [[440, 220, 0.4, 0, "triangle", 0.16]],
};

let context;

export const isMuted = () => localStorage.getItem(MUTED_KEY) === "1";
export const setMuted = (muted) => localStorage.setItem(MUTED_KEY, muted ? "1" : "0");

export const play = (name) => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || isMuted()) return;
  context ||= new Audio();
  if (context.state === "suspended") context.resume();
  SOUNDS[name].forEach(([from, to, length, delay, wave, volume]) => {
    const start = context.currentTime + delay;
    const tone = context.createOscillator(), gain = context.createGain();
    tone.type = wave;
    tone.frequency.setValueAtTime(from, start);
    tone.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    tone.connect(gain).connect(context.destination);
    tone.start(start);
    tone.stop(start + length);
  });
};
