import { describe, expect, it } from "vitest";
import { getLabelTextureUrl } from "./shop3d.utils";

const products = [
  { _id: "p1", name: "Jagermeister Original 700ml", shop3dModel: "jager-original-700.glb", image: "https://res.cloudinary.com/x/upload/v1/a.jpg", priceInInteger: 500, stock: 3, slug: "jager-700" },
  { _id: "p2", name: "Jagermeister Original 20ml", shop3dModel: "jager-original-20.glb", image: "", priceInInteger: 100, stock: 5, slug: "jager-20" },
];

describe("getLabelTextureUrl", () => {
  it("returns an optimized cloudinary url when image present", () => {
    expect(getLabelTextureUrl(products[0])).toContain("/upload/");
    expect(getLabelTextureUrl(products[0])).toContain("res.cloudinary.com");
  });

  it("returns the fallback logo when image missing", () => {
    expect(getLabelTextureUrl(products[1])).toBeTruthy();
  });
});
