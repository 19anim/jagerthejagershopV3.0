// What the browser remembers about the climbs: the best score, how far today's course was climbed, the
// envelopes caught so far and which lions they have opened. Nothing here is worth money.
import { STAGES, dayOf, isPressList } from "./engine";
import { SKIN_NAMES } from "./figure";

const KEY = "lion_album";
const CLIMB_KEY = "lion_climb";
export const GOLD_JUMP = STAGES[3]; // reaching New Year's Eve opens the golden lion
export const TEAL_ENVELOPES = 40;

// `dodges` and `guests` say how much of the newer things still has to be explained.
const EMPTY = { best: 0, far: 0, envelopes: 0, dodges: 0, guests: 0, day: 0, today: 0, skin: SKIN_NAMES[0], calm: null };

export const readAlbum = () => {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch (_error) {
    saved = null;
  }
  const album = { ...EMPTY };
  if (saved && typeof saved === "object") {
    ["best", "far", "envelopes", "dodges", "guests", "day", "today"].forEach((key) => {
      if (Number.isInteger(saved[key]) && saved[key] >= 0) album[key] = saved[key];
    });
    if (typeof saved.calm === "boolean") album.calm = saved.calm;
    if (SKIN_NAMES.includes(saved.skin) && isOpen(saved.skin, album)) album.skin = saved.skin;
  }
  return album;
};

export const saveAlbum = (change) => {
  const album = { ...readAlbum(), ...change };
  localStorage.setItem(KEY, JSON.stringify(album));
  return album;
};

export const isOpen = (skin, { far, envelopes }) => (skin === "gold" ? far >= GOLD_JUMP : skin === "teal" ? envelopes >= TEAL_ENVELOPES : true);

// Writes a finished climb down; without a `day` it was not on today's posts. Returns the album with `isBest` and the lions it `opened`.
export const addClimb = ({ score, jump, envelopes, dodged = 0, guests = 0, day }) => {
  const before = readAlbum();
  const album = saveAlbum({
    best: Math.max(before.best, score),
    far: Math.max(before.far, jump),
    envelopes: before.envelopes + envelopes,
    dodges: before.dodges + dodged,
    guests: before.guests + guests,
    ...(day && { day, today: Math.max(before.day === day ? before.today : 0, jump) }),
  });
  return { album, isBest: score > before.best, opened: SKIN_NAMES.filter((skin) => isOpen(skin, album) && !isOpen(skin, before)) };
};

// The best climb on today's posts, kept whole so that a friend can be dared with it from the start screen.
export const readClimb = () => {
  try {
    const { day, seed, presses, score, jump, ending, skin } = JSON.parse(localStorage.getItem(CLIMB_KEY)) || {};
    const isWhole = [seed, score, jump].every(Number.isInteger) && score > 0 && isPressList(presses) && SKIN_NAMES.includes(skin);
    return isWhole && day === dayOf() ? { seed, presses, score, jump, ending, skin } : null;
  } catch (_error) {
    return null;
  }
};
export const keepClimb = ({ seed, presses, score, jump, ending, skin }) => {
  if (score > (readClimb()?.score || 0)) localStorage.setItem(CLIMB_KEY, JSON.stringify({ day: dayOf(), seed, presses, score, jump, ending, skin }));
};

// Whoever asked their device for less motion starts with it.
export const isCalm = ({ calm }) => calm ?? Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

// The first day of the lunar year in Vietnam.
const NEW_YEARS = ["2027-02-06", "2028-01-26", "2029-02-13"];

// How many days until Tết, or null when it is far away.
export const daysToTet = (now = Date.now()) => {
  const today = Math.floor((now + 7 * 3600000) / 86400000);
  const days = NEW_YEARS.map((date) => Date.parse(date) / 86400000 - today).find((left) => left >= 0);
  return days <= 60 ? days : null;
};
