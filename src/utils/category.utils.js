import { normalizeText } from "./text.utils.js";

// Categories are created by the shop in the admin pages, so the code only guesses what one is
// from its slug and name (English or Vietnamese). Anything unknown is "other": it still shows
// up everywhere, with a generic icon.
const KINDS = [
  ["pourer", /pourer|dau rot/, "funnel-outline"],
  ["tinbox", /tin ?box|hop thiec/, "cube-outline"],
  ["zippo", /zippo|bat lua/, "flame-outline"],
  ["flask", /flask|flachmann|binh bo tui|binh (dung )?ruou/, "water-outline"],
  ["souvenir", /souvenir|merch|luu niem|phu kien/, "bag-handle-outline"],
  ["glass", /glass|\bly\b/, "beer-outline"],
  ["pack", /pack|gift|bo qua|combo/, "gift-outline"],
  ["limited", /limited|gioi han/, "ribbon-outline"],
  ["special", /special|dac biet/, "sparkles-outline"],
  ["original", /original|vi goc/, "wine-outline"],
];
const NOT_DRINKS = ["pourer", "tinbox", "zippo", "flask", "souvenir", "glass", "pack"];

const findKind = (category) => {
  const text = normalizeText(`${category?.slug || ""} ${category?.name || ""}`).replace(/[-_]/g, " ");
  return KINDS.find(([, pattern]) => pattern.test(text));
};

export const categoryKind = (category) => findKind(category)?.[0] || "other";
export const categoryIcon = (category) => findKind(category)?.[2] || "pricetag-outline";
export const isDrinkCategory = (category) => !NOT_DRINKS.includes(categoryKind(category));

// The shop never shows the maker's name in its own interface.
export const categoryTitle = (category) => {
  const name = category?.name || "";
  return name.replace(/j(ä|a|ae)germeister/i, "").trim() || name;
};

// One group per category that has products, in the shop's order; products whose category
// is missing or was deleted come last instead of disappearing.
export const groupByCategory = (products, categories) => {
  const groups = categories.map((category) => ({
    category,
    products: products.filter((product) => product.category?._id === category._id),
  }));
  const known = new Set(categories.map((category) => category._id));
  groups.push({ category: null, products: products.filter((product) => !known.has(product.category?._id)) });
  return groups.filter((group) => group.products.length > 0);
};
