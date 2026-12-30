import { describe, expect, it } from "vitest";
import { buildStations, pickSeasonProducts, placeBottles, placeGifts } from "./stations";

const CATEGORY = {
  original: { _id: "c1", name: "Jagermeister Original", slug: "Jagermeister-Original" },
  special: { _id: "c2", name: "Jagermeister Special", slug: "Jagermeister-Special" },
  limited: { _id: "c3", name: "Limited", slug: "Limited" },
  glass: { _id: "c4", name: "Jagermeister Glass", slug: "Jagermeister-Glass" },
  zippo: { _id: "c5", name: "Zippo", slug: "Zippo" },
};
const make = (_id, category, shop3dModel = "", more = {}) => ({
  _id, name: _id, category: CATEGORY[category], shop3dModel, stock: 5, isBestSeller: false, ...more,
});
const o20 = make("o20", "original", "bottle-20ml.glb");
const o200 = make("o200", "original", "bottle-200ml.glb");
const o700 = make("o700", "original", "bottle-700ml.glb", { isBestSeller: true });
const o1000 = make("o1000", "original", "bottle-1000ml.glb", { isBestSeller: true });
const cam = make("cam", "special", "orange-1000ml.glb");
const spice = make("spice", "special");
const halloween = make("hw", "limited", "winter-700ml.glb");
const shot = make("shot", "glass");
const zippo = make("zippo", "zippo");
const ALL = [o20, o200, o700, o1000, cam, spice, halloween, shot, zippo];

const ids = (products) => products.map((p) => p._id);
const build = (over) => buildStations({ products: ALL, theme: "tet", picks: {}, ...over });
const station = (list, id) => list.find((s) => s.id === id);

describe("buildStations", () => {
  it("sorts the catalogue into five stations, the seasonal one in the middle", () => {
    const list = build();
    expect(list.map((s) => s.id)).toEqual(["original", "best", "season", "special", "gifts"]);
    expect(ids(station(list, "original").pages[0])).toEqual(["o20", "o200", "o700", "o1000"]);
    expect(ids(station(list, "best").pages[0])).toEqual(["o700", "o1000"]);
    expect(ids(station(list, "special").pages[0])).toEqual(["cam", "hw"]); // Spice has no 3D bottle
  });

  it("puts every other category on one shelf of gifts", () => {
    const { groups } = station(build(), "gifts");
    expect(groups.map((g) => [g.kind, ids(g.products)])).toEqual([["glass", ["shot"]], ["zippo", ["zippo"]]]);
  });

  it("drops the seasonal station out of season", () => {
    expect(build({ theme: null }).map((s) => s.id)).toEqual(["original", "best", "special", "gifts"]);
  });

  it("drops stations without goods, and has none for an empty shop", () => {
    expect(build({ products: [o20, o200], theme: null }).map((s) => s.id)).toEqual(["original"]);
    expect(build({ products: [] })).toEqual([]);
  });

  it("splits more than six bottles into pages", () => {
    const many = Array.from({ length: 13 }, (_, i) => make(`b${i}`, "original", "bottle-700ml.glb"));
    expect(build({ products: many, theme: null })[0].pages.map((p) => p.length)).toEqual([6, 6, 1]);
  });

  it("keeps bottles of an unknown or deleted category among the bottles", () => {
    const list = build({ products: [make("x", null, "bottle-700ml.glb"), make("y", null)], theme: null });
    expect(ids(station(list, "special").pages[0])).toEqual(["x"]);
    expect(station(list, "gifts").groups[0]).toMatchObject({ category: null, kind: "other" });
  });
});

describe("pickSeasonProducts", () => {
  it("shows the bottles the admin ticked, in that order", () => {
    expect(ids(pickSeasonProducts(ALL, ["cam", "o20"]))).toEqual(["cam", "o20"]);
  });

  it("leaves out goods that were deleted, sold out or have no 3D bottle", () => {
    const products = [o20, spice, { ...cam, stock: 0 }];
    expect(ids(pickSeasonProducts(products, ["gone", "cam", "spice", "o20"]))).toEqual(["o20"]);
  });

  it("falls back to 1 litre, 700ml and 20ml of the original", () => {
    expect(ids(pickSeasonProducts(ALL, []))).toEqual(["o1000", "o700", "o20"]);
    expect(ids(pickSeasonProducts(ALL, undefined))).toEqual(["o1000", "o700", "o20"]);
    expect(ids(pickSeasonProducts(ALL, ["gone"]))).toEqual(["o1000", "o700", "o20"]);
    expect(ids(pickSeasonProducts([{ ...o1000, stock: 0 }, o20], []))).toEqual(["o20"]);
  });

  it("never shows more than six", () => {
    const many = Array.from({ length: 9 }, (_, i) => make(`b${i}`, "original", "bottle-700ml.glb"));
    expect(pickSeasonProducts(many, ids(many))).toHaveLength(6);
  });
});

describe("placeBottles", () => {
  it("stands the biggest bottle on the tallest plinth", () => {
    const placed = placeBottles([o20, o1000, o200]);
    expect(ids(placed.map((slot) => slot.product))).toEqual(["o1000", "o200", "o20"]);
    expect(placed[0]).toMatchObject({ model: "goc-1000ml" });
  });

  it("has room for one to six bottles without plinths touching", () => {
    for (let n = 1; n <= 6; n++) {
      const placed = placeBottles(Array.from({ length: n }, (_, i) => make(`b${i}`, "original", "bottle-1000ml.glb")));
      expect(placed).toHaveLength(n);
      placed.forEach((a, i) => {
        expect(Math.abs(a.x) + a.r).toBeLessThan(1.1); // inside the arch
        placed.slice(i + 1).forEach((b) => {
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r);
        });
      });
    }
  });
});

describe("placeGifts", () => {
  const place = (n) => placeGifts(Array.from({ length: n }, (_, i) => ({ category: { _id: `c${i}` }, products: [] })));

  it("fills the upper shelf first, inside the cabinet", () => {
    expect(place(1)).toMatchObject([{ id: "gift-c0", x: 0, y: 1.28, scale: 1 }]);
    expect(place(4).map((s) => s.y)).toEqual([1.28, 1.28, 0.5, 0.5]);
    place(12).forEach((s) => expect(Math.abs(s.x) + 0.25 * s.scale).toBeLessThan(1.05));
  });
});
