// Orders on the website are paid as agreed with the shop (TO_ARRANGE). The others are from older orders and the
// Telegram bot.
const PAYMENTS = { TO_ARRANGE: "paymentToArrange", CASH: "cashPayment", TRANSFER_TECHCOMBANK: "techcombankPayment", TRANSFER_MOMO: "momoPayment" };

export const paymentText = (method, t) => (PAYMENTS[method] ? t(PAYMENTS[method]) : method || "-");

// The same list as the server. A cancelled order stays cancelled.
export const ORDER_STATUSES = ["CREATED", "CONFIRMED", "PAID", "SHIPPING", "COMPLETED", "CANCELLED"];
const STEPS = ORDER_STATUSES.slice(0, -1);

export const statusText = (name, t) => (ORDER_STATUSES.includes(name) ? t(`orderStatus_${name}`) : name || "-");

// The account pages get the status as a list of documents, the private link as its name.
export const currentStatus = ({ status }) => (Array.isArray(status) ? status[0]?.statusName : status) || "CREATED";

export const orderCode = ({ code, _id }) => code || String(_id || "").slice(-6).toUpperCase();

export const trackingPath = (locale, key) => `/${locale}/order/${key}`;

// Saved as a number, so its first 0 is missing.
export const phoneText = (phone) => String(phone ?? "").replace(/^(?=\d{9}$)/, "0");

// The steps to show, with when each was reached. A payment the shop never noted is left out once the order has moved
// on, and a cancelled order only shows how far it came.
export const orderSteps = (order) => {
  const status = currentStatus(order);
  const reached = Object.fromEntries((order.history || []).map(({ status: name, at }) => [name, at]));
  const step = (name, isDone) => ({ name, at: name === "CREATED" ? order.createdAt : reached[name], isDone, isCurrent: name === status });
  if (status === "CANCELLED") return [...STEPS.filter((name) => name === "CREATED" || reached[name]), status].map((name) => step(name, true));
  const current = STEPS.indexOf(status);
  return STEPS.map((name, index) => step(name, index <= current)).filter(({ name, at, isDone, isCurrent }) => name !== "PAID" || at || isCurrent || !isDone);
};
