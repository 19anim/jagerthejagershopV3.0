// The tune under the running game, played note by note, so there is nothing to download.
// Christmas is "Jingle Bells" (1857, public domain); the others were written for this game.
import { getAudio, isMuted, tone } from "./sound";

// One bar per text, eight notes each: MIDI numbers, "-" is silence. `bass` has one note per bar.
const TUNES = {
  tet: {
    beat: 0.2,
    bass: [48, 53, 45, 43, 48, 45, 43, 48],
    lead: ["79 - 81 79 76 - 79 -", "81 - 84 81 79 - - -", "76 - 79 76 74 - 76 -", "72 74 76 79 74 - - -", "79 - 81 84 81 - 79 -", "76 79 81 79 76 - 74 -", "72 - 74 76 79 76 74 -", "72 - 72 74 72 - - -"],
  },
  christmas: {
    beat: 0.17,
    bass: [48, 48, 48, 48, 53, 48, 50, 43, 48, 48, 48, 48, 53, 48, 43, 48],
    lead: [
      "76 - 76 - 76 - - -", "76 - 76 - 76 - - -", "76 - 79 - 72 - - 74", "76 - - - - - - -", "77 - 77 - 77 - - 77", "77 - 76 - 76 - 76 76", "76 - 74 - 74 - 76 -", "74 - - - 79 - - -",
      "76 - 76 - 76 - - -", "76 - 76 - 76 - - -", "76 - 79 - 72 - - 74", "76 - - - - - - -", "77 - 77 - 77 - - 77", "77 - 76 - 76 - 76 76", "79 - 79 - 77 - 74 -", "72 - - - - - - -",
    ],
  },
  midautumn: {
    beat: 0.21,
    bass: [45, 45, 43, 45, 48, 50, 43, 45],
    lead: ["69 - 72 74 76 - 74 -", "72 - 74 72 69 - - -", "67 - 69 72 74 - 72 -", "69 - - - 76 - - -", "76 - 79 76 74 - 72 -", "74 - 76 74 72 - 69 -", "67 69 72 - 74 - 72 -", "69 - - - 69 - - -"],
  },
  halloween: {
    beat: 0.2,
    bass: [38, 43, 45, 38, 38, 43, 45, 38],
    lead: ["74 - 77 - 81 - 77 -", "82 - 81 79 77 - - -", "76 - 73 - 76 79 76 -", "74 - - - 69 - - -", "74 77 81 - 86 - 81 -", "82 - 79 - 82 81 79 -", "77 76 73 - 76 - 73 -", "74 - - - - - - -"],
  },
};

const pitch = (note) => 440 * 2 ** ((note - 69) / 12);
const AHEAD = 0.3; // seconds of music handed to the browser at a time
const EVERY = 100;

let timer, party = false;

const playNote = (audio, { lead, bass, beat }, i, start) => {
  const bar = Math.floor(i / 8) % lead.length, place = i % 8;
  const note = Number(lead[bar].split(" ")[place]);
  if (note) {
    tone(audio, { from: pitch(note), start, length: beat * 2.4, wave: "triangle", volume: 0.05 });
    if (party) tone(audio, { from: pitch(note + 12), start, length: beat * 1.2, wave: "triangle", volume: 0.03 });
  }
  if (place % 4 === 0) {
    tone(audio, { from: pitch(bass[bar] + (place ? 7 : 0)), start, length: beat * 3, wave: "sine", volume: 0.09 });
    tone(audio, { from: 150, to: 48, start, length: 0.13, wave: "sine", volume: 0.16 }); // drum
  } else if (party || place % 4 === 2) tone(audio, { from: 1900, to: 1200, start, length: 0.03, wave: "square", volume: 0.014 }); // wood block
};

export const stopMusic = () => {
  clearInterval(timer);
  timer = undefined;
  party = false;
};

// The party makes the tune faster and fuller until it is over.
export const setMusicParty = (on) => {
  party = on;
};

export const startMusic = (theme) => {
  stopMusic();
  const audio = !isMuted() && getAudio();
  if (!audio) return;
  const tune = TUNES[theme];
  let i = 0, next = audio.currentTime + 0.1;
  timer = setInterval(() => {
    if (next < audio.currentTime) next = audio.currentTime + 0.05; // the page was asleep
    while (next < audio.currentTime + AHEAD) {
      playNote(audio, tune, i, next);
      next += tune.beat * (party ? 0.8 : 1);
      i += 1;
    }
  }, EVERY);
};
