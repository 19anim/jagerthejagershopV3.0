// "Thuốc ho Đức" -> "thuoc ho duc", so people can search without typing accents.
export const normalizeText = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
