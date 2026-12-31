// Builds the meshes of a bottle from its real measurements (utils/bottle-forms.js).
// Worked out in millimetres, returned with the bottle exactly 1 tall, base at y = 0, label facing +z.
import { BufferGeometry, Float32BufferAttribute, LatheGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { formOf } from "../../utils/bottle-forms";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// Smooth curve through [x, value] that never overshoots its points; flat beyond both ends.
const curve = (points) => {
  const x = points.map((p) => p[0]), v = points.map((p) => p[1]), last = x.length - 1;
  const h = range(last, (i) => x[i + 1] - x[i]), d = range(last, (i) => (v[i + 1] - v[i]) / h[i]);
  const m = x.map((_, i) => {
    if (i === 0 || i === last || d[i - 1] * d[i] <= 0) return 0;
    const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1];
    return (a + b) / (a / d[i - 1] + b / d[i]);
  });
  return (q) => {
    if (q <= x[0]) return v[0];
    if (q >= x[last]) return v[last];
    let i = 0;
    while (q > x[i + 1]) i++;
    const t = (q - x[i]) / h[i], u = 1 - t;
    return v[i] * u * u * (1 + 2 * t) + m[i] * h[i] * t * u * u + v[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h[i] * t * t * u;
  };
};

// Everything the parts share: half width and half depth at a height, and the relief pressed into the faces.
const shapeOf = (form) => {
  const [height, width, depth] = form.size, { neck, corner, label } = form;
  const a = width / 2, b = depth / 2, k = width / 91.5; // relief is drawn for the 700ml bottle and scaled
  const halfWidth = curve(form.outline);
  // The front leans in with the shoulders, but keeps its depth a little longer.
  const halfDepth = (y) => {
    const w = halfWidth(y);
    return Math.min(w, neck + (b - neck) * clamp((w - neck) / (a - neck), 0, 1) ** 0.7);
  };
  const cornerAt = (p, q) => Math.min(p, q) * (1 - (1 - corner / b) * clamp((q - neck) / (b - neck), 0, 1));
  const [labelW, labelY0, labelY1] = label, shoulder = form.outline[0][0];
  const panel = { x: labelW + 3.2 * k, y: (labelY0 + labelY1) / 2, h: (labelY1 - labelY0) / 2 + 3.2 * k, r: 6 * k };
  // The big faces bow out a little, with a shallow panel pressed in around the label.
  const front = (x, y) => {
    const bow = 0.6 * k * clamp(1 - (x / a) ** 2, 0, 1) * smooth(0, 0.06 * height, y) * (1 - smooth(shoulder, shoulder * 1.1, y));
    const qx = Math.abs(x) - panel.x + panel.r, qy = Math.abs(y - panel.y) - panel.h + panel.r;
    const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - panel.r;
    return bow - 0.8 * k * (1 - smooth(-1.4 * k, 1.4 * k, out));
  };
  // A long scoop runs up each side between the corners, arched at the top where it meets the shoulder.
  const sideHalf = b - corner, scoop = { y0: labelY0 * 0.75, y1: shoulder + (form.outline.at(-1)[0] - shoulder) * 0.3, r: Math.min(sideHalf, 11 * k) };
  const side = (z, y) => {
    const qy = Math.max(scoop.y0 + scoop.r - y, y - scoop.y1 + scoop.r, 0), qz = Math.max(Math.abs(z) - sideHalf + scoop.r, 0);
    return 1.3 * k * (1 - smooth(-4 * k, 0.4 * k, Math.hypot(qy, qz) - scoop.r));
  };
  return { height, a, b, k, halfWidth, halfDepth, cornerAt, front, side, panel, scoop };
};

// Distance from the middle to a rounded rectangle in the direction (c, s).
const reach = (p, q, r, c, s) => {
  const ac = Math.abs(c), as = Math.abs(s);
  if (as * p <= (q - r) * ac) return p / ac;
  if (ac * q <= (p - r) * as) return q / as;
  const x = p - r, y = q - r, dot = ac * x + as * y;
  return dot + Math.sqrt(Math.max(0, dot * dot - x * x - y * y + r * r));
};

// Directions of the upright mesh lines, closer together where the surface bends.
const directionsOf = ({ a, b, cornerAt, panel }, count) => {
  const r = cornerAt(a, b), N = 4000, sum = [0];
  const at = (i) => { const t = (i / N) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), l = reach(a, b, r, c, s); return [c * l, s * l]; };
  let [px, pz] = at(0);
  for (let i = 1; i <= N; i++) {
    const [x, z] = at(i);
    const inCorner = Math.abs(x) > a - r * 1.15 && Math.abs(z) > b - r * 1.6, atPanel = Math.abs(Math.abs(x) - panel.x) < r * 0.25;
    sum.push(sum[i - 1] + Math.hypot(x - px, z - pz) * (inCorner || atPanel ? 3 : 1));
    [px, pz] = [x, z];
  }
  let i = 0;
  return range(count, (j) => {
    while (sum[i + 1] < (j / count) * sum[N]) i++;
    const t = ((i + 1) / N) * 2 * Math.PI;
    return [Math.cos(t), Math.sin(t)];
  });
};

