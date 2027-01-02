// Times are always the shop's, wherever the owner opens the page.
const ZONE = "Asia/Ho_Chi_Minh";
const inVietnam = (date, options) => new Date(date).toLocaleString("en-GB", { timeZone: ZONE, ...options });

export const clock = (date) => inVietnam(date, { hour: "2-digit", minute: "2-digit" });
export const dayMonth = (date) => inVietnam(date, { day: "2-digit", month: "2-digit" });
export const fullDate = (date) => inVietnam(date, { day: "2-digit", month: "2-digit", year: "numeric" });

export const fill = (text, values) => Object.entries(values).reduce((result, [name, value]) => result.replace(`{${name}}`, value), text);

export const money = (amount) => `${Number(amount).toLocaleString("vi-VN")}đ`;

// 25 minutes, 3 hours, 4 days: one number is enough to decide.
export const span = (ms, t) => {
  const minutes = Math.max(Math.floor(ms / 60000), 0);
  if (minutes < 60) return fill(t("ovMinutes"), { n: minutes });
  return minutes < 2880 ? fill(t("ovHours"), { n: Math.floor(minutes / 60) }) : fill(t("ovDays"), { n: Math.floor(minutes / 1440) });
};

// "2,5 tr" and "500k", for the axis only.
export const shortMoney = (amount, t) => {
  if (amount >= 1e6) return fill(t("ovMillion"), { n: (amount / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) });
  return amount >= 1000 ? fill(t("ovThousand"), { n: Math.round(amount / 1000) }) : String(amount);
};

// The lowest round number the highest column fits under; half of it is round too.
export const niceTop = (value) => {
  if (value <= 0) return 0;
  const unit = 10 ** Math.floor(Math.log10(value));
  return [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].map((step) => Math.round(step * unit)).find((top) => top >= value);
};

// "2026-05" to "2027-01", newest first.
export const monthsBetween = (first, last) => {
  const months = [];
  let [year, month] = last.split("-").map(Number);
  for (let key = last; key >= first && months.length < 120; key = `${year}-${String(month).padStart(2, "0")}`) {
    months.push(key);
    month -= 1;
    if (month === 0) { month = 12; year -= 1; }
  }
  return months;
};
export const monthText = (key) => key.split("-").reverse().map(Number).join("/");
