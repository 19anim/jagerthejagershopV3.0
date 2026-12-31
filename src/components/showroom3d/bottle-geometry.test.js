import { describe, expect, it } from "vitest";
import { BOTTLE_FILES, bottleModel } from "../../utils/bottle-art";
import { formOf } from "../../utils/bottle-forms";
import { bottleParts } from "./bottle-geometry";

// One model per form: several styles share a bottle.
const models = BOTTLE_FILES.map((shop3dModel) => bottleModel({ shop3dModel, name: "" }));
const FORMS = [...new Map(models.map((model) => [formOf(model), model])).values()];

const box = (geometry) => {
  geometry.computeBoundingBox();
  return geometry.boundingBox;
};
// Volume inside a closed mesh, in the cube of its unit.
const volume = ({ attributes: { position: p }, index }) => {
  let sum = 0;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const v = index.getX(i + k);
      return [p.getX(v), p.getY(v), p.getZ(v)];
    });
    sum += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return sum;
};

describe.each(FORMS)("bottle %s", (model) => {
  const form = formOf(model), [height, width, depth] = form.size, parts = bottleParts(model);
  const mm = (v) => v * height;

  it("is as tall, wide and deep as the real one", () => {
    const glass = box(parts.glass);
    expect(mm(glass.min.y)).toBeCloseTo(0, 1);
    expect(mm(box(parts["cap-gold"] || parts.cap).max.y)).toBeCloseTo(height, 1);
    expect(Math.abs(mm(glass.max.x - glass.min.x) - width)).toBeLessThan(0.6);
    expect(Math.abs(mm(glass.max.z - glass.min.z) - depth)).toBeLessThan(2);
  });

  it("holds what the label says", () => {
    const share = (volume(parts.liquid) * height ** 3) / 1000 / parseInt(model.split("-")[1], 10);
    expect(share).toBeGreaterThan(0.93);
    expect(share).toBeLessThan(1.07);
  });

  it("keeps the label on the flat of the front and the liquid inside the glass", () => {
    expect(form.label[0]).toBeLessThan(width / 2 - form.corner);
    expect(form.label[2]).toBeLessThanOrEqual(form.outline[2][0]);
    const liquid = box(parts.liquid), glass = box(parts.glass);
    expect(liquid.max.x).toBeLessThan(glass.max.x);
    expect(liquid.max.z).toBeLessThan(glass.max.z);
    expect(liquid.min.y).toBeGreaterThan(0);
  });
});
