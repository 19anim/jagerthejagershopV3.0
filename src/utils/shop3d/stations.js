// Sorts the catalogue into the arches of the 3D shop. Pure: no three.js.
import { BOTTLE_HEIGHTS, bottleModel } from "../bottle-art";
import { categoryKind, groupByCategory } from "../category.utils";
import { getProductStock } from "../product.utils";

export const MAX_BOTTLES = 6;
export const BOTTLE_SCALE = 3; // bottles are shown three times life size
const TALLEST = BOTTLE_HEIGHTS["1000ml"];
const DEFAULT_SEASON_MODELS = ["goc-1000ml", "goc-700ml", "goc-20ml"];

const chunk = (list) =>
  Array.from({ length: Math.ceil(list.length / MAX_BOTTLES) }, (_, i) => list.slice(i * MAX_BOTTLES, (i + 1) * MAX_BOTTLES));

// "original", "special", "gifts", or null for a drink that has no 3D bottle yet (sold in 2D only).
const placeOf = (product) => {
  const kind = categoryKind(product.category);
  const model = bottleModel(product);
  if (kind === "original") return model && "original";
  if (kind === "special" || kind === "limited") return model && "special";
  if (kind === "other" && model) return "special";
  return "gifts";
};

// What the admin ticked for a season, or the three default bottles.
export const pickSeasonProducts = (products, picks) => {
  const available = products.filter((product) => bottleModel(product) && getProductStock(product) > 0);
  const find = (test) => available.find(test);
  const picked = (picks || []).map((id) => find((product) => product._id === id)).filter(Boolean);
  if (picked.length) return picked.slice(0, MAX_BOTTLES);
  return DEFAULT_SEASON_MODELS.map((model) => find((product) => bottleModel(product) === model)).filter(Boolean);
};

export const buildStations = ({ products, theme, picks }) => {
  const at = (place) => products.filter((product) => placeOf(product) === place);
  const gifts = at("gifts");
  const categories = [...new Map(gifts.filter((p) => p.category).map((p) => [p.category._id, p.category])).values()];
  const bottles = (id, list) => ({ id, pages: chunk(list) });
  return [
    bottles("original", at("original")),
    bottles("best", products.filter((product) => product.isBestSeller && bottleModel(product))),
    theme && bottles("season", pickSeasonProducts(products, picks?.[theme])),
    bottles("special", at("special")),
    { id: "gifts", groups: groupByCategory(gifts, categories).map((group) => ({ ...group, kind: categoryKind(group.category) })) },
  ].filter((station) => station && (station.pages || station.groups).length > 0);
};

// [x, z, plinth height, plinth radius] inside an arch, biggest bottle first.
const SLOTS = {
  1: [[0, -0.36, 0.62, 0.4]],
  2: [[-0.42, -0.45, 0.62, 0.36], [0.45, -0.2, 0.4, 0.32]],
  3: [[-0.1, -0.5, 0.72, 0.38], [0.56, -0.32, 0.46, 0.27], [-0.62, 0.02, 0.36, 0.24]],
  4: [[-0.24, -0.56, 0.84, 0.34], [0.5, -0.46, 0.6, 0.31], [-0.72, -0.02, 0.42, 0.25], [0.12, 0.06, 0.34, 0.23]],
  5: [[0, -0.6, 0.9, 0.32], [-0.64, -0.42, 0.66, 0.29], [0.64, -0.42, 0.66, 0.29], [-0.3, 0.08, 0.4, 0.23], [0.32, 0.1, 0.32, 0.22]],
  6: [[0, -0.62, 0.92, 0.31], [-0.6, -0.5, 0.7, 0.28], [0.6, -0.5, 0.7, 0.28], [-0.34, 0.02, 0.44, 0.24], [0.3, 0.05, 0.36, 0.22], [0.8, 0.12, 0.24, 0.19]],
};

const heightOf = (model) => BOTTLE_HEIGHTS[model.split("-")[1]];

// `at` is the point the camera looks at in close-up; `zoom` below 1 brings it nearer, for small bottles.
export const placeBottles = (products) =>
  products
    .map((product) => ({ id: product._id, product, model: bottleModel(product) }))
    .sort((a, b) => heightOf(b.model) - heightOf(a.model))
    .map((item, i) => {
      const [x, z, h, r] = SLOTS[products.length][i];
      const height = heightOf(item.model);
      return { ...item, x, z, h, r, at: [x, h + (height * BOTTLE_SCALE) / 2, z], zoom: 0.45 + (0.55 * height) / TALLEST };
    });

// Two shelves; more groups make narrower columns with smaller objects.
export const placeGifts = (groups) => {
  const cols = Math.ceil(groups.length / 2), width = 2.02 / cols, scale = Math.min(1, width / 0.5);
  return groups.map((group, i) => {
    const x = ((i % cols) + 0.5 - cols / 2) * width, y = i < cols ? 1.28 : 0.5, z = -0.42;
    return { id: `gift-${group.category?._id || "other"}`, group, x, y, z, scale, at: [x, y + 0.24 * scale, z], zoom: 0.85 };
  });
};
