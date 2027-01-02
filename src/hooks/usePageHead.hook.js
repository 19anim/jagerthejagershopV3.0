import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";

// What the pages have loaded so far. Pages hand over what they fetch anyway; nothing is fetched for the head.
const EMPTY = { products: [], categories: [], hasAllProducts: false, hasAllCategories: false, game: undefined };
let known = EMPTY;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const rememberForHead = ({ product, ...rest }) => {
  known = { ...known, ...rest };
  if (product) known.products = [...known.products.filter(({ _id }) => _id !== product._id), product];
  listeners.forEach((listener) => listener());
};
export const forgetForHead = () => {
  known = EMPTY;
};

// Keeps title, description, language pair, preview tags and structured data right while a visitor moves around.
// The first page already has them from the server (netlify/edge-functions/page-head.js).
export const usePageHead = () => {
  const { pathname, search } = useLocation();
  const data = useSyncExternalStore(subscribe, () => known);
  const first = useRef(pathname);

  useEffect(() => {
    if (first.current !== pathname) first.current = null;
    let isCurrent = true;
    // Its own small file, so that the first page does not wait for it.
    import("../utils/page-head.js")
      .then(({ headFor, headTags }) => {
        if (!isCurrent) return;
        const isComplete = data.hasAllProducts && data.hasAllCategories;
        const head = headFor({ pathname, search, origin: window.location.origin, data: { ...data, isLive: true, isComplete } });
        // The server knew more than an unfinished answer here.
        if (!head.isSettled && first.current) return;
        document.documentElement.lang = head.locale;
        document.head.querySelectorAll("[data-head]").forEach((tag) => tag.remove());
        headTags(head).forEach(([tag, attributes, text]) => {
          const element = document.createElement(tag);
          Object.entries({ ...attributes, "data-head": "" }).forEach(([name, value]) => element.setAttribute(name, value));
          if (text !== undefined) element.textContent = text;
          document.head.append(element);
        });
      })
      .catch(() => {}); // offline, or a new version of the site is out: the page itself matters more
    return () => {
      isCurrent = false;
    };
  }, [pathname, search, data]);
};
