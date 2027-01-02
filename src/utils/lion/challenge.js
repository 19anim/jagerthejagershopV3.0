// A climb against a friend: playing theirs again, what happens between the two lions, the nickname and
// the link. The server has played the climb before it stored it; the page does so again, because the
// rules here may be newer than the climb.
import { TICKS_PER_SECOND, createReplay, isPressList } from "./engine";
import { SKIN_NAMES } from "./figure";

export const PARAM = "thach"; // /vi/game?thach=<key>
export const NAME_LENGTH = 16;
const PHONE_DIGITS = 6;
const NAME_KEY = "lion_name";
const QUIET = 8 * TICKS_PER_SECOND; // between two words about passing each other

const factsOf = ({ score, ending, jump, perfects, bestCombo, envelopes, dodged, plucks }) => ({ score, ending, jump, perfects, bestCombo, envelopes, dodged, plucks });

/** The friend's climb ready to be played along, or null when today's rules give it another score. */
export const openChallenge = (sent) => {
  if (!Number.isInteger(sent?.seed) || !isPressList(sent.presses)) return null;
  const { game, advance } = createReplay(sent.seed, sent.presses);
  while (!game.over) advance();
  if (game.score !== sent.score) return null;
  return { key: sent.key, seed: sent.seed, presses: sent.presses, name: String(sent.name || ""), skin: SKIN_NAMES.includes(sent.skin) ? sent.skin : SKIN_NAMES[0], ...factsOf(game) };
};

/**
 * Watches two climbs. Call it after every tick; it returns what has just happened between them:
 * "pass" (the player gets ahead after having been behind), "above" (the player is higher than the friend
 * ever got) and "beaten" (more points than the friend had at the end).
 */
export const createRace = (goal) => {
  let wasBehind = false, quiet = 0, isAbove = false, isBeaten = false;
  return (game, ghost) => {
    const events = [], lead = game.jump - ghost.jump;
    if (ghost.over) {
      if (lead > 0 && !isAbove) {
        isAbove = true;
        events.push({ type: "above" });
      }
    } else if (lead < 0) wasBehind = true;
    else if (lead > 0 && wasBehind && game.tick >= quiet) {
      wasBehind = false;
      quiet = game.tick + QUIET;
      events.push({ type: "pass" });
    }
    if (game.score > goal && !isBeaten) {
      isBeaten = true;
      events.push({ type: "beaten" });
    }
    return events;
  };
};

/** "won", "lost" or "even", by points. */
export const verdictOf = (mine, theirs) => (mine.score > theirs.score ? "won" : mine.score < theirs.score ? "lost" : "even");

// ---- the nickname
const capital = (text) => text.charAt(0).toLocaleUpperCase("vi-VN") + text.slice(1);
/** Puts a name into a sentence; "bạn ấy" gets its capital where it comes first. */
export const withName = (text, name) => text.replace("{name}", text.startsWith("{name}") ? capital(name) : name);
export const tidyName = (typed) => typed.normalize("NFC").replace(/\s+/g, " ").trim();
/** What is wrong with a nickname, as the name of a text, or "". The server checks the same. */
export const nameProblem = (typed) => {
  const name = tidyName(typed);
  if ((name.match(/\p{N}/gu) || []).length >= PHONE_DIGITS) return "lionNamePhone";
  return [...name].length > NAME_LENGTH || !/^[\p{L}\p{M}\p{N} '_-]*$/u.test(name) ? "lionNameBad" : "";
};
export const readName = () => {
  const saved = localStorage.getItem(NAME_KEY) || "";
  return nameProblem(saved) ? "" : saved;
};
export const saveName = (name) => localStorage.setItem(NAME_KEY, name);

export const challengeLink = (path, key) => `${window.location.origin}${path}?${PARAM}=${key}`;
