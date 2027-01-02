import { getProductStock } from "./product.utils";

// Orders that are over, one way or the other. While one is on its way, a second one is more likely a mistake.
export const canReorder = (status) => status === "COMPLETED" || status === "CANCELLED";

// Puts the products of an order back into the cart, as they are sold today. `lines` says what became of each one.
// A product that is in the cart already gets at least the number of the order, so pressing twice changes nothing.
export const planReorder = (orderItems, products, cartItems) => {
  const today = new Map(products.map((product) => [product._id, product]));
  const next = [...cartItems];
  const lines = orderItems.map(({ item, quantity: wanted, price }) => {
    const product = today.get(item?._id || item);
    const { name, vol } = product || item || {};
    const line = { name, vol, wanted, quantity: 0 };
    if (!product) return { ...line, kind: "gone" };
    const stock = getProductStock(product);
    if (stock === 0) return { ...line, kind: "soldOut" };
    const at = next.findIndex(({ _id }) => _id === product._id);
    const quantity = Math.min(Math.max(wanted, at < 0 ? 0 : next[at].quantity), stock);
    if (at < 0) next.push({ ...product, quantity });
    else next[at] = { ...next[at], ...product, quantity };
    // Orders from before prices were kept cannot tell what changed.
    return { ...line, quantity, kind: stock < wanted ? "fewer" : "added", priceBefore: price ?? null, priceNow: product.priceInInteger };
  });
  return { cartItems: next, lines, hasAny: lines.some(({ quantity }) => quantity > 0) };
};
