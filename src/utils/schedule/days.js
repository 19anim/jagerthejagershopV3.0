// Days are keys like "2027-02-04", as the server sends them: the shop's days, whatever the visitor's clock says.
const WEEKDAYS = {
  vi: ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// Monday first.
export const WEEK = { vi: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"], en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] };

const fill = (text, values) => Object.entries(values).reduce((result, [name, value]) => result.replace(`{${name}}`, value), text);
const parts = (key) => key.split("-").map(Number);

// "4/2", or "4 February" in English, where 4/2 could be April.
export const shortDay = (key, locale) => {
  const [, month, day] = parts(key);
  return locale === "en" ? `${day} ${MONTHS[month - 1]}` : `${day}/${month}`;
};
// Places before the first day in a week that starts on Monday.
export const weekPlace = (key) => (new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7;
export const dayText = (key, locale) => `${WEEKDAYS[locale][(weekPlace(key) + 1) % 7]} ${shortDay(key, locale)}`;

export const hoursText = ({ from, until }, t) => fill(t("dayHours"), { from, until });
const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);
// "Thứ Năm 4/2, buổi sáng (8h đến 12h)"
export const bookedText = ({ day, part, ...hours }, t, locale) => fill(t("dayAndPart"), { day: dayText(day, locale), part: lower(t(`dayPart_${part}`)), hours: hoursText(hours, t) });

export const closedText = ({ from, to }, t, locale) => fill(t(from === to ? "dayOneOff" : "dayRangeOff"), { from: dayText(from, locale), to: dayText(to, locale) });
export const lastOrderText = (name, { day, tet }, t, locale) => fill(t(name), { day: dayText(day, locale), tet: shortDay(tet, locale) });
export const withDay = (name, key, t, locale) => fill(t(name), { day: dayText(key, locale) });

// The chosen day as the order sends it, with the hours that were shown. Null while something is missing, or when the
// shop has changed it since.
export const bookedSlot = (schedule, chosen) => {
  const day = schedule?.days.find((one) => one.day === chosen?.day);
  const part = schedule?.parts.find(({ key }) => key === chosen?.part);
  if (!part || !day?.parts.includes(part.key)) return null;
  return { day: day.day, part: part.key, from: part.from, until: part.until };
};
