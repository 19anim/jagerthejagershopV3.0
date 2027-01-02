import { formatPrice, productTitle, shopText } from "../product.utils";

// Showing combos and quantity prices. What a cart costs is always the server's answer; the sums here only serve the
// product page and the owner's form while it is being filled in.
export const fill = (text, values) => Object.entries(values).reduce((result, [name, value]) => result.replaceAll(`{${name}}`, value), text);

// The quantity prices that are still below the product's own price, smallest quantity first.
export const tiersOf = (product) =>
  (Array.isArray(product?.quantityPrices) ? product.quantityPrices : [])
    .filter(({ from, price }) => from > 1 && price > 0 && price < product.priceInInteger)
    .sort((a, b) => a.from - b.from);

export const tierFor = (product, quantity) =>
  tiersOf(product).filter(({ from }) => quantity >= from).reduce((best, tier) => (!best || tier.price < best.price ? tier : best), null);

const sum = (list, value) => list.reduce((total, one) => total + value(one), 0);

// `parts` are [{ product, quantity }]: what they cost one by one, and with the quantity prices.
export const normalTotal = (parts) => sum(parts, ({ product, quantity }) => product.priceInInteger * quantity);
export const totalWithTiers = (parts) => sum(parts, ({ product, quantity }) => (tierFor(product, quantity)?.price ?? product.priceInInteger) * quantity);

// "Combo Quà biếu", also when the owner typed the word already.
export const comboTitle = (name, t) => (/^(combo|set)\s/i.test(name) ? shopText(name) : `${t("comboPrefix")} ${shopText(name)}`);

export const offerText = ({ kind, name, count, from }, t) =>
  kind === "COMBO" ? `${comboTitle(name, t)}${count > 1 ? ` x${count}` : ""}` : fill(t("offerQuantity"), { from, name: shopText(name) });

export const partText = ({ product, quantity }) => [quantity, productTitle(product), product.vol].filter(Boolean).join(" ");

export const savingText = (saving, t) => fill(t("comboSave"), { amount: formatPrice(saving) });
