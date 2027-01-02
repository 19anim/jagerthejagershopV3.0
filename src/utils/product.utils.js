import { isDrinkCategory } from "./category.utils.js";
import { normalizeText } from "./text.utils.js";

export const DEFAULT_PRODUCT_SORT = "best-selling";
export const PRODUCT_SORTS = ["best-selling", "newest", "price-asc", "price-desc"];
export const LOW_STOCK = 10; // below this the shop says how many are left
export const VOLUME_GROUPS = ["mini", "medium", "700", "1000"];

const SHOP_NAME = "Thuốc ho con hươu";

export const getProductCategorySlug = (product) => product?.category?.slug || "all";

export const getProductDetailPath = (product) =>
  `/products/${getProductCategorySlug(product)}/${product?.slug || product?._id}`;

// "530.000 VNĐ", as the shop writes its own prices, in any browser language.
export const formatPrice = (amount) => `${Number(amount).toLocaleString("vi-VN")} VNĐ`;

export const getProductStock = (product) => Math.max(0, Number(product?.stock) || 0);

export const clampQuantityToStock = (quantity, stock) => {
  const normalizedQuantity = Math.max(1, Number(quantity) || 1);
  const normalizedStock = getProductStock({ stock });
  if (normalizedStock <= 0) return 0;
  return Math.min(normalizedQuantity, normalizedStock);
};

// Customers see the shop's own name for the drink, whatever the admin typed.
export const shopText = (text) => (text || "").replace(/j(ä|a|ae)germeister(\s+original)?/gi, SHOP_NAME).trim();

// The volume is shown on its own line, so it is dropped from the end of the name.
export const productTitle = (product) => {
  const name = shopText(product?.name);
  const volume = (product?.vol || "").trim();
  if (volume && name.toLowerCase().endsWith(` ${volume.toLowerCase()}`)) {
    return name.slice(0, -volume.length).trim();
  }
  return name;
};

// What sets a special bottle apart: "Orange", "Cold Brew". The whole name when there is nothing else.
export const productFlavour = (product) => productTitle(product).replace(SHOP_NAME, "").trim() || SHOP_NAME;

export const volumeMl = (vol) => {
  const match = normalizeText(vol).match(/(\d+(?:[.,]\d+)?)\s*(ml|cl|l)/);
  if (!match) return null;
  return Math.round(Number(match[1].replace(",", ".")) * { ml: 1, cl: 10, l: 1000 }[match[2]]);
};

// Only drinks are grouped by volume: a 40ml shot glass is not a mini bottle.
export const volumeGroup = (product) => {
  const ml = volumeMl(product?.vol);
  if (!ml || !isDrinkCategory(product?.category)) return null;
  if (ml < 100) return "mini";
  if (ml <= 350) return "medium";
  if (ml >= 650 && ml <= 750) return "700";
  if (ml >= 1000) return "1000";
  return null;
};

// "jager" must still find a bottle called "Thuốc ho con hươu", and the other way round.
const searchableText = (product) =>
  normalizeText(
    [
      product.name,
      productTitle(product),
      product.vol,
      volumeMl(product.vol) === 1000 && "1 lít",
      product.category?.name,
      product.category?.slug,
      normalizeText(product.name).includes("thuoc ho con huou") && "jagermeister",
    ]
      .filter(Boolean)
      .join(" ")
  );

const COMPARE = {
  "price-asc": (a, b) => a.priceInInteger - b.priceInInteger,
  "price-desc": (a, b) => b.priceInInteger - a.priceInInteger,
  newest: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
  // The shop's own picks first, then what actually sold.
  "best-selling": (a, b) =>
    Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || (b.soldAmount || 0) - (a.soldAmount || 0),
};

export const filterAndSortProducts = (products, filters = {}) => {
  const { searchTerm = "", category = "ALL", volume = "", inStockOnly = false, sortBy } = filters;
  const words = normalizeText(searchTerm).split(/\s+/).filter(Boolean);

  return products
    .filter((product) => {
      const text = words.length ? searchableText(product) : "";
      return (
        words.every((word) => text.includes(word)) &&
        (category === "ALL" || product.category?._id === category || product.category?.slug === category) &&
        (!volume || volumeGroup(product) === volume) &&
        (!inStockOnly || getProductStock(product) > 0)
      );
    })
    .sort(COMPARE[sortBy] || COMPARE[DEFAULT_PRODUCT_SORT]);
};

// Filters live in the URL so going back, reloading or sharing the link keeps them.
const PARAMS = { searchTerm: "q", volume: "vol", inStockOnly: "stock", sortBy: "sort" };

export const readFilters = (params) => ({
  searchTerm: params.get("q") || "",
  volume: VOLUME_GROUPS.includes(params.get("vol")) ? params.get("vol") : "",
  inStockOnly: params.get("stock") === "1",
  sortBy: PRODUCT_SORTS.includes(params.get("sort")) ? params.get("sort") : DEFAULT_PRODUCT_SORT,
});

export const writeFilter = (params, key, value) => {
  const next = new URLSearchParams(params);
  if (!value || (key === "sortBy" && value === DEFAULT_PRODUCT_SORT)) next.delete(PARAMS[key]);
  else next.set(PARAMS[key], value === true ? "1" : value);
  return next;
};
