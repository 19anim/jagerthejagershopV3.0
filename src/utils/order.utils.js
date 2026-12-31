// Orders on the website are paid as agreed with the shop (TO_ARRANGE). The others are from older orders and the
// Telegram bot.
const PAYMENTS = { TO_ARRANGE: "paymentToArrange", CASH: "cashPayment", TRANSFER_TECHCOMBANK: "techcombankPayment", TRANSFER_MOMO: "momoPayment" };

export const paymentText = (method, t) => (PAYMENTS[method] ? t(PAYMENTS[method]) : method || "-");
