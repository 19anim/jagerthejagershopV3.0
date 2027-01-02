// Saves the names of the shop's products and categories in netlify/lib/snapshot.js, for the moments when the
// API is asleep. No prices and no stock: those would grow old. Runs before each build on Netlify, and never
// stops a build: without an answer the saved list stays. By hand: node scripts/catalogue-snapshot.mjs --save
import { writeFileSync } from "node:fs";

const API = "https://jagerthejagershopv3-0-be-9as3.onrender.com/api";
const ask = async (path) => {
  const response = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
};

if (process.env.NETLIFY || process.argv.includes("--save")) {
  try {
    const [products, categories, config] = await Promise.all([ask("/products/getAllProducts"), ask("/categories/getAllCategories"), ask("/game/config")]);
    if (!products.length || !categories.length) throw new Error("The API answered with an empty shop");
    const short = (category) => category && { name: category.name, slug: category.slug };
    const snapshot = {
      products: products.map(({ name, slug, vol, image, shop3dModel, category }) => ({ name, slug, vol, image, shop3dModel, category: short(category) })),
      categories: categories.map(short),
      game: config.theme,
    };
    writeFileSync(new URL("../netlify/lib/snapshot.js", import.meta.url), `// Written by scripts/catalogue-snapshot.mjs.\nexport default ${JSON.stringify(snapshot, null, 2)};\n`);
    console.log(`Saved ${products.length} products and ${categories.length} categories.`);
  } catch (error) {
    console.warn(`The shop's list was not saved, the last one stays: ${error.message}`);
  }
}
