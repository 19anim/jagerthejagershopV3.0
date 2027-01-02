// What a Tết card is made of. The server has the same limits, see gift.service there.
import { isPhone } from "../text.utils";
import { TET_DATES } from "../shop3d/themes";

export const DESIGNS = ["mai", "song", "lan"];
export const LIMITS = { to: 40, from: 40, wish: 240 };
export const MAX_LINES = 6;
export const WISHES = [0, 1, 2, 3, 4, 5]; // cardWish_0 and so on in the dictionary

const clean = (text) => String(text ?? "").replace(/[^\S\n]+/g, " ").trim();
export const wishLines = (wish) => clean(wish).split("\n").map((line) => line.trim()).filter(Boolean);

/** The first thing that is still wrong with a draft, as a key of the dictionary, or null. */
export const cardProblem = ({ to, from, wish, design, phone }) => {
  if (!clean(to)) return "cardNeedsTo";
  if (!clean(from)) return "cardNeedsFrom";
  if (!clean(wish)) return "cardNeedsWish";
  if (clean(to).length > LIMITS.to || clean(from).length > LIMITS.from || clean(wish).length > LIMITS.wish || wishLines(wish).length > MAX_LINES) return "cardTooLong";
  if (!DESIGNS.includes(design)) return "cardNeedsDesign";
  return clean(phone) && !isPhone(phone) ? "cardPhoneWrong" : null;
};

/** What goes to the server with the order, or undefined when the order is no gift. */
export const toGift = ({ isOn, to, from, wish, design, phone } = {}) => (isOn ? { to: clean(to), from: clean(from), wish: wishLines(wish).join("\n"), design, ...(clean(phone) && { phone: clean(phone) }) } : undefined);

export const cardPath = (locale, key) => `/${locale}/thiep/${key}`;
export const isCardPage = (pathname) => /^\/(vi|en)\/thiep\/[^/]+/.test(pathname);

// ---- how large the words may be, in hundredths of the width of the card
const ROOM = { wide: 76, high: 77 }; // for the names and the wish together
const SIZES = [9, 8, 7.1, 6.3, 5.7, 5.1, 4.6, 4.1, 3.7];
const LINE = 1.36; // as in card.css
const wide = (line) => line.length + 0.6 * (line.match(/\p{Lu}/gu) || []).length; // capitals are wider
const high = (lines, size) => lines.reduce((sum, line) => sum + Math.ceil((wide(line) * size * 0.45) / ROOM.wide), 0) * size * LINE;
export const nameSize = (name) => (name.length <= 12 ? 10 : name.length <= 20 ? 8 : name.length <= 30 ? 6.4 : 5.4);
export const wishSize = ({ to, from, wish }) => {
  const room = ROOM.high - high([`Gửi ${to}`], nameSize(to)) - high([from], nameSize(from));
  return SIZES.find((size) => high(wishLines(wish), size) <= room) ?? SIZES.at(-1);
};

// ---- the calendar
const DAY = 86400000;
const vietnamDay = (now) => Math.floor((now + 7 * 3600000) / DAY);
const BEFORE = 60, AFTER = 15; // up to the first full moon of the year

/** Whether the shop offers cards: from two months before Tết to the full moon after it. */
export const isCardSeason = (now = Date.now()) => Object.values(TET_DATES).some((date) => {
  const left = Date.parse(date) / DAY - vietnamDay(now);
  return left <= BEFORE && left >= -AFTER;
});
/** The year a card written now is for. */
export const cardYear = (now = Date.now()) => {
  const date = new Date(now + 7 * 3600000);
  return date.getUTCFullYear() + (date.getUTCMonth() >= 9 ? 1 : 0);
};

const STEMS = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const BRANCHES = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
export const yearName = (year) => `${STEMS[(year - 4) % 10]} ${BRANCHES[(year - 4) % 12]}`;

export const isNight = (date = new Date()) => date.getHours() >= 18 || date.getHours() < 6;
export const isCalm = () => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
