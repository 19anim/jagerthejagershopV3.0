// Meshes of the goods in the gift cabinet, worked out in real millimetres: base at y = 0, front facing +z.
// Each function builds its parts once, the first time the object is shown.
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Path, Shape, Vector2, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const once = (build) => { let made; return () => (made ||= build()); };
const spin = (points, segments = 64) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments);
const box = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// A grid of rows x columns; `place(u, v)` gives the point, v = 0 at the bottom. `joined`: the last column meets the first.
const grid = (us, vs, place, joined) => {
  const n = us.length, position = [], uv = [], index = [];
  vs.forEach((v) => us.forEach((u) => { position.push(...place(u, v)); uv.push(u, v); }));
  range(vs.length - 1, (i) => range(n - 1, (j) => {
    const o = i * n + j;
    index.push(o, o + 1, o + n + 1, o, o + n + 1, o + n);
  }));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  if (joined) {
    const { normal } = geometry.attributes, a = new Vector3(), b = new Vector3();
    vs.forEach((_, i) => {
      a.fromBufferAttribute(normal, i * n).add(b.fromBufferAttribute(normal, i * n + n - 1)).normalize();
      for (const k of [i * n, i * n + n - 1]) normal.setXYZ(k, a.x, a.y, a.z);
    });
  }
  return geometry;
};

// A rounded rectangle walked from the middle of its back, past the left side, front and right side.
// Returns [u, (inset) => [x, z]] for each point, u being the share of the way round.
const roundedRect = (w, d, r, straight = 1) => {
  const a = w / 2 - r, b = d / 2 - r, out = [];
  const line = (x0, z0, x1, z1, nx, nz) => range(straight, (i) => out.push([x0 + ((x1 - x0) * i) / straight, z0 + ((z1 - z0) * i) / straight, nx, nz]));
  // The walk turns left at every corner, so its angles run backwards.
  const bend = (x, z, from) => range(8, (i) => { const t = from - (i / 8) * (Math.PI / 2); out.push([x, z, Math.cos(t), Math.sin(t)]); });
  line(0, -b, -a, -b, 0, -1);
  bend(-a, -b, Math.PI * 1.5);
  line(-a, -b, -a, b, -1, 0);
  bend(-a, b, Math.PI);
  line(-a, b, 0, b, 0, 1);
  line(0, b, a, b, 0, 1);
  bend(a, b, Math.PI / 2);
  line(a, b, a, -b, 1, 0);
  bend(a, -b, 0);
  line(a, -b, 0, -b, 0, -1);
  out.push(out[0]);
  const at = ([x, z, nx, nz], inset) => [x + nx * (r - inset), z + nz * (r - inset)];
  const sum = [0];
  out.slice(1).forEach((p, i) => { const [x, z] = at(p, 0), [px, pz] = at(out[i], 0); sum.push(sum[i] + Math.hypot(x - px, z - pz)); });
  return out.map((p, i) => [sum[i] / sum.at(-1), (inset) => at(p, inset)]);
};

