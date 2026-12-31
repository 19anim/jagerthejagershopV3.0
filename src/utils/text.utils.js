// "Thuốc ho Đức" -> "thuoc ho duc", so people can search without typing accents.
export const normalizeText = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

// The same rule as the server: 9 to 12 digits, spaces and dots allowed.
export const isPhone = (value) => /^\+?\d{9,12}$/.test(String(value ?? "").replace(/[\s.-]/g, ""));
