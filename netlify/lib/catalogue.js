// The shop's products, categories and chosen game, for the page head, the sitemap and the pictures.
// The free API server falls asleep, so there are three answers: what was fetched in the last minutes, a fresh
// one when the caller may wait, and the list saved at build time, which never claims a price or stock.
import snapshot from "./snapshot.js";

export const FRESH_MS = 5 * 60_000; // no new question to the API within this time
export const TRUE_MS = 30 * 60_000; // older prices are not repeated to anybody
const GIVE_UP_MS = 45_000; // a sleeping server needs about this long to wake up
const CACHE_KEY = "https://jagerthejagershop.netlify.app/internal/catalogue";

let memory = null; // { at, products, categories, game }, for as long as this worker lives
let running = null;

const pick = ({ _id, name, slug, vol, price, priceInInteger, stock, soldAmount, image, category, description, shop3dModel, rating, updatedAt }) => ({
  _id, name, slug, vol, price, priceInInteger, stock, soldAmount, image, shop3dModel, rating, updatedAt,
  category: category && { name: category.name, slug: category.slug },
  description: description && { description: description.description },
});

const ask = async (origin, path, signal) => {
  const response = await fetch(`${origin}${path}`, { signal, headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
};

// The cache shared by the workers of one region. Not there in tests, and never worth failing for.
const shared = async () => {
  try {
    return await globalThis.caches?.open("catalogue");
  } catch {
    return undefined;
  }
};

const load = async (origin) => {
  const signal = AbortSignal.timeout(GIVE_UP_MS);
  const [products, categories, config] = await Promise.all([
    ask(origin, "/api/products/getAllProducts", signal),
    ask(origin, "/api/categories/getAllCategories", signal),
    ask(origin, "/api/game/config", signal).catch(() => null),
  ]);
  if (!Array.isArray(products) || !Array.isArray(categories)) throw new Error("The API did not answer with lists");
  let game = config?.theme;
  if (game === "season") {
    const shop = await ask(origin, "/api/settings/shop3d", signal).catch(() => null);
    game = shop?.shop3dTheme; // "auto" and "none" fall back to the usual game picture
  }
  memory = { at: Date.now(), products: products.map(pick), categories: categories.map(({ name, slug }) => ({ name, slug })), game };
  const cache = await shared();
  await cache
    ?.put(CACHE_KEY, new Response(JSON.stringify(memory), { headers: { "content-type": "application/json", "cache-control": `public, max-age=${TRUE_MS / 1000}` } }))
    .catch(() => {});
  return memory;
};

const refresh = (origin) => {
  running ||= load(origin).finally(() => {
    running = null;
  });
  return running;
};

const within = (promise, ms) => {
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(resolve, ms, null);
  });
  return Promise.race([promise.catch(() => null), late]).finally(() => clearTimeout(timer));
};

const age = () => (memory ? Date.now() - memory.at : Infinity);

const fromShared = async () => {
  const found = await (await shared())?.match(CACHE_KEY);
  const saved = await found?.json();
  if (saved && saved.at > (memory?.at || 0)) memory = saved;
  return memory;
};

// `waitMs`: how long this caller may wait for the API. `needs`: whether the answer is good enough for it.
// `later`: keeps work going after the response is sent (context.waitUntil).
export const getCatalogue = async ({ origin, waitMs = 0, later = () => {}, needs = () => true }) => {
  if (age() > FRESH_MS) await within(fromShared(), 150);
  if (age() > FRESH_MS || !needs(memory)) {
    const answer = refresh(origin);
    later(answer.catch(() => {}));
    const good = age() <= TRUE_MS && needs(memory);
    if (!good && waitMs > 0) await within(answer, waitMs);
  }
  return age() <= TRUE_MS ? { ...memory, isLive: true } : { ...snapshot, isLive: false };
};

export const forgetCatalogue = () => {
  memory = null;
  running = null;
};