// Stacks an outline through rows of [inset, y]. `bend` is the radius the whole body is curved around.
const loft = (outline, rows, { bend, ends = true } = {}) => {
  const [y0, y1] = [rows[0][1], rows.at(-1)[1]], point = new Map(outline);
  const curved = (x, z) => (bend ? [(bend + z) * Math.sin(x / bend), (bend + z) * Math.cos(x / bend) - bend] : [x, z]);
  const at = new Map(rows.map(([inset, y], i) => [i, [inset, y]]));
  const side = grid(outline.map(([u]) => u), range(rows.length, (i) => i), (u, i) => {
    const [inset, y] = at.get(i), [x, z] = curved(...point.get(u)(inset));
    return [x, y, z];
  }, true);
  const { uv, position } = side.attributes;
  range(uv.count, (i) => uv.setY(i, (position.getY(i) - y0) / (y1 - y0 || 1)));
  if (!ends) return side;
  const lid = (row, up) => {
    const [inset, y] = row, flat = outline.slice(0, -1).map(([, p]) => curved(...p(inset))), n = flat.length, index = [];
    range(n, (i) => { const j = (i + 1) % n; index.push(n, ...(up ? [i, j] : [j, i])); });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute([...flat.flatMap(([x, z]) => [x, y, z]), curved(0, 0)[0], y, curved(0, 0)[1]], 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(range(n + 1, () => [0, up ? 1 : -1, 0]).flat(), 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(range(n + 1, () => [0.5, up ? 0.998 : 0.002]).flat(), 2));
    geometry.setIndex(index);
    return geometry;
  };
  return mergeGeometries([side, lid(rows[0], false), lid(rows.at(-1), true)]);
};
// Rows of an upright body whose edges are rounded by r0 below and r1 above.
const body = (y0, y1, r0, r1, middle = []) => {
  const arc = (r, f) => range(6, (i) => f(r, (i / 5) * (Math.PI / 2)));
  return [
    ...arc(r0, (r, t) => [r * (1 - Math.sin(t)), y0 + r * (1 - Math.cos(t))]),
    ...middle.map((y) => [0, y]),
    ...arc(r1, (r, t) => [r * (1 - Math.cos(t)), y1 - r * (1 - Math.sin(t))]),
  ];
};

// Shot glass, 68 x 43 mm and thick at the bottom, with a raised panel for the name on its front.
const TUMBLER = { r: 21.5, foot: 20.4, h: 68, wall: 2.7, base: 9.5 };
const PANEL = { half: 6.2, y0: 13, y1: 56, r: 3 };
export const tumbler = once(() => {
  const { r, foot, h, wall, base } = TUMBLER, rim = h - 1.4;
  const radius = (y) => foot + (r - foot) * (y / h);
  // Height of the panel's ridge above the glass at x millimetres round the front.
  const relief = (x, y) => {
    const { half, y0, y1, r: c } = PANEL, qx = Math.abs(x) - half + c, qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + c;
    const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - c;
    return 0.75 * Math.exp(-((d / 0.55) ** 2)) + 0.12 * smooth(0.4, -0.4, d);
  };
  const near = range(65, (i) => ((i / 64) * 2 - 1) * 9), far = range(56, (i) => 9 + ((i + 1) / 57) * (2 * Math.PI * r - 18));
  const around = [...near, ...far, near[0] + 2 * Math.PI * r];
  const ys = [
    ...range(6, (i) => 2.2 * (1 - Math.cos((i / 5) * (Math.PI / 2)))),
    ...range(9, (i) => PANEL.y0 - 2 + i * 0.55), ...range(12, (i) => PANEL.y0 + 4 + i * 3), ...range(9, (i) => PANEL.y1 - 2.4 + i * 0.55), 63, rim,
  ].sort((p, q) => p - q);
  const outer = grid(around, ys, (x, y) => {
    const a = x / r, out = radius(y) - (y < 2.2 ? 2.2 - Math.sqrt(Math.max(0, 2.2 ** 2 - (2.2 - y) ** 2)) : 0) + relief(x, y);
    return [Math.sin(a) * out, y, Math.cos(a) * out];
  }, true);
  const inner = spin([
    [r - wall * 0.75, rim], [r - wall, rim - 1.5], [foot - wall, base + 5], [foot - wall - 1.2, base + 1.6], [foot - wall - 4, base], [0, base],
  ], 64);
  const bottom = spin([[0, 1.6], [foot - 7, 1.2], [foot - 4, 0.1], [foot - 2.2, 0]], 64);
  const lip = spin(range(9, (i) => { const t = (i / 8) * Math.PI; return [r - wall * 0.375 + Math.cos(t) * wall * 0.38, rim + Math.sin(t) * 1.4]; }), 64);
  const fill = foot - wall - 0.15, level = 40;
  // Prints lie just above the glass: `at` is the angle of the middle, in millimetres round it.
  const print = (at, w, y0, y1, u0, u1) => {
    const sheet = grid(range(13, (i) => i / 12), [0, 1], (u, v) => {
      const a = (at + (u - 0.5) * w) / r, y = y0 + v * (y1 - y0), out = radius(y) + 0.32;
      return [Math.sin(a) * out, y, Math.cos(a) * out];
    });
    const { uv } = sheet.attributes;
    range(uv.count, (i) => uv.setX(i, u0 + uv.getX(i) * (u1 - u0)));
    return sheet;
  };
  return {
    glass: mergeGeometries([outer, inner, bottom]),
    lip,
    drink: spin([[0, base + 0.1], [fill - 4, base + 0.1], [fill - 1.2, base + 1.7], [fill, base + 5], [fill + 0.35, level], [fill - 0.4, level - 0.3], [0, level - 0.3]], 48),
    name: print(0, 13.2, 14.6, 54.4, 0, 0.5),
    word: print(-19, 14, 14, 52, 0.5, 1),
  };
});

// Hip flask, 85 mm wide and curved to sit against the hip.
export const flask = once(() => {
  const H = 88, bend = 88, flat = (g, x, y) => g.translate(x, y, 0);
  // Diamond knurling: only the light on it changes, not the outline.
  const knurled = spin([[0, 4.4], [9, 4.4], [10, 4.9], [10.2, 5.6], [10.2, 6], [10.2, 7], [10.2, 8], [10.2, 9], [10.2, 10], [10.2, 10.6], [9.9, 11.4], [9, 11.9], [9, 11.9], [0, 12.2]], 240);
  const { position, normal } = knurled.attributes;
  range(position.count, (i) => {
    const y = position.getY(i), t = Math.atan2(position.getX(i), position.getZ(i));
    if (y < 5.5 || y > 10.7) return;
    const lean = 0.34 * Math.sign(Math.sin(t * 40 + y * 2.2)), rise = 0.34 * Math.sign(Math.sin(t * 40 - y * 2.2));
    const n = new Vector3(normal.getX(i) + Math.cos(t) * (lean + rise), normal.getY(i) + lean - rise, normal.getZ(i) - Math.sin(t) * (lean + rise)).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  });
  const collar = spin([[8.4, 0], [10.3, 0], [10.7, 0.4], [10.7, 4.4], [10.3, 4.8], [8.4, 4.8]], 64);
  const arm = new ExtrudeGeometry(new Shape([[-31, -1.6], [-9, 1.2], [-9, 3.8], [-31, 0.6]].map((p) => new Vector2(...p))), { depth: 6.4, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2 }).translate(0, 0, -3.2);
  const pin = (r, w, z = 0) => new CylinderGeometry(r, r, w, 24).rotateX(Math.PI / 2).translate(-31.5, H + 4.6, z);
  const plain = (g) => (g.index ? g.toNonIndexed() : g);
  return {
    body: loft(roundedRect(85.4, 21, 9.4, 14), body(0, H, 2.6, 1.8, [H * 0.3, H * 0.6]), { bend }),
    trim: mergeGeometries([
      flat(spin([[9, 0], [7.6, 0.5], [7, 1], [7, 3.4]], 48), 1, H - 0.1), flat(collar, 1, H + 4), flat(arm, 1, H + 4.6),
      pin(2.1, 3, 3.1), pin(2.1, 3, -3.1), box(3.4, 4.6, 8, -31.5, H + 2, 0),
    ].map(plain)),
    cap: mergeGeometries([flat(spin([[0, 0], [8.2, 0], [8.8, 0.4], [8.8, 1.2]], 64), 1, H + 2.9), flat(knurled, 1, H + 4.6)]),
    pin: pin(1, 10.4),
  };
});

// Tall tin for one 700ml bottle.
export const tin = once(() => {
  const turn = roundedRect(98, 74, 3.5), H = 240;
  return {
    body: loft(turn, body(0, H, 1.4, 1.6)),
    // Pressed lines: the rolled foot and the rim of the lid.
    rim: mergeGeometries([
      loft(roundedRect(99, 75, 4), [[1.6, 0], [0, 0.5], [0, 2.2], [0.6, 2.8]], { ends: false }),
      loft(roundedRect(94, 70, 3), [[0, H - 0.4], [0.3, H + 0.5], [1.2, H + 0.5], [1.5, H - 0.4]], { ends: false }),
    ]),
  };
});

// Windproof lighter, 38.1 x 57.1 x 12.7 mm shut; shown with the lid open on its hinge at the left.
export const lighter = once(() => {
  const W = 38.1, D = 12.7, SPLIT = 35.6, LID = 21.5, OPEN = 1.64, turn = roundedRect(W, D, 2.4);
  const shell = (rows) => loft(turn, rows);
  const lid = mergeGeometries([
    // Open at the bottom, with an inner wall so that it does not look like a solid block.
    loft(turn, [[0, 0], [0, LID - 3.4], ...body(0, LID, 1, 3.4).slice(6)], { ends: false }),
    loft(turn, [[1.6, LID - 3], [0.5, LID - 3.4], [0.5, 0], [0, 0]], { ends: false }),
  ]);
  lid.translate(W / 2 + 0.6, 0, 0).rotateZ(OPEN).translate(-W / 2 - 0.6, SPLIT + 0.4, 0);
  const roof = loft(turn, [[0.5, 0], [0.5, 0.01]]).translate(W / 2 + 0.6, LID - 3.2, 0).rotateZ(OPEN).translate(-W / 2 - 0.6, SPLIT + 0.4, 0);
  const hinge = range(5, (i) => new CylinderGeometry(1.05, 1.05, 1.7, 16).rotateX(Math.PI / 2).translate(-W / 2 - 0.55, SPLIT + 0.2, (i - 2) * 1.9));
  const T = SPLIT + 1.6, wall = roundedRect(17.6, 9.2, 4.2, 4);
  const holes = [[-5.4, 9.6], [0, 9.6], [5.4, 9.6], [-2.7, 5.6], [2.7, 5.6]];
  const hole = (z, flip) => holes.map(([x, y]) => new CircleGeometry(1.45, 20).rotateY(flip ? Math.PI : 0).translate(x - 2.6, T + y, z));
  const plate = (points, depth, z) => new ExtrudeGeometry(new Shape(points.map((p) => new Vector2(...p))), { depth, bevelEnabled: false }).translate(0, 0, z - depth / 2);
  // The wheel turns between two cheeks, on a rivet.
  const axle = [10.2, T + 7.8], round = (n, r) => range(n, (i) => { const a = (i / n) * 2 * Math.PI, k = r(i); return [axle[0] + Math.cos(a) * k, axle[1] + Math.sin(a) * k]; });
  const cheek = [[5.4, T], [14.2, T], ...range(13, (i) => { const a = -0.2 + (i / 12) * 3.1; return [axle[0] + Math.cos(a) * 2.9, axle[1] + Math.sin(a) * 2.9]; }), [5.4, T + 8]];
  const rivet = (z) => new CylinderGeometry(1.1, 1.1, 0.5, 20).rotateX(Math.PI / 2).translate(...axle, z).toNonIndexed();
  return {
    case: mergeGeometries([shell([...body(0, SPLIT, 1.6, 0.25, [SPLIT / 2])]), lid, ...hinge]),
    insert: mergeGeometries([
      loft(roundedRect(W - 1.5, D - 1.5, 1.9), body(SPLIT - 2, T, 0.1, 0.5)),
      loft(wall, [[0, T - 0.4], [0, T + 14], [0.15, T + 14.3], [0.5, T + 14.3], [0.6, T + 14], [0.6, T - 0.4]], { ends: false }).translate(-2.6, 0, 0),
      // The spring lever on the hinge side.
      box(6, 1.4, 5, -14.4, T + 1.4, 0), new CylinderGeometry(1.5, 1.5, 5, 20).rotateX(Math.PI / 2).translate(-15.6, T + 1.8, 0),
      ...[-3.3, 3.3].map((z) => plate(cheek, 0.8, z)), rivet(3.8), rivet(-3.8),
    ].map((g) => (g.index ? g.toNonIndexed() : g))),
    wheel: plate(round(80, (i) => (i % 2 ? 4.7 : 4.25)), 4.8, 0),
    wick: new CylinderGeometry(1.5, 1.5, 10, 12).translate(-3.4, T + 6, 0),
    dark: mergeGeometries([...hole(4.68), ...hole(-4.68, true), roof]),
    mark: grid([0, 1], [0, 1], (u, v) => [(u - 0.5) * 25, SPLIT / 2 + (v - 0.5) * 25, D / 2 + 0.06]),
  };
});

// Bucket hat, 175 mm across the crown and 300 mm across the brim.
export const hat = once(() => {
  // [radius, height, row of the print] from the edge of the brim up to the edge of the crown.
  const line = [[150, 0, 0], [149, 2, 0.02], [131, 17, 0.14], [113, 31, 0.26], [98, 42, 0.36], [92, 47, 0.385], [90, 53, 0.41], [88, 75, 0.55], [84, 103, 0.72], [80, 124, 0.85], [76, 133, 0.92], [70, 138, 0.97]];
  const sag = (t, r) => { const k = smooth(94, 150, r); return k * (9 * Math.cos(2 * t) + 3.4 * Math.sin(3 * t + 0.6) + 1.6 * Math.sin(7 * t)); };
  const place = (gap) => (u, i) => {
    const [r, y] = line[i], t = (u - 0.5) * 2 * Math.PI, out = r - gap + 0.7 * Math.sin(5 * t + 1) * (i > 5 ? 1 : 0);
    return [Math.sin(t) * out, y + 12 + sag(t, r) - gap * 0.4, Math.cos(t) * out * 1.04];
  };
  const around = range(97, (i) => i / 96), rows = range(line.length, (i) => i);
  const outside = grid(around, rows, place(0), true), inside = grid(around, rows, place(1.6), true);
  range(outside.attributes.uv.count, (i) => outside.attributes.uv.setY(i, line[Math.floor(i / 97)][2]));
  // The round top is cut from another part of the same cloth.
  const crown = spin([[70, 150], [69, 150.4], [68, 150], [50, 151.5], [0, 152]], 96).scale(1, 1, 1.04);
  const { uv, position } = crown.attributes;
  range(uv.count, (i) => uv.setXY(i, 0.335 + position.getX(i) / 1244, 0.79 - position.getZ(i) / 350));
  return { cloth: mergeGeometries([outside, crown]), lining: inside };
});

// Gift pack: a printed board with two windows in front of a 1 litre bottle and three metal shots.
export const PACK = { w: 262, h: 325, d: 92 };
export const pack = once(() => {
  const { w, h, d } = PACK, px = w / 1000, py = h / 1240, t = 1.6;
  const at = (x, y) => [x * px - w / 2, h - y * py]; // from pixels of the print
  const board = new Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map((p) => new Vector2(...p)));
  for (const [x0, x1] of [[44, 492], [762, 956]]) {
    const [l, top] = at(x0, 300), [r, low] = at(x1, 1010), c = 5, hole = new Path();
    hole.moveTo(l + c, low).lineTo(r - c, low).quadraticCurveTo(r, low, r, low + c).lineTo(r, top - c).quadraticCurveTo(r, top, r - c, top)
      .lineTo(l + c, top).quadraticCurveTo(l, top, l, top - c).lineTo(l, low + c).quadraticCurveTo(l, low, l + c, low);
    board.holes.push(hole);
  }
  const front = new ExtrudeGeometry(board, { depth: t, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, d / 2 - t);
  const walls = [box(t, h, d - t, -w / 2 + t / 2, h / 2, -t / 2), box(t, h, d - t, w / 2 - t / 2, h / 2, -t / 2), box(w, h, t, 0, h / 2, -d / 2 + t / 2), box(w, t, d - t, 0, h - t / 2, -t / 2), box(w, t, d - t, 0, t / 2, -t / 2)].map((g) => g.toNonIndexed());
  const carton = mergeGeometries([front, ...walls]);
  // The print covers the front; the other faces repeat the plain strip at its right edge.
  const { uv, position, normal } = carton.attributes;
  range(uv.count, (i) => {
    const plain = normal.getZ(i) < 0.9 || position.getZ(i) < d / 2 - 0.1;
    uv.setXY(i, plain ? 0.988 : position.getX(i) / w + 0.5, Math.min(0.998, Math.max(0.002, position.getY(i) / h)));
  });
  const shot = spin([[0, 0], [15, 0], [16.4, 1.2], [21, 54], [21.6, 55.4], [20.8, 56], [20.2, 54.8], [15.6, 3], [0, 3]], 48).translate(0, -28, 0);
  const x = at(859, 0)[0];
  return {
    carton,
    // A tray that holds the glasses behind the right window.
    tray: mergeGeometries([box(t, h * 0.62, d - 4, at(735, 0)[0], h * 0.47, -1), box(w * 0.26, h * 0.62, t, x, h * 0.47, -14)]),
    shots: mergeGeometries([395, 640, 885].map((y) => shot.clone().rotateZ(-0.72).translate(x, at(0, y)[1], 12))),
  };
});

// A ribbon of a width along points [x, y], running in depth.
const ribbon = (points, width, z = 0) => {
  const path = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0))), steps = range(33, (i) => i / 32), p = new Vector3();
  return grid(range(5, (i) => i / 4), steps, (u, v) => {
    path.getPoint(v, p);
    return [p.x, p.y, z + (0.5 - u) * width * (0.72 + 0.28 * smooth(0, 0.3, v) * smooth(1, 0.7, v))];
  });
};
// Ribboned box for categories the shop adds later.
export const giftBox = once(() => {
  const loop = (s) => ribbon([[0, 184], [s * 34, 214], [s * 74, 222], [s * 84, 204], [s * 56, 188], [0, 183]], 34);
  const tail = (s) => ribbon([[0, 186], [s * 26, 187], [s * 58, 184], [s * 76, 183.4]], 26, 18).rotateY(s * -0.55);
  return {
    base: loft(roundedRect(190, 160, 3), body(0, 146, 2, 0.5)),
    lid: loft(roundedRect(200, 170, 4), body(132, 180, 0.8, 3)),
    ribbon: mergeGeometries([
      box(30, 146, 160.8, 0, 73, 0), box(190.8, 146, 30, 0, 73, 0), box(30, 49, 171, 0, 156.6, 0), box(201, 49, 30, 0, 156.6, 0),
      loft(roundedRect(26, 30, 9, 2), body(180, 199, 7, 7)),
    ]),
    bow: mergeGeometries([loop(1), loop(-1), tail(1), tail(-1)]),
  };
});

