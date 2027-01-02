import { useSyncExternalStore } from "react";
import { DESIGNS } from "../utils/card/card";

// The card being written at checkout. Kept until the browser tab closes, so signing in or going back to the shop
// does not lose it, and shared between the card and the order button.
const KEY = "gift_draft";
const EMPTY = { isOn: false, to: "", from: "", wish: "", design: DESIGNS[0], phone: "" };

const read = () => {
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY));
  } catch (_error) {
    saved = null;
  }
  const draft = { ...EMPTY };
  if (saved && typeof saved === "object") {
    ["to", "from", "wish", "phone"].forEach((name) => { if (typeof saved[name] === "string") draft[name] = saved[name]; });
    draft.isOn = saved.isOn === true;
    if (DESIGNS.includes(saved.design)) draft.design = saved.design;
  }
  return draft;
};

let draft = null;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const current = () => (draft ||= read());

export const setGiftDraft = (next) => {
  draft = next || EMPTY;
  try {
    if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
    else sessionStorage.removeItem(KEY);
  } catch (_error) {
    // Private windows may refuse: the card then lives as long as the page.
  }
  listeners.forEach((listener) => listener());
};
export const clearGiftDraft = () => setGiftDraft(null);

export const useGiftDraft = () => [useSyncExternalStore(subscribe, current), setGiftDraft];
