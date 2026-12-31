import { normalizeText } from "./text.utils";

export const CITY = "TP. Hồ Chí Minh";

// An address without a city is from before the shop served other provinces.
export const isCity = (city) => !String(city ?? "").trim() || /ho chi minh|hcm|sai gon/.test(normalizeText(city));

// "ha noi", "Tỉnh Long An" -> the province that holds it now.
export const findProvince = (provinces, city) => {
  const wanted = normalizeText(city).replace(/^(tinh|thanh pho|tp)[.\s]+/, "").trim();
  return provinces.find(({ name, old }) => [name, ...old.split(/,| - /)].some((one) => normalizeText(one).trim() === wanted));
};

// "P4 Q3" -> ["p", "4", "q", "3"]
const words = (text) => normalizeText(text).match(/[a-z]+|\d+/g) || [];
// A number has to be the whole number, so "1" does not find district 10.
const fits = (typed, list) => list.some((word) => (/^\d/.test(typed) ? word === typed : word.startsWith(typed)));
const shortName = (name) => name.replace(/^(Phường|Xã|Đặc khu) /, "");

// Wards whose new name, old names or old district match what was typed; those matching by new name come first.
export const searchWards = (wards, query) => {
  // "quận 1" or "q1" means that district, not a ward that used to be number 1 somewhere else.
  const [asked, district] = normalizeText(query).match(/\bq(?:uan)?[\s.]*(\d+)\b/) || [];
  const typed = words(asked ? normalizeText(query).replace(asked, " ") : query);
  const ranked = wards.filter((ward) => !district || words(ward.district).includes(district)).map((ward) => {
    const name = words(ward.name);
    if (typed.every((word) => fits(word, name))) return { ward, rank: 0 };
    return { ward, rank: typed.every((word) => fits(word, [...name, ...words(ward.old), ...words(ward.district)])) ? 1 : 2 };
  });
  return ranked
    .filter(({ rank }) => rank < 2)
    .sort((a, b) => a.rank - b.rank || shortName(a.ward.name).localeCompare(shortName(b.ward.name), "vi", { numeric: true }))
    .map(({ ward }) => ward);
};
