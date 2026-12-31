import { describe, expect, it } from "vitest";
import { categoryIcon, categoryKind, categoryTitle, groupByCategory, isDrinkCategory } from "./category.utils";

const make = (name, slug = name) => ({ _id: slug, name, slug });

describe("categoryKind", () => {
  it("knows the live slugs and their Vietnamese names", () => {
    expect(categoryKind(make("Jagermeister Glass", "Jagermeister-Glass"))).toBe("glass");
    expect(categoryKind(make("Ly", "ly"))).toBe("glass");
    expect(categoryKind(make("Đầu rót", "djau-rot"))).toBe("pourer");
    expect(categoryKind(make("Bộ quà", "bo-qua"))).toBe("pack");
    expect(categoryKind(make("Jagermeister Limited", "Jagermeister-Limited"))).toBe("limited");
    expect(categoryKind(make("Lưu niệm", "luu-niem"))).toBe("souvenir");
    expect(categoryKind(make("Bình bỏ túi", "binh-bo-tui"))).toBe("flask");
    expect(categoryKind(make("Jagermeister Hipflask", "Jagermeister-Hipflask"))).toBe("flask");
  });

  it("falls back to a generic kind and icon", () => {
    expect(categoryKind(make("Tranh treo tường", "tranh"))).toBe("other");
    expect(categoryIcon(make("Tranh treo tường", "tranh"))).toBe("pricetag-outline");
    expect(categoryKind(undefined)).toBe("other");
  });

  it("tells drinks from things that only have a size", () => {
    expect(isDrinkCategory(make("Jagermeister Special", "Jagermeister-Special"))).toBe(true);
    expect(isDrinkCategory(make("Ly", "ly"))).toBe(false);
    expect(isDrinkCategory(make("Hipflask"))).toBe(false);
  });
});

describe("categoryTitle", () => {
  it("drops the maker's name", () => {
    expect(categoryTitle(make("Jagermeister Special"))).toBe("Special");
    expect(categoryTitle(make("Vị gốc"))).toBe("Vị gốc");
    expect(categoryTitle(make("Jagermeister"))).toBe("Jagermeister");
  });
});

describe("groupByCategory", () => {
  it("keeps the category order, skips empty ones and never loses a product", () => {
    const glass = make("Ly", "ly");
    const original = make("Vị gốc", "vi-goc");
    const empty = make("Zippo", "zippo");
    const products = [
      { _id: "1", category: original },
      { _id: "2", category: glass },
      { _id: "3" },
      { _id: "4", category: make("Deleted") },
    ];
    const groups = groupByCategory(products, [glass, empty, original]);
    expect(groups.map((g) => [g.category?.slug, g.products.map((p) => p._id)])).toEqual([
      ["ly", ["2"]],
      ["vi-goc", ["1"]],
      [undefined, ["3", "4"]],
    ]);
  });
});
