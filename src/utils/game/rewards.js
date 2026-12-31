// Words for a reward, whether it is a milestone in the game's settings or a voucher made from one.
const money = (amount) => (amount % 1000 === 0 ? `${(amount / 1000).toLocaleString("vi-VN")}k` : `${amount.toLocaleString("vi-VN")}đ`);

export const rewardText = ({ type, amount, percent, maxDiscount }, t) => {
  if (type === "SHIPPING") return t("rewardShipping").replace("{amount}", money(amount));
  const text = t("rewardBill").replace("{percent}", percent);
  return maxDiscount ? `${text}, ${t("rewardMax").replace("{amount}", money(maxDiscount))}` : text;
};

// The two halves of a ticket: how much, and on what.
export const rewardValue = ({ type, amount, percent }) => (type === "SHIPPING" ? `-${money(amount)}` : `-${percent}%`);
export const rewardWhat = ({ type, maxDiscount }, t) => {
  if (type === "SHIPPING") return t("ticketShipping");
  return maxDiscount ? `${t("ticketBill")}, ${t("rewardMax").replace("{amount}", money(maxDiscount))}` : t("ticketBill");
};

// Fills the small tickets on screen while playing. Returns how many are reached.
export const fillTickets = (rail, tiers, score) => {
  let from = 0;
  tiers.forEach((tier, i) => {
    const ticket = rail.children[i];
    ticket.style.setProperty("--p", Math.min(1, Math.max(0, (score - from) / (tier.score - from))).toFixed(3));
    ticket.dataset.reached = score >= tier.score;
    from = tier.score;
  });
  return tiers.filter((tier) => score >= tier.score).length;
};

// What the buyer has to know before choosing it; empty when it fits any order.
export const rewardTerms = ({ minOrder, categories }, t, categoryNames = {}) => {
  const terms = [];
  if (minOrder) terms.push(t("rewardMinOrder").replace("{amount}", money(minOrder)));
  if (categories?.length) {
    const names = categories.map((id) => categoryNames[id]).filter(Boolean);
    terms.push(names.length === categories.length ? t("rewardOnlyFor").replace("{names}", names.join(", ")) : t("rewardSomeProducts"));
  }
  return terms.join(". ");
};

// One product's price with a bill voucher, or null when the voucher does not change it. The server
// works out the real discount when the order is placed.
export const priceWith = (voucher, product) => {
  const price = Number(product?.priceInInteger);
  if (voucher?.type !== "BILL" || !price || price < (voucher.minOrder || 0)) return null;
  const { categories = [], percent, maxDiscount } = voucher;
  if (categories.length && !categories.map(String).includes(String(product.category?._id || product.category))) return null;
  const off = Math.floor((price * percent) / 100);
  return price - (maxDiscount ? Math.min(off, maxDiscount) : off);
};
