import { formOf } from "./bottle-forms.js";
import { normalizeText } from "./text.utils.js";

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

// Real height in metres.
export const bottleHeight = (model) => formOf(model).size[0] / 1000;

export const BOTTLE_FILES = [...STYLE_OF_PREFIX].flatMap(([prefix, style]) => SIZES[style].map((size) => `${prefix}-${size}.glb`));

export const bottleModel = (product) => {
  const [, prefix, size] = (product?.shop3dModel || "").trim().toLowerCase().match(/^([a-z]+)-(\d+ml)(?:\.glb)?$/) || [];
  const style = STYLE_OF_PREFIX.get(prefix);
  if (!style || !SIZES[style].includes(size)) return null;
  const isGerman = style === "goc" && normalizeText(product.name).includes("noi dia duc") && SIZES.duc.includes(size);
  return `${isGerman ? "duc" : style}-${size}`;
};
