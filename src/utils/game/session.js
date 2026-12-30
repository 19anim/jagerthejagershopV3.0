// What the game remembers in the browser: the best score, the chosen runner, and a finished run
// that still has a reward to collect, so signing in on the way does not lose it.
import { hasGold } from "./missions";

const BEST_KEY = "game_best";
const RUNNER_KEY = "game_runner";
const PENDING_KEY = "game_pending";
const PENDING_LIFE = 23 * 3600 * 1000; // the server keeps a result valid for 24 hours

export const RUNNERS = ["deer", "goat", "gold"]; // the golden deer has to be earned

export const readBest = () => Number(localStorage.getItem(BEST_KEY)) || 0;
export const saveBest = (score) => localStorage.setItem(BEST_KEY, String(score));

export const readRunner = () => {
  const saved = localStorage.getItem(RUNNER_KEY);
  return RUNNERS.includes(saved) && (saved !== "gold" || hasGold()) ? saved : RUNNERS[0];
};
export const saveRunner = (runner) => localStorage.setItem(RUNNER_KEY, runner);

export const savePending = ({ score, result }) => sessionStorage.setItem(PENDING_KEY, JSON.stringify({ score, result, at: Date.now() }));
export const clearPending = () => sessionStorage.removeItem(PENDING_KEY);
export const readPending = () => {
  try {
    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY));
    return pending?.result && Date.now() - pending.at < PENDING_LIFE ? pending : null;
  } catch (_error) {
    return null;
  }
};
