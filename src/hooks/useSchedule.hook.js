import { useEffect, useSyncExternalStore } from "react";
import { deliveryApi } from "../services/delivery.api";

// On which days the shop delivers, one answer for the product page, the cart and the checkout. Null until it is here, or
// if it never comes (an older server): then nothing is said and orders go out as soon as possible, as always.
const FRESH_MS = 5 * 60000;
let schedule = null;
let askedAt = 0;
let asked = 0;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const current = () => schedule;

export const refreshSchedule = () => {
  asked += 1;
  const mine = asked; // only the answer to the last question counts
  askedAt = Date.now();
  return deliveryApi
    .schedule()
    .then((answer) => (Array.isArray(answer?.days) ? answer : null))
    .catch(() => {
      askedAt = 0; // ask again next time
      return schedule;
    })
    .then((answer) => {
      if (mine !== asked) return;
      schedule = answer;
      listeners.forEach((listener) => listener());
    });
};

// `isFresh`: at checkout the answer is asked for again each time, and when the buyer comes back to the page.
export const useSchedule = ({ isFresh = false } = {}) => {
  useEffect(() => {
    if (isFresh || Date.now() - askedAt > FRESH_MS) refreshSchedule();
    if (!isFresh) return undefined;
    const onVisible = () => {
      if (!document.hidden) refreshSchedule();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [isFresh]);
  return useSyncExternalStore(subscribe, current);
};