// Rubber stopper with its steel tube, under the stag head of the pourer. Lengths in units of the head (about 25 mm).
export const stopper = once(() => {
  const fin = (y, r, core) => [[core, y], [r - 0.03, y + 0.01], [r, y + 0.035], [r - 0.03, y + 0.075], [core, y + 0.1]];
  return {
    rubber: spin([[0, -1.18], [0.36, -1.18], [0.4, -1.14], ...fin(-1.08, 0.45, 0.38), ...fin(-0.86, 0.5, 0.39), ...fin(-0.64, 0.53, 0.4), ...fin(-0.42, 0.56, 0.41), [0.42, -0.2], [0.62, -0.13], [0.665, -0.1], [0.665, -0.02], [0.64, 0.01], [0, 0.01]], 56),
    tube: spin([[0.055, -1.9], [0.055, -1.15]], 20),
    stand: spin([[0, -2.12], [1.28, -2.12], [1.34, -2.08], [1.34, -1.9], [1.28, -1.84], [0.34, -1.82], [0.3, -1.78], [0.27, -1.5], [0.24, -1.46], [0.1, -1.46]], 72),
    band: spin([[1.345, -2.06], [1.36, -2.04], [1.36, -1.99], [1.345, -1.97]], 72),
    throat: new CircleGeometry(1, 32).scale(0.2, 0.24, 1).translate(0, 0.95, 0.78),
  };
});
