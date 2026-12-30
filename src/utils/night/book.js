// What the browser remembers about the night shift: which signs the player has met, their best score
// and whether they want it without frights. Nothing here is worth money.
const BOOK_KEY = "night_book";
const BEST_KEY = "night_best";
const CALM_KEY = "night_calm";

export const PAGES = ["eyes", "arms", "pair", "minor", "glide", "grin", "reflection", "flicker"];

export const readBook = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(BOOK_KEY));
    return Array.isArray(saved) ? PAGES.filter((page) => saved.includes(page)) : [];
  } catch (_error) {
    return [];
  }
};

// Returns the pages that are new.
export const addToBook = (met) => {
  const known = readBook();
  const fresh = PAGES.filter((page) => met.includes(page) && !known.includes(page));
  if (fresh.length) localStorage.setItem(BOOK_KEY, JSON.stringify([...known, ...fresh]));
  return fresh;
};

export const readNightBest = () => Number(localStorage.getItem(BEST_KEY)) || 0;
export const saveNightBest = (score) => localStorage.setItem(BEST_KEY, String(score));

// Whoever asked their device for less motion starts without frights.
export const readCalm = () => {
  const saved = localStorage.getItem(CALM_KEY);
  return saved ? saved === "1" : Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
};
export const saveCalm = (calm) => localStorage.setItem(CALM_KEY, calm ? "1" : "0");
