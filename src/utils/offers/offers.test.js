import { describe, expect, it } from "vitest";
import { comboTitle, normalTotal, offerText, partText, tierFor, tiersOf, totalWithTiers } from "./offers";
import { offerTexts } from "./texts";

const big = { _id: "p700", name: "Jagermeister Original 700ml", vol: "700ml", priceInInteger: 430000, quantityPrices: [{ from: 12, price: 380000 }, { from: 6, price: 400000 }] };
const small = { _id: "p20", name: "Jagermeister Original 20ml", vol: "20ml", priceInInteger: 60000 };
const t = (key) => offerTexts.vi[key];

describe("quantity prices", () => {
  it("start at their quantity", () => {
    expect([1, 5, 6, 11, 12, 40].map((quantity) => tierFor(big, quantity)?.price)).toEqual([undefined, undefined, 400000, 400000, 380000, 380000]);
    expect(tierFor(small, 99)).toBeNull();
  });

  it("are in order, without the ones that save nothing", () => {
    expect(tiersOf(big).map(({ from }) => from)).toEqual([6, 12]);
    expect(tiersOf({ ...big, priceInInteger: 390000 }).map(({ from }) => from)).toEqual([12]);
    expect([undefined, null, {}, { ...big, quantityPrices: "x" }].map(tiersOf)).toEqual([[], [], [], []]);
  });

  it("count in the sum of a list", () => {
    const parts = [{ product: big, quantity: 6 }, { product: small, quantity: 2 }];
    expect(normalTotal(parts)).toBe(2700000);
    expect(totalWithTiers(parts)).toBe(2520000);
  });
});

describe("words", () => {
  it("say combo once", () => {
    expect(comboTitle("Quà biếu", t)).toBe("Combo Quà biếu");
    expect(comboTitle("combo Quà biếu", t)).toBe("combo Quà biếu");
    expect(comboTitle("Combori", t)).toBe("Combo Combori");
  });

  it("name what was taken off", () => {
    expect(offerText({ kind: "COMBO", name: "Quà biếu", count: 2 }, t)).toBe("Combo Quà biếu x2");
    expect(offerText({ kind: "QUANTITY", name: "Ly shot", from: 6, count: 8 }, t)).toBe("Giá từ 6 chai, Ly shot");
    expect(partText({ product: big, quantity: 2 })).toBe("2 Thuốc ho con hươu 700ml");
  });

  it("are the same set in both languages, and never push", () => {
    expect(Object.keys(offerTexts.en)).toEqual(Object.keys(offerTexts.vi));
    const buyers = Object.entries(offerTexts.vi).filter(([key]) => !key.startsWith("admin")).map(([, text]) => text).join(" ");
    expect(buyers).not.toMatch(/khuyến mại|khuyến mãi|uống/i);
  });
});
