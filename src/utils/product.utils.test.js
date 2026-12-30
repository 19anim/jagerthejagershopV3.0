import { describe, expect, it } from "vitest";
import {
  clampQuantityToStock,
  filterAndSortProducts,
  getProductDetailPath,
  productTitle,
  readFilters,
  volumeGroup,
  volumeMl,
  writeFilter,
} from "./product.utils";

const bottle = { _id: "cat-1", name: "Jagermeister Original", slug: "Jagermeister-Original" };
const glass = { _id: "cat-2", name: "Ly", slug: "ly" };

const products = [
  { _id: "1", name: "Jagermeister Original 700ml", vol: "700ml", slug: "alpha", priceInInteger: 300, stock: 2, soldAmount: 4, isBestSeller: true, createdAt: "2026-01-01", category: bottle },
  { _id: "2", name: "Thuốc ho con hươu nội địa Đức", vol: "1000ml", slug: "bravo", priceInInteger: 500, stock: 0, soldAmount: 10, isBestSeller: false, createdAt: "2026-02-01", category: bottle },
  { _id: "3", name: "Ly shot xanh", vol: "40ml", slug: "charlie", priceInInteger: 100, stock: 9, soldAmount: 20, isBestSeller: false, createdAt: "2026-03-01", category: glass },
];
const ids = (filters) => filterAndSortProducts(products, filters).map((product) => product._id);

describe("product utils", () => {
  it("builds localized-ready product detail paths from category and product slugs", () => {
    expect(getProductDetailPath(products[2])).toBe("/products/ly/charlie");
  });

  it("clamps quantities to available stock", () => {
    expect(clampQuantityToStock(5, 2)).toBe(2);
    expect(clampQuantityToStock(-1, 2)).toBe(1);
    expect(clampQuantityToStock(3, 0)).toBe(0);
  });

  it("shows the shop's name for the drink, without the volume", () => {
    expect(productTitle(products[0])).toBe("Thuốc ho con hươu");
    expect(productTitle({ name: "Jagermeister Orange 20ml", vol: "20ml" })).toBe("Thuốc ho con hươu Orange");
    expect(productTitle({ name: "Jägermeister Original nội địa Đức 100ml", vol: "100ml" })).toBe("Thuốc ho con hươu nội địa Đức");
    expect(productTitle({ name: "Nón xô" })).toBe("Nón xô");
  });
});

describe("volume", () => {
  it("reads the ways a volume is written", () => {
    expect(["700ml", "70cl", "0,7L", "1 lít", "1000 ML", "", undefined].map(volumeMl)).toEqual([700, 700, 700, 1000, 1000, null, null]);
  });

  it("groups drinks only", () => {
    const group = (vol, category = bottle) => volumeGroup({ vol, category });
    expect(["20ml", "99ml", "100ml", "350ml", "700ml", "1000ml", "500ml"].map((vol) => group(vol))).toEqual(["mini", "mini", "medium", "medium", "700", "1000", null]);
    expect(group("40ml", glass)).toBeNull();
    expect(group("")).toBeNull();
  });
});

describe("filterAndSortProducts", () => {
  it("sorts without mutating the original product list", () => {
    expect(ids({ sortBy: "price-asc" })).toEqual(["3", "1", "2"]);
    expect(ids({ sortBy: "newest" })).toEqual(["3", "2", "1"]);
    expect(products.map((product) => product._id)).toEqual(["1", "2", "3"]);
  });

  it("puts the shop's best sellers first, then the most sold", () => {
    expect(ids({})).toEqual(["1", "3", "2"]);
  });

  it("finds products without accents and by the original name", () => {
    expect(ids({ searchTerm: "jager" })).toEqual(["1", "2"]);
    expect(ids({ searchTerm: "thuoc ho" })).toEqual(["1", "2"]);
    expect(ids({ searchTerm: "  noi dia DUC " })).toEqual(["2"]);
    expect(ids({ searchTerm: "1 lít" })).toEqual(["2"]);
    expect(ids({ searchTerm: "vodka" })).toEqual([]);
  });

  it("combines category, volume and stock", () => {
    expect(ids({ category: "cat-2" })).toEqual(["3"]);
    expect(ids({ category: "Jagermeister-Original", inStockOnly: true })).toEqual(["1"]);
    expect(ids({ volume: "1000" })).toEqual(["2"]);
    expect(ids({ volume: "mini" })).toEqual([]);
  });
});

describe("filters in the URL", () => {
  it("round-trips and leaves defaults out", () => {
    let params = new URLSearchParams("theme=tet");
    params = writeFilter(params, "searchTerm", "hươu");
    params = writeFilter(params, "volume", "700");
    params = writeFilter(params, "inStockOnly", true);
    params = writeFilter(params, "sortBy", "price-asc");
    expect(params.toString()).toBe("theme=tet&q=h%C6%B0%C6%A1u&vol=700&stock=1&sort=price-asc");
    expect(readFilters(params)).toEqual({ searchTerm: "hươu", volume: "700", inStockOnly: true, sortBy: "price-asc" });
    for (const [key, value] of [["searchTerm", ""], ["volume", ""], ["inStockOnly", false], ["sortBy", "best-selling"]]) {
      params = writeFilter(params, key, value);
    }
    expect(params.toString()).toBe("theme=tet");
  });

  it("ignores values it does not know", () => {
    expect(readFilters(new URLSearchParams("vol=5&sort=random&stock=yes"))).toEqual({ searchTerm: "", volume: "", inStockOnly: false, sortBy: "best-selling" });
  });
});