const ring = (shape, dirs, p, q, y, relief) => {
  const r = shape.cornerAt(p, q);
  return dirs.map(([c, s]) => {
    const l = reach(p, q, r, c, s), x = c * l, z = s * l;
    if (!relief) return [x, y, z];
    const sunk = Math.abs(x) > p * 0.8 ? shape.side(z, y) : 0;
    return [x - Math.sign(x) * sunk, y, z + Math.sign(z) * shape.front(x, y) * smooth(0.8, 0.97, Math.abs(z) / q)];
  });
};

// Joins rings from bottom to top into a closed skin; `inward` turns it to face the hollow.
const skin = (rings, inward) => {
  const n = rings[0].length, position = rings.flat(2), index = [];
  const face = (i, j, k) => (inward ? index.push(i, j, k) : index.push(i, k, j));
  rings.slice(1).forEach((_, i) => range(n, (j) => {
    const o = i * n, k = (j + 1) % n;
    face(o + j, o + k, o + n + k);
    face(o + j, o + n + k, o + n + j);
  }));
  [0, rings.length - 1].forEach((i) => {
    const middle = position.length / 3, o = i * n;
    position.push(0, rings[i][0][1], 0);
    range(n, (j) => (i ? face(middle, o + j, o + ((j + 1) % n)) : face(middle, o + ((j + 1) % n), o + j)));
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
};

// Heights for the rings: even steps along the outline, plus extra ones where the relief starts and stops.
const levels = (from, to, count, halfWidth, extra = []) => {
  const N = 1200, step = (to - from) / N, sum = [0];
  for (let i = 1; i <= N; i++) sum.push(sum[i - 1] + Math.hypot(step, (halfWidth(from + i * step) - halfWidth(from + (i - 1) * step)) * 1.4));
  let i = 0;
  const even = range(count, (j) => {
    while (i < N && sum[i] < (j / (count - 1)) * sum[N]) i++;
    return from + i * step;
  });
  const gap = sum[N] / count / 12;
  return [...even, ...extra.filter((y) => y > from && y < to)].sort((p, q) => p - q).filter((y, j, all) => j === 0 || y - all[j - 1] > gap);
};

const roundedFoot = (r) => range(8, (i) => {
  const t = (i / 8) * (Math.PI / 2);
  return [r * (1 - Math.sin(t)), r * (1 - Math.cos(t))];
});

const outside = (form, shape) => {
  const { a, b, k, height, halfWidth, halfDepth, panel, scoop } = shape, { foot, cap } = form;
  const dirs = directionsOf(shape, 152), top = height - cap.h * 0.35;
  const edges = [
    ...[panel.y - panel.h, panel.y + panel.h].flatMap((y) => [-1.6, -0.8, 0, 0.8, 1.6].map((d) => y + d * k)),
    ...range(9, (i) => scoop.y0 + (i / 8) * scoop.r), ...range(9, (i) => scoop.y1 - (i / 8) * scoop.r),
  ];
  return skin([
    // A shallow push-up under the base.
    ...[[0.3, 2.6], [0.62, 2.2], [0.78, 0.9], [0.86, 0.1]].map(([s, y]) => ring(shape, dirs, (a - foot) * s, (b - foot) * s, y * k)),
    ...roundedFoot(foot).map(([inset, y]) => ring(shape, dirs, a - inset, b - inset, y)),
    ...levels(foot, top, 66, halfWidth, edges).map((y) => ring(shape, dirs, halfWidth(y), halfDepth(y), y, true)),
  ]);
};

// The hollow of the bottle up to a height. The wall is as thick on the sloping shoulders as on the sides.
const hollow = (form, shape, top, gap = 0) => {
  const wall = form.wall - gap, base = form.base - gap, r = Math.max(form.foot * 0.8, 1.5);
  const p = (y) => shape.halfWidth(y + wall) - wall, q = (y) => shape.halfDepth(y + wall) - wall;
  const dirs = directionsOf(shape, 88), a = shape.a - wall, b = shape.b - wall;
  return [
    ...[0.35, 0.75].map((s) => ring(shape, dirs, (a - r) * s, (b - r) * s, base)),
    ...roundedFoot(r).map(([inset, y]) => ring(shape, dirs, a - inset, b - inset, base + y)),
    ...levels(base + r, top, 42, p).map((y) => ring(shape, dirs, p(y), q(y), y)),
  ];
};

// A sheet over a grid; `place` maps u, v (0 to 1) to a point.
const sheet = (nx, ny, place) => {
  const position = [], uv = [], index = [];
  range(ny + 1, (i) => range(nx + 1, (j) => {
    position.push(...place(j / nx, i / ny));
    uv.push(j / nx, 1 - i / ny);
  }));
  range(ny, (i) => range(nx, (j) => {
    const o = i * (nx + 1) + j;
    index.push(o, o + 1, o + nx + 2, o, o + nx + 2, o + nx + 1);
  }));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
};

// Caps, as [radius, height]: radius as a share of the cap's, height above its lower edge as a share of its own.
// A point given twice makes a sharp edge.
const EDGE = [[0.93, 0], [0.985, 0], [1, 0.02]];
const RIBS = range(11, (i) => [[0.99, 0.605], [0.975, 0.614], [0.99, 0.623]].map(([x, y]) => [x, y + i * 0.032])).flat();
const CAPS = {
  // Miniatures and 100ml: a shell with two thread ridges under a gold lid with a printed band.
  short: {
    shell: [
      ...EDGE, [1, 0.15], [0.97, 0.185], [0.97, 0.2], [1.015, 0.225], [1.02, 0.26], [0.985, 0.3], [0.97, 0.36], [0.968, 0.52],
      [0.945, 0.57], [0.94, 0.59], [0.975, 0.635], [0.975, 0.66], [0.94, 0.705], [0.94, 0.72], [0.965, 0.76], [0.965, 0.79],
    ],
    lid: 0.79, teeth: 56, print: true,
  },
  // 200ml to 1 litre: script and coloured stripe on the shell, gold lid.
  tall: {
    shell: [...EDGE, [1, 0.13], [0.975, 0.142], [0.975, 0.15], [0.995, 0.16], [0.995, 0.178], [0.975, 0.192], [0.975, 0.205], [0.985, 0.212], [0.985, 0.225]],
    stripe: [0.985, 0.225, 0.335],
    upper: [
      [0.985, 0.335], [0.985, 0.77], [0.96, 0.785], [0.96, 0.795], [0.982, 0.808], [0.982, 0.828], [0.96, 0.842], [0.96, 0.852], [0.98, 0.865], [0.98, 0.89],
    ],
    lid: 0.89, teeth: 72, script: [0.545, 0.98],
  },
  // Manifest litre: one long black shell, ribbed at the top, with a thin stripe near the bottom.
  long: {
    shell: [...EDGE, [1, 0.055]],
    stripe: [1, 0.055, 0.068],
    upper: [
      [1, 0.068], [1, 0.115], [0.985, 0.122], [1, 0.13], [1, 0.265], [1.015, 0.275], [1.015, 0.29], [0.99, 0.3], [0.99, 0.31],
      [1.01, 0.32], [1.01, 0.335], [0.99, 0.345], [0.99, 0.6], ...RIBS, [0.99, 0.975], [0.98, 0.99], [0.95, 1], [0.95, 1], [0, 1],
    ],
    script: [0.48, 0.95],
  },
};

const buildCap = ({ kind, r, h }, height) => {
  const { shell, upper, stripe, lid, teeth, print, script } = CAPS[kind], y0 = height - h;
  const spin = (points, segments = 80) => new LatheGeometry(points.map(([x, y]) => new Vector2(x * r, y0 + y * h)), segments);
  const parts = { cap: upper ? mergeGeometries([spin(shell), spin(upper)]) : spin(shell) }, stripes = [];
  if (stripe) stripes.push(spin([[stripe[0], stripe[1]], [stripe[0], stripe[2]]]));
  if (lid) {
    const rim = 1 - lid; // shares of the lid's own height from here on
    const gold = spin([[0.95, 0], [0.975, 0], [0.975, 0], [1, 0.12], [1, 0.72], [0.985, 0.88], [0.94, 0.99], [0.9, 1], [0.9, 1], [0, 1]].map(([x, y]) => [x, lid + y * rim]), teeth * 4);
    // Fine flutes round the edge: only the light on them changes, not the outline.
    const { position, normal } = gold.attributes;
    range(position.count, (i) => {
      const y = ((position.getY(i) - y0) / h - lid) / rim;
      if (y < 0.05 || y > 0.9) return;
      const t = Math.atan2(position.getZ(i), position.getX(i)), wave = Math.sin(t * teeth + 0.8), lean = 0.65 * Math.sign(wave) * Math.abs(wave) ** 0.6;
      const nx = normal.getX(i) - Math.sin(t) * lean, ny = normal.getY(i), nz = normal.getZ(i) + Math.cos(t) * lean, l = Math.hypot(nx, ny, nz);
      normal.setXYZ(i, nx / l, ny / l, nz / l);
    });
    parts["cap-gold"] = gold;
  }
  if (print) stripes.push(sheet(1, 1, (u, v) => [(u - 0.5) * 1.62 * r, height + 0.04, (0.5 - v) * 0.56 * r]));
  parts["cap-stripe"] = mergeGeometries(stripes);
  if (script) {
    // Lettering of 1400 x 440 wrapped round the front.
    const [middle, turn] = script, tall = (2 * turn * r * 440) / 1400, out = r + 0.06;
    parts.script = sheet(40, 1, (u, v) => {
      const t = (u * 2 - 1) * turn;
      return [out * Math.sin(t), y0 + middle * h + (v - 0.5) * tall, out * Math.cos(t)];
    });
  }
  return parts;
};

const build = (form) => {
  const shape = shapeOf(form), { height, k } = shape, [labelW, y0, y1] = form.label;
  const parts = {
    glass: mergeGeometries([outside(form, shape), skin(hollow(form, shape, height - form.cap.h * 0.4), true)]),
    liquid: skin(hollow(form, shape, form.fill, 0.12)),
    label: sheet(24, 32, (u, v) => {
      const x = (u * 2 - 1) * labelW, y = y0 + v * (y1 - y0);
      return [x, y, shape.halfDepth(y) + shape.front(x, y) + 0.18 * k];
    }),
    ...buildCap(form.cap, height),
  };
  Object.values(parts).forEach((geometry) => geometry.scale(1 / height, 1 / height, 1 / height));
  return parts;
};

// Bottles of one form share their meshes. Keys are the materials in bottle.jsx.
const built = new Map();
export const bottleParts = (model) => {
  const form = formOf(model);
  if (!built.has(form)) built.set(form, build(form));
  return built.get(form);
};
