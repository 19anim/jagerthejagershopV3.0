import { describe, expect, it } from "vitest";
import { Box3 } from "three";
import { flask, giftBox, hat, lighter, pack, stopper, tin, tumbler } from "./gift-geometry";

const sizeOf = (geometries) => {
  const all = new Box3();
  geometries.forEach((geometry) => { geometry.computeBoundingBox(); all.union(geometry.boundingBox); });
  return all;
};
const OBJECTS = { flask, giftBox, hat, lighter, pack, stopper, tin, tumbler };

describe("gift shapes", () => {
  it.each(Object.entries(OBJECTS))("%s has sound meshes and is built once", (_, build) => {
    const parts = build();
    expect(build()).toBe(parts);
    Object.values(parts).forEach(({ attributes }) => {
      expect([...attributes.position.array, ...attributes.normal.array].every(Number.isFinite)).toBe(true);
    });
  });

  // Width, height and depth in millimetres of the real things.
  it.each([
    ["shot glass", () => [tumbler().glass, tumbler().lip], [43, 68, 43]],
    ["hip flask body", () => [flask().body], [85, 88, 30]],
    ["tin", () => [tin().body], [98, 240, 74]],
    ["gift pack", () => [pack().carton], [262, 325, 92]],
  ])("%s keeps its real size and stands on the shelf", (_, pick, [width, height, depth]) => {
    const { min, max } = sizeOf(pick());
    expect(Math.abs(max.x - min.x - width)).toBeLessThan(2.5);
    expect(Math.abs(max.y - height)).toBeLessThan(1.5);
    expect(Math.abs(max.z - min.z - depth)).toBeLessThan(3.5);
    expect(Math.abs(min.y)).toBeLessThan(0.01);
  });

  it("faces outwards, so nothing looks inside out", () => {
    for (const geometry of [flask().body, tin().body, tumbler().drink, lighter().wheel]) {
      const { position } = geometry.attributes, at = geometry.index ? [...geometry.index.array] : [...Array(position.count).keys()];
      geometry.computeBoundingBox();
      let volume = 0;
      for (let i = 0; i < at.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => [position.getX(at[i + k]), position.getY(at[i + k]), position.getZ(at[i + k])]);
        volume += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
      }
      expect(volume).toBeGreaterThan(0);
    }
  });
});
