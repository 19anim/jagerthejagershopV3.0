// A zither playing a slow tune for the card, made on the spot so there is nothing to download. It shares the mute
// button and the sound output of the games.
import { getAudio, isMuted } from "../game/sound";

const BEAT = 0.43; // seconds
const VOLUME = 0.5;
// Five notes of the south, as steps from middle C. `-` lets the last note ring on.
const TUNE = [
  "67 - 72 74 76 - 74 72", "74 - - 72 69 - 67 -", "69 72 74 - 79 - 76 74", "76 - - - 74 - 72 -",
  "79 - 81 79 76 - 74 76", "79 - - 76 74 - 72 -", "69 - 72 74 72 - 69 67", "72 - - - - - - -",
].flatMap((bar) => bar.split(" "));
const BASS = [48, 53, 57, 55, 48, 53, 55, 48]; // one for each bar

// A plucked string: a burst of noise going round a loop that softens it a little every time.
const strings = new Map();
const stringOf = (audio, pitch) => {
  if (strings.get(pitch)?.sampleRate === audio.sampleRate) return strings.get(pitch);
  const rate = audio.sampleRate, size = Math.round(rate / (440 * 2 ** ((pitch - 69) / 12))), long = Math.round(rate * (pitch < 60 ? 2.6 : 1.9));
  const buffer = audio.createBuffer(1, long, rate), out = buffer.getChannelData(0), loop = new Float32Array(size);
  let soft = 0;
  for (let i = 0; i < size; i += 1) {
    soft += (Math.random() * 2 - 1 - soft) * (pitch < 60 ? 0.3 : 0.55); // a finger, not a plectrum
    loop[i] = soft;
  }
  for (let i = 0, k = 0; i < long; i += 1, k = (k + 1) % size) {
    out[i] = loop[k] * Math.min(1, (long - i) / (rate * 0.2));
    loop[k] = (loop[k] * 0.52 + loop[(k + 1) % size] * 0.48) * 0.9985;
  }
  strings.set(pitch, buffer);
  return buffer;
};

let room, timer;
const openRoom = (audio) => {
  const master = audio.createGain(), echo = audio.createDelay(1), again = audio.createGain(), wet = audio.createGain();
  master.gain.value = VOLUME;
  echo.delayTime.value = 0.29;
  again.gain.value = 0.32;
  wet.gain.value = 0.28;
  master.connect(audio.destination);
  master.connect(echo).connect(again).connect(echo);
  echo.connect(wet).connect(audio.destination);
  return { master, wet };
};
const pluck = (audio, at, pitch, volume, bend = 0) => {
  const source = audio.createBufferSource(), gain = audio.createGain();
  source.buffer = stringOf(audio, pitch);
  if (bend && source.detune) {
    source.detune.setValueAtTime(0, at + 0.16); // the left hand presses the string
    for (let i = 1; i <= 6; i += 1) source.detune.linearRampToValueAtTime(i % 2 ? bend : 0, at + 0.16 + i * 0.09);
  }
  gain.gain.value = volume;
  source.connect(gain).connect(room.master);
  source.start(at);
};

export const stopMusic = () => {
  clearInterval(timer);
  timer = undefined;
  if (!room) return;
  const { master, wet } = room, now = master.context.currentTime;
  [master, wet].forEach(({ gain }) => {
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, 0.12);
  });
  setTimeout(() => [master, wet].forEach((one) => one.disconnect()), 900);
  room = undefined;
};

/** Has to be called from a tap. `withRun` begins with a run over all the strings, as the envelope opens. */
export const startMusic = (withRun = false) => {
  stopMusic();
  const audio = !isMuted() && getAudio();
  if (!audio) return;
  room = openRoom(audio);
  let next = audio.currentTime + 0.06, i = 0;
  if (withRun) {
    [55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84].forEach((pitch, k) => pluck(audio, next + k * 0.052, pitch, 0.1 + k * 0.012));
    next += 1.5;
  }
  timer = setInterval(() => {
    if (next < audio.currentTime) next = audio.currentTime + 0.05; // the page was asleep
    while (next < audio.currentTime + 0.5) {
      const place = i % TUNE.length, pitch = TUNE[place], bar = Math.floor(place / 8);
      if (place % 8 === 0) pluck(audio, next, BASS[bar], 0.34);
      if (place % 8 === 4) pluck(audio, next, BASS[bar] + 7, 0.16);
      if (pitch !== "-") pluck(audio, next, Number(pitch), 0.3 + 0.08 * (place % 4 === 0), TUNE[(place + 1) % TUNE.length] === "-" ? 28 : 0);
      next += BEAT;
      i += 1;
    }
  }, 150);
};
