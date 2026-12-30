import { describe, expect, it } from "vitest";
import { BOTTLE_FILES, BOTTLE_HEIGHTS, bottleModel } from "./bottle-art";

const model = (shop3dModel, name = "Jagermeister") => bottleModel({ shop3dModel, name });

describe("bottleModel", () => {
  it("reads the file names already stored on the live products", () => {
    expect(model("bottle-20ml.glb")).toBe("goc-20ml");
    expect(model("bottle-1000ml.glb")).toBe("goc-1000ml");
    expect(model("orange-1000ml.glb")).toBe("cam-1000ml");
    expect(model("coldbrew-20ml.glb")).toBe("coldbrew-20ml");
    expect(model("manifest-40ml.glb")).toBe("manifest-40ml");
  });

  it("ignores case, spaces and a missing extension", () => {
    expect(model("  Winter-700ML ")).toBe("winter-700ml");
  });

  it("gives the German edition its own label, because it shares the original's model", () => {
    expect(model("bottle-700ml.glb", "Jagermeister Original nội địa Đức 700ml")).toBe("duc-700ml");
    expect(model("bottle-100ml.glb", "Jagermeister Original nội địa Đức 100ml")).toBe("duc-100ml");
    // No German label in this size: better the original's than an invisible product.
    expect(model("bottle-1000ml.glb", "Jagermeister nội địa Đức 1000ml")).toBe("goc-1000ml");
  });

  it("is null for goods without a 3D bottle", () => {
    expect(model("")).toBeNull();
    expect(model(undefined)).toBeNull();
    expect(model("spice-700ml.glb")).toBeNull();
    expect(model("bottle-5000ml.glb")).toBeNull();
    expect(bottleModel(undefined)).toBeNull();
  });

  it("offers the admin only names that work", () => {
    expect(BOTTLE_FILES).toContain("winter-700ml.glb");
    BOTTLE_FILES.forEach((file) => {
      expect(BOTTLE_HEIGHTS[model(file).split("-")[1]]).toBeGreaterThan(0);
    });
  });
});
