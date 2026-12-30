import { normalizeText } from "./text.utils";

// Which 3D bottle stands for a product. A model is "<style>-<volume>"; its label is
// src/assets/bottles/label-<model>.webp and its colours are in showroom3d/bottle.jsx.
const SIZES = {
  goc: ["20ml", "100ml", "200ml", "350ml", "700ml", "1000ml"],
  duc: ["100ml", "700ml"],
  cam: ["20ml", "1000ml"],
  winter: ["700ml"],
  coldbrew: ["20ml", "1000ml"],
  scharf: ["700ml"],
  manifest: ["40ml", "1000ml"],
};
// The admin types a file name on the product; these prefixes are the ones already in use.
const STYLE_OF_PREFIX = new Map([
  ["bottle", "goc"], ["orange", "cam"], ["winter", "winter"], ["coldbrew", "coldbrew"], ["scharf", "scharf"], ["manifest", "manifest"],
]);

// Real heights in metres.
export const BOTTLE_HEIGHTS = {
  "20ml": 0.085, "40ml": 0.1, "100ml": 0.138, "200ml": 0.164, "350ml": 0.204, "700ml": 0.244, "1000ml": 0.269,
};

export const BOTTLE_FILES = [...STYLE_OF_PREFIX].flatMap(([prefix, style]) => SIZES[style].map((size) => `${prefix}-${size}.glb`));

export const bottleModel = (product) => {
  const [, prefix, size] = (product?.shop3dModel || "").trim().toLowerCase().match(/^([a-z]+)-(\d+ml)(?:\.glb)?$/) || [];
  const style = STYLE_OF_PREFIX.get(prefix);
  if (!style || !SIZES[style].includes(size)) return null;
  const isGerman = style === "goc" && normalizeText(product.name).includes("noi dia duc") && SIZES.duc.includes(size);
  return `${isGerman ? "duc" : style}-${size}`;
};
