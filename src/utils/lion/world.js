// Everything round the posts: Tết in the Mekong delta, from the yard of the communal house in the morning,
// through the flower market at dusk and the floating market at night, to the fireworks over the town.
// It is laid along the way of today's course, one group for each stage.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, Points, PointsMaterial, Quaternion, SRGBColorSpace, Vector3,
} from "three";
import { besideWay, forward } from "./course";
import { STAGES } from "./engine";
import { MOODS, createFireflies, createSky, createSwallows, createWater } from "./sky";

const LANTERNS = ["#ff3a22", "#ff8a1f", "#ffd23c", "#ff4d6a", "#3fd6b4", "#ff5a2a"];
// what people wear: áo bà ba and áo dài
const CLOTHES = ["#7a3fa0", "#c4301f", "#e2a92c", "#2f7f86", "#f1ead9", "#3f6fb0", "#d8628c", "#4f8a45", "#2d2a33", "#e06a2c"];
const PEOPLE = ["lan", "duy", "tham", "ong", "vy", "ba", "khoa", "hung"];
const FONT = '"Bricolage Grotesque Variable", "Be Vietnam Pro", sans-serif';
const RIVER = -0.42;

const canvasOf = (width, height, paint) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  paint(canvas.getContext("2d"));
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};
const softSpot = (strong, middle) => canvasOf(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(255,255,255,${strong})`);
  g.addColorStop(0.35, `rgba(255,255,255,${middle})`);
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
});

const turned = new Object3D();
const matrixAt = (x, y, z, turn = 0, size = 1, tilt = 0) => {
  turned.position.set(x, y, z);
  turned.rotation.set(tilt, turn, 0, "YXZ");
  turned.scale.setScalar(size);
  turned.updateMatrix();
  return turned.matrix.clone();
};

/** `parts` finds a model by "sheet/name", `kind` gives its material, `air` holds what the materials share. */
export const createWorld = ({ parts, kind, air, sheets }, plan, { low }) => {
  const root = new Group(), zones = STAGES.map(() => new Group()), lamps = [], shades = STAGES.map(() => []), pools = STAGES.map(() => []), own = [];
  const mine = (one) => { own.push(one); return one; }; // what this world has to throw away itself
  root.add(...zones);
  const sky = createSky(low), swallows = createSwallows(low ? 6 : 11);
  root.add(sky, swallows.root);
  const mirror = new Group(); // the same things upside down, seen through the water
  mirror.scale.y = -1;
  mirror.position.y = RIVER * 2;
  root.add(mirror);
  const mirrored = STAGES.map((_, zone) => {
    const copy = new Group();
    copy.userData.zone = zone;
    mirror.add(copy);
    return copy;
  });

  const random = ((seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  })(4711);
  const between = (a, b) => a + (b - a) * random();
  const pick = (list) => list[Math.floor(random() * list.length)];

  const farOf = (jump) => (jump ? plan.steps[jump - 1].middle.far : 0);
  const from = STAGES.map(farOf), end = plan.steps.at(-1).middle.far;
  const bank = from[2] - 1.5; // where the ground ends and the water begins

  const place = (far, side, { y = 0, face = "way", size = 1, colour, turn = 0, tilt = 0, shade = 0 } = {}) => {
    const at = besideWay(plan, far, side);
    const facing = { way: at.turn + (side > 0 ? Math.PI / 2 : -Math.PI / 2), along: at.turn, back: at.turn + Math.PI }[face] + turn;
    return { matrix: matrixAt(at.x, y, at.z, facing, size, tilt), colour, x: at.x, y, z: at.z, turn: facing, size, shade };
  };

  // Many of one part, in one drawing call for each of its materials. What floats moves with its boat.
  const afloat = [];
  const scatter = (zone, name, places, { twin = false } = {}) => {
    if (!places.length) return;
    const part = parts(name);
    part.updateMatrixWorld(true);
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const many = new InstancedMesh(mesh.geometry, kind(mesh.material), places.length), isDyed = ["crowd", "tet"].includes(mesh.material.name);
      places.forEach(({ matrix, colour, boat }, i) => {
        const at = new Matrix4().multiplyMatrices(matrix, mesh.matrixWorld);
        many.setMatrixAt(i, at);
        if (isDyed) many.setColorAt(i, new Color(colour || "#ffffff"));
        if (boat) afloat.push({ many, i, at, boat });
      });
      many.computeBoundingSphere();
      zones[zone].add(many);
      if (!twin) return;
      const copy = new InstancedMesh(mesh.geometry, many.material, places.length);
      copy.instanceMatrix = many.instanceMatrix;
      copy.instanceColor = many.instanceColor;
      copy.boundingSphere = many.boundingSphere;
      mirrored[zone].add(copy);
    });
    places.forEach(({ x, y, z, shade, size }) => shade && shades[zone].push({ x, y, z, wide: shade * size }));
  };

  // ---- the ground: grass, the tiled yard, the brick road
  const lay = (points, width, sheet, tile, y, options = {}) => {
    const rows = points.length / width, at = [], uv = [], shade = [], index = [];
    // seen from above, whichever way the sides were counted
    const [p, q, s] = [points[0], points[1], points[width]], isTurned = (q.x - p.x) * (s.z - p.z) - (q.z - p.z) * (s.x - p.x) > 0;
    points.forEach(({ x, z }) => {
      at.push(x, y, z);
      uv.push(x / tile, z / tile);
      const v = 1.05 + 0.2 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.sin(z * 0.27 + Math.sin(x * 0.17) * 2);
      shade.push(v, v, v);
    });
    for (let r = 0; r < rows - 1; r += 1) for (let k = 0; k < width - 1; k += 1) {
      const a = r * width + k;
      index.push(...(isTurned ? [a, a + width, a + 1, a + 1, a + width, a + width + 1] : [a, a + 1, a + width, a + 1, a + width + 1, a + width]));
    }
    const shape = mine(new BufferGeometry());
    shape.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    shape.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    shape.setAttribute("color", new BufferAttribute(new Float32Array(shade), 3));
    shape.setAttribute("normal", new BufferAttribute(new Float32Array(points.flatMap(() => [0, 1, 0])), 3));
    shape.setIndex(index);
    const one = new Mesh(shape, mine(new MeshStandardMaterial({ map: sheets[sheet].map, vertexColors: true, envMapIntensity: 0.45, roughness: 0.9, ...options })));
    one.receiveShadow = !low;
    return one;
  };
  const strip = (a, b, sides) => {
    const points = [], steps = Math.ceil((b - a) / 2.4);
    for (let i = 0; i <= steps; i += 1) sides.forEach((side) => points.push(besideWay(plan, a + ((b - a) * i) / steps, side)));
    return points;
  };
  const court = from[1], WIDE = [-15, -10, -5, 0, 5, 10, 15];
  const nearEnd = besideWay(plan, bank, 0), side = forward(nearEnd.turn + Math.PI / 2), field = [];
  for (let r = 0; r <= 14; r += 1) for (let k = -10; k <= 10; k += 1) {
    const t = r / 14;
    field.push({ x: (nearEnd.x + side.x * k * 9) * t + k * 9 * (1 - t), z: (nearEnd.z + side.z * k * 9) * t - 60 * (1 - t) });
  }
  zones[0].add(lay(strip(-22, court, WIDE), WIDE.length, "gach", 2.4, 0.012, { roughness: 0.7 }));
  zones[1].add(lay(strip(court, bank, WIDE), WIDE.length, "duong", 2.64, 0.012, { roughness: 0.5, envMapIntensity: 0.8 }));
  const grass = lay(field, 21, "co", 2.4, 0), wall = new Mesh(mine(new BoxGeometry(180, 1.4, 0.5)), mine(new MeshStandardMaterial({ color: "#6d5a4a", roughness: 0.95 })));
  wall.position.set(nearEnd.x, -0.68, nearEnd.z);
  wall.rotation.y = nearEnd.turn;
  const shoreEnd = from[3] + 5; // the banks of the river go on as far as this
  const shores = [[-60, -40, -21], [21, 40, 60]].map((sides) => lay(strip(bank - 1, shoreEnd, sides), 3, "co", 2.4, -0.12));
  root.add(grass, wall);
  zones[2].add(...shores);
  const water = new Mesh(mine(new PlaneGeometry(260, 260).rotateX(-Math.PI / 2)), mine(createWater()));
  const go = forward(nearEnd.turn);
  water.position.set(nearEnd.x + go.x * 130, RIVER, nearEnd.z + go.z * 130);
  water.rotation.y = nearEnd.turn;
  water.renderOrder = 1;
  root.add(water);

  // ---- strings of lanterns over the way
  const wires = [], lanterns = STAGES.map(() => ({ round: [], bud: [] }));
  const over = (far, off, y) => {
    const at = besideWay(plan, far, off);
    return new Vector3(at.x, y, at.z);
  };
  const hang = (zone, a, b, count, sag, size = 1) => {
    const middle = new Vector3().addVectors(a, b).multiplyScalar(0.5);
    middle.y -= sag * 2;
    const at = (t) => new Vector3(...["x", "y", "z"].map((k) => a[k] * (1 - t) ** 2 + 2 * middle[k] * t * (1 - t) + b[k] * t * t));
    for (let i = 0; i < 12; i += 1) wires.push([at(i / 12), at((i + 1) / 12)]);
    for (let i = 0; i < count; i += 1) {
      const p = at((i + 0.5) / count), colour = pick(LANTERNS), big = size * between(1.05, 1.35);
      lanterns[zone][i % 2 ? "bud" : "round"].push({ matrix: matrixAt(p.x, p.y - 0.28 * big, p.z, random() * 3, big), colour });
      lamps.push({ zone, x: p.x, y: p.y - 0.42 * big, z: p.z, colour });
    }
  };

  // ---- people. In the first row they are modelled in full, behind it a lighter copy will do.
  const crowd = {};
  const invite = (zone, who, isNear, spot) => { (crowd[`${zone}/crowd/${who}${isNear && !low ? "" : "_lo"}`] ||= []).push({ ...spot, colour: spot.colour || pick(CLOTHES) }); };
  const line = (zone, a, b, count) => {
    for (let i = 0; i < count; i += 1) {
      const isRight = i % 2 ? 1 : -1, isNear = i % 6 < 2, far = a + ((b - a) * (i + between(0.1, 0.9))) / count;
      invite(zone, PEOPLE[(i * 5 + (i >> 3)) % PEOPLE.length], isNear, place(far, isRight * (isNear ? between(3.25, 3.7) : between(4, 5.7)), { size: between(0.92, 1.07), turn: between(-0.45, 0.45), shade: 0.75 }));
    }
  };
  const planted = {}; // "zone/sheet/name": places
  const put = (zone, name, ...places) => (planted[`${zone}/${name}`] ||= []).push(...places);

  // ---- 1: morning in the yard of the communal house
  put(0, "dinh/dinh", place(-14.5, 0, { face: "along" }));
  put(0, "tet/neu", place(4.5, 6.6, { size: 1, turn: 1.2, shade: 0.8 }), place(court * 0.7, -6.9, { size: 0.92, turn: 2.6, shade: 0.8 }));
  for (let far = -4, i = 0; far < court; far += 5.2, i += 1) [-1, 1].forEach((d) => put(0, "tet/co", place(far + (d > 0 ? 1.4 : 0), d * 6.1, { size: 1.15, turn: d > 0 ? 1.2 : 0.4 })));
  const POTS = ["pot_mai", "quat", "pot_mai", "pot_giay"];
  for (let far = 1.2, i = 0; far < court - 1; far += low ? 5 : 3.1, i += 1) [-1, 1].forEach((d) => {
    const name = POTS[(i + (d > 0 ? 1 : 0)) % 4];
    put(0, `tet/${name}`, place(far, d * 2.45, { size: name === "quat" ? 0.62 : 0.78, turn: random() * 6, shade: 1 }));
  });
  for (let i = 0; i < 8; i += 1) put(0, i % 4 === 3 ? "tet/giay" : "tet/mai", place(-5 + i * (court / 6.4), (i % 2 ? 1 : -1) * between(8, 8.8), { size: between(1.35, 1.75), turn: random() * 6, shade: 2.2 }));
  // the big trees that frame the start
  put(0, "tet/mai", place(-4.6, 4.7, { size: 1.5, turn: 2, shade: 2.2 }), place(-4.2, -5, { size: 1.35, turn: 4.4, shade: 2.2 }));
  put(0, "tet/sap_hoa", place(6.2, -7.4, { shade: 2.2 }), place(court * 0.55, 7.6, { shade: 2.2 }), place(court * 0.9, -7.6, { shade: 2.2 }));
  put(0, "tet/sap_banh", place(court * 0.42, -7.4, { shade: 2.2 }), place(court * 0.8, 7.5, { shade: 2.2 }));
  put(0, "tet/ong_do", place(10, 7.2, { size: 1.1, shade: 2 }));
  put(0, "tet/dua_hau", place(court * 0.42 + 3, -7, { shade: 1.5 }), place(court * 0.8 + 3, 7, { shade: 1.5 }), place(1, -7.2, { shade: 1.5 }));
  put(0, "tet/lu", place(-7, 8.6, { size: 1.2, shade: 1.2 }), place(-6.6, -8.8, { size: 1.2, shade: 1.2 }), place(court - 1, 7.4, { shade: 1.2 }));
  [[1.8, 4.6], [1.8, -4.6], [4.6, 4.9], [court * 0.63, -4.7]].forEach(([far, off]) => {
    put(0, "tet/trong", place(far, off, { size: 1.05, turn: Math.PI / 2, shade: 1.2 }));
    invite(0, "trong", true, { ...place(far, off + Math.sign(off) * 0.95, { shade: 0.75 }), colour: "#d8261c" });
  });
  for (let i = 0; i < (low ? 14 : 34); i += 1) {
    const far = -28 + (i * (court + 40)) / (low ? 14 : 34), d = i % 2 ? 1 : -1;
    put(0, i % 5 === 2 ? "tet/cau" : "tet/dua", place(far, d * between(16.5, 34), { size: between(0.95, 1.4), turn: random() * 6, shade: 2 }));
    if (i % 3 === 0) put(0, "tet/dua_nuoc", place(far + 1.5, d * between(17, 24), { size: between(0.8, 1.2), turn: random() * 6, shade: 2.4 }));
  }
  [-10.5, 10.5].forEach((off) => put(0, "tet/cau", place(-7.6, off, { turn: off, shade: 1.6 }), place(-9.6, off * 1.12, { size: 1.1, shade: 1.6 })));
  line(0, -3, court - 0.5, low ? 34 : 92);
  for (let i = 0; i < 3; i += 1) hang(0, over(court * (0.3 + i * 0.27), -6.4, 9.6), over(court * (0.34 + i * 0.27), 6.4, 9.9), low ? 5 : 8, 0.7);

  // ---- 2: dusk in the flower market
  const street = bank - court, houses = ["nha_co", "nha_pho", "nha_la"], count = Math.floor((street - 3) / 6.9);
  for (let i = 0; i < count; i += 1) {
    const far = court + 5.5 + i * 6.9;
    [-1, 1].forEach((d) => {
      const at = far + (d > 0 ? 1.2 : 0), name = houses[(i + (d > 0 ? 1 : 0)) % 3];
      put(1, `street/${name}`, place(at, d * 10.4, { shade: 3.6 }));
      pools[1].push({ ...place(at, d * 6.4), wide: 2.7, colour: "#ff9440" });
      put(1, "tet/pot_mai", place(at - 2, d * 6.5, { size: 0.95, turn: i, shade: 1 }), place(at + 2, d * 6.5, { size: 0.95, turn: i + 2, shade: 1 }));
      if ((i + (d > 0)) % 2) put(1, i % 4 < 2 ? "tet/sap_hoa" : "tet/sap_banh", place(at + 3.45, d * 7, { size: 0.95, shade: 2.1 }));
      else put(1, "tet/mai", place(at + 3.45, d * 7.4, { size: 1.15, turn: i * 2, shade: 2 }));
      if (i % 2) put(1, d > 0 ? "tet/lu" : "tet/dua_hau", place(at + 1.1, d * 6.2, { size: 0.8, shade: 1.1 }));
      put(1, i % 3 ? "tet/dua" : "tet/cau", place(at + 3, d * between(15, 19), { size: between(1, 1.3), turn: random() * 6 }));
    });
    hang(1, over(far - 2, -7.2, 9.9), over(far + 1.2, 7.2, 9.6), low ? 5 : 9, 0.6);
    if (!low) hang(1, over(far + 1.4, 7.2, 10.3), over(far + 4, -7.2, 10), 8, 0.7, 0.9);
    if (i % 2) pools[1].push({ ...place(far, 0), wide: 3.6, colour: "#ff7a30" });
  }
  line(1, court + 1.5, bank - 2.5, low ? 26 : 78);

  // ---- 3: the floating market. A boat and all it carries move together.
  const boats = [];
  const launch = (zone, name, far, off, { turn = 0, size = 1, glide = 0, cargo = [], crew = [] } = {}) => {
    const spot = place(far, off, { y: RIVER + 0.02, turn, size }), boat = { x: spot.x, y: spot.y, z: spot.z, turn: spot.turn, glide, own: random() * 6, now: new Matrix4(), zone };
    boats.push(boat);
    put(zone, `river/${name}`, { ...spot, boat });
    const on = (x, y, z, more = 0, big = 1) => ({ boat, matrix: new Matrix4().multiplyMatrices(spot.matrix, matrixAt(x, y, z, more, big)) });
    cargo.forEach(([part, x, y, z, big]) => put(zone, `tet/${part}`, on(x, y, z, random() * 6, big)));
    crew.forEach(([who, x, y, z, more]) => invite(zone, who, true, { ...on(x, y, z, more, 0.92), colour: pick(CLOTHES) }));
    if (name !== "xuong") lamps.push({ zone, x: spot.x, y: 1.5, z: spot.z, colour: "#ff9a40" });
    return spot;
  };
  const FLOWERS = [["pot_mai", 0.35, 0.4, 0.35, 0.62], ["pot_giay", 1.05, 0.4, -0.3, 0.55], ["pot_mai", 1.7, 0.4, 0.32, 0.55], ["quat", 2.35, 0.42, -0.1, 0.5]];
  const river = from[3] - from[2];
  const berth = (t) => from[2] + river * t;
  launch(2, "ghe_hoa", berth(0.1), -6.4, { cargo: FLOWERS, crew: [["tham", 2.9, 0.45, 0.2, 0.3]] });
  launch(2, "ghe_dua", berth(0.24), 6.6, { turn: 0.12, crew: [["duy", -3.1, 0.55, 0, 1]] });
  launch(2, "ghe_hoa", berth(0.42), 7, { turn: Math.PI + 0.1, cargo: FLOWERS, crew: [["lan", 2.9, 0.45, 0.1, -0.4]] });
  launch(2, "ghe_dua", berth(0.52), -7, { turn: -0.15, crew: [["ong", -3.1, 0.55, 0, 2.6]] });
  launch(2, "ghe_hoa", berth(0.76), -6.6, { turn: 0.1, cargo: FLOWERS, crew: [["ba", 2.9, 0.45, 0, 0.2]] });
  launch(2, "ghe_dua", berth(0.86), 7, { turn: Math.PI - 0.1, crew: [["khoa", -3.1, 0.55, 0, -0.6]] });
  if (!low) [[0.18, 12.6, "ghe_dua"], [0.34, -12.4, "ghe_hoa"], [0.66, 12.8, "ghe_hoa"], [0.94, -12.4, "ghe_dua"]].forEach(([t, off, name], i) => launch(2, name, berth(t), off, { turn: i, cargo: name === "ghe_hoa" ? FLOWERS : [] }));
  const ROWER = [["tham", -1.5, 0.12, 0, Math.PI / 2]];
  [[0.02, 4.2], [0.3, -4.1], [0.6, 4.1], [0.7, -4], [0.98, 4]].forEach(([t, off], i) => launch(2, "xuong", berth(t), off, { turn: i % 2 ? 0 : Math.PI, glide: 1.4, crew: ROWER }));
  const reeds = [];
  for (let i = 0; i < 5; i += 1) [-1, 1].forEach((d) => {
    const far = berth(0.06 + i * 0.21) + (d > 0 ? 3 : 0), spot = place(far, d * 18.4, { y: 0.5 });
    put(2, "river/nha_san", spot);
    pools[2].push({ ...place(far, d * 15.6), y: RIVER + 0.01, wide: 2.4, colour: "#ff8c38" });
    const landing = besideWay(plan, far + 1.5, d * 16.3);
    invite(2, PEOPLE[(i * 3 + (d > 0 ? 1 : 0)) % 8], true, { matrix: matrixAt(landing.x, 1.86, landing.z, spot.turn, 0.95) });
    for (let k = 0; k < (low ? 1 : 3); k += 1) reeds.push([far + 4.2 + k * 1.3, d * between(15.5, 19.5)]);
    reeds.push([far + 4.6, d * 20.6]);
  });
  put(2, "river/cau_khi", place(berth(0.355), -13.4, { y: -0.1, face: "along", size: 0.95 }), place(berth(0.62), 13.6, { y: -0.1, face: "along", size: 0.95 }));
  for (let off = 5; off < 34; off += low ? 7 : 4.2) [-1, 1].forEach((d) => reeds.push([bank + 0.9, d * (off + between(-1, 1))]));
  [-1, 1].forEach((d) => { for (let k = 0; k < 4; k += 1) reeds.push([shoreEnd + 0.5 + k * 0.4, d * (20 + k * 4)]); });
  put(2, "tet/dua_nuoc", ...reeds.map(([far, off]) => place(far, off, { y: -0.5, size: between(0.75, 1.2), turn: random() * 6 })));
  for (let i = 0; i < (low ? 12 : 30); i += 1) put(2, i % 6 === 4 ? "tet/cau" : "tet/dua", place(bank + 4 + (i * (shoreEnd - bank - 6)) / (low ? 12 : 30), (i % 2 ? 1 : -1) * between(23, 36), { y: -0.15, size: between(1, 1.45), turn: random() * 6 }));
  for (let i = 0; i < 4; i += 1) hang(2, over(berth(0.12 + i * 0.25), -8, 11.2), over(berth(0.2 + i * 0.25), 8, 11.6), low ? 4 : 7, 0.9);
  const lotus = [[], [], [], []];
  for (let i = 0; i < (low ? 46 : 110); i += 1) {
    const far = between(from[2] + 1, end + 8), off = between(1.4, 12) * (i % 2 ? 1 : -1), zone = far < from[3] ? 2 : 3;
    const spot = place(far, off, { y: RIVER, size: between(1, 1.7), turn: random() * 6, colour: ["#ff86b0", "#ffb24a", "#ffe08a", "#ff9ec4"][i % 4] });
    lotus[zone].push(spot);
    lamps.push({ zone, x: spot.x, y: -0.12, z: spot.z, colour: "#ffb24a", small: true });
    if (i % 3 === 0) put(zone, "tet/la_sen", place(far + between(-1.4, 1.4), off + between(-1, 1), { y: RIVER - 0.005, size: between(0.9, 1.7), turn: random() * 6 }));
    if (i % 5 === 1) put(zone, "tet/luc_binh", place(far + between(-1, 1), off * 1.25 + Math.sign(off) * 1.2, { y: RIVER, size: between(0.7, 1.25), turn: random() * 6 }));
  }
  [2, 3].forEach((zone) => put(zone, "tet/sen", ...lotus[zone]));
  const flies = createFireflies(reeds.slice(0, -8).flatMap(([far, off]) => Array.from({ length: low ? 2 : 5 }, () => {
    const at = besideWay(plan, far + between(-2, 2), off + between(-2, 2));
    return { x: at.x, y: between(0.6, 3.6), z: at.z };
  })));
  own.push(flies.geometry, flies.material);
  zones[2].add(flies);

  // ---- 4: New Year's Eve on the wide river, the town and its great bridge ahead
  const windows = mine(canvasOf(128, 256, (c) => {
    c.fillStyle = "#15132a";
    c.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 12; x += 1) {
      const v = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1;
      if (v < 0.52) continue;
      c.fillStyle = v > 0.94 ? "#bfe6ff" : v > 0.75 ? "#ffd08a" : "#a8682f";
      c.fillRect(x * 10.6 + 2, y * 8 + 2, 6.4, 4.2);
    }
  }));
  const block = mine(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const towers = new InstancedMesh(block, mine(new MeshBasicMaterial({ map: windows, color: new Color(1.15, 1.1, 1.05) })), low ? 34 : 70), flat = new Quaternion();
  for (let i = 0; i < towers.count; i += 1) {
    const far = between(from[3] - 2, end + 50), isAhead = i % 3 === 0;
    const at = isAhead ? besideWay(plan, end + between(92, 122), between(-78, 78)) : besideWay(plan, far, (i % 2 ? 1 : -1) * between(62, 96));
    const high = between(5, 16) + (i % 9 === 0 ? 16 : 0), wide = between(5, 10);
    flat.setFromAxisAngle(new Vector3(0, 1, 0), at.turn + (i % 3) * 0.2);
    towers.setMatrixAt(i, new Matrix4().compose(new Vector3(at.x, -0.5, at.z), flat, new Vector3(wide, high, wide * 0.8)));
    towers.setColorAt(i, new Color().setHSL(0.08, 0.2, between(0.55, 1)));
  }
  zones[3].add(towers);
  // the quays of the town on both sides: a stone edge, houses, palms, lanterns and everybody who came to see the fireworks
  const QUAY = 23, quayEnd = end + 74, edges = [], masts = [];
  [[QUAY, 28, 34, 40], [-40, -34, -28, -QUAY]].forEach((sides) => zones[3].add(lay(strip(shoreEnd, quayEnd, sides), 4, "duong", 2.64, 0.35, { roughness: 0.6 })));
  for (let far = shoreEnd; far < quayEnd; far += 2.4) [-1, 1].forEach((d) => edges.push([besideWay(plan, far, d * QUAY), besideWay(plan, far + 2.4, d * QUAY)]));
  const edge = new InstancedMesh(mine(new BoxGeometry(0.5, 1.9, 1)), mine(new MeshStandardMaterial({ color: "#9a8a7c", roughness: 0.9 })), edges.length);
  edges.forEach(([a, b], i) => edge.setMatrixAt(i, new Matrix4().compose(
    new Vector3((a.x + b.x) / 2, -0.4, (a.z + b.z) / 2), flat.setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(b.x - a.x, b.z - a.z)), new Vector3(1, 1, Math.hypot(b.x - a.x, b.z - a.z) + 0.1),
  )));
  zones[3].add(edge);
  for (let far = shoreEnd + 3, i = 0; far < end + 46; far += low ? 14.8 : 7.4, i += 1) [-1, 1].forEach((d) => {
    const at = far + (d > 0 ? 2 : 0);
    put(3, `street/${houses[(i + (d > 0 ? 1 : 0)) % 3]}`, place(at, d * 33.5, { y: 0.35, shade: 3.4 }));
    pools[3].push({ ...place(at, d * 29, { y: 0.35 }), wide: 2.8, colour: "#ff9440" });
    put(3, i % 3 === 1 ? "tet/cau" : "tet/dua", place(at + 3.7, d * between(27.5, 30), { y: 0.35, size: between(0.9, 1.2), turn: random() * 6 }));
    put(3, "tet/mai", place(at + 3.4, d * 25.6, { y: 0.35, size: 1.05, turn: i, shade: 1.8 }));
  });
  for (let far = shoreEnd + 1; far < end + 40; far += low ? 12 : 6) [-1, 1].forEach((d) => {
    hang(3, over(far, d * 24, 4.5), over(far + (low ? 12 : 6), d * 24, 4.5), low ? 3 : 4, 0.3);
    masts.push(over(far, d * 24, 4.6));
  });
  for (let i = 0; i < (low ? 24 : 84); i += 1) invite(3, PEOPLE[i % 8], false, place(between(shoreEnd + 1, end + 26), (i % 2 ? 1 : -1) * between(24.4, 27), { y: 0.35, size: between(0.95, 1.08), turn: between(-0.5, 0.5), shade: 0.75 }));
  // the bridge: a long deck, two towers like an upturned Y, and cables with lights on them
  const span = besideWay(plan, end + 52, 0), bridge = new Group(), concrete = mine(new MeshBasicMaterial({ color: "#8a7f8e" }));
  const beam = (a, b, wide, material = concrete) => {
    const one = new Mesh(block, material), way = new Vector3().subVectors(b, a);
    one.position.copy(a);
    one.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize());
    one.scale.set(wide, way.length(), wide);
    bridge.add(one);
  };
  const DECK = 5.6, TOP = 25, cable = mine(new MeshBasicMaterial({ color: new Color("#ffcf7a").multiplyScalar(1.1), transparent: true, opacity: 0.75 }));
  const lights = [];
  beam(new Vector3(-75, DECK, 0), new Vector3(75, DECK, 0), 0.9);
  [-21, 21].forEach((x) => {
    [-1, 1].forEach((d) => {
      beam(new Vector3(x, -1, d * 2.6), new Vector3(x, DECK, d * 3), 0.9);
      beam(new Vector3(x, DECK, d * 3), new Vector3(x, 17, 0), 0.8);
    });
    beam(new Vector3(x, 16.6, 0), new Vector3(x, TOP, 0), 1.1);
    for (let i = 1; i <= 8; i += 1) [-1, 1].forEach((d) => {
      const top = new Vector3(x, TOP - 0.8 * i + 0.6, 0), foot = new Vector3(x + d * i * 2.5, DECK + 0.5, 0);
      beam(foot, top, 0.07, cable);
      for (let k = 1; k < 6; k += 1) lights.push(foot.clone().lerp(top, k / 6));
    });
  });
  for (let x = -72; x <= 72; x += 3) lights.push(new Vector3(x, DECK + 1.3, 0));
  bridge.position.set(span.x, 0, span.z);
  bridge.rotation.y = span.turn;
  bridge.updateMatrixWorld(true);
  lights.forEach((p) => {
    p.applyMatrix4(bridge.matrixWorld);
    lamps.push({ zone: 3, x: p.x, y: p.y, z: p.z, colour: "#ffc46a", small: true }, { zone: 3, x: p.x, y: RIVER * 2 - p.y, z: p.z, colour: "#7a5426", small: true });
  });
  zones[3].add(bridge);
  const poles = [...masts];
  for (let i = 0; i < 7; i += 1) {
    const far = from[3] + 2 + i * ((end - from[3] - 6) / 6);
    [-1, 1].forEach((d) => {
      const at = over(far, d * 5.2, 11.4 + i * 0.3);
      put(3, "tet/phao", { matrix: matrixAt(at.x, at.y - 0.2, at.z, i, 2.1) });
      poles.push(at);
    });
    hang(3, over(far, -5.2, 11.4 + i * 0.3), over(far, 5.2, 11.4 + i * 0.3), 5, 0.35);
  }
  const bamboo = new InstancedMesh(mine(new CylinderGeometry(0.06, 0.09, 16, 8).translate(0, -8, 0)), mine(new MeshStandardMaterial({ color: "#b39a45", roughness: 0.6 })), poles.length);
  poles.forEach(({ x, y, z }, i) => bamboo.setMatrixAt(i, matrixAt(x, y, z)));
  zones[3].add(bamboo);
  [[0.12, 8, "ghe_hoa"], [0.3, -8.4, "ghe_dua"], [0.55, 8.6, "ghe_dua"], [0.7, -8.2, "ghe_hoa"], [0.95, 8.4, "ghe_hoa"], [1.12, -7, "ghe_dua"], [0.2, -14.5, "ghe_hoa"], [0.42, 14.8, "ghe_dua"], [0.85, -14.6, "ghe_dua"], [1.1, 14, "ghe_hoa"]].slice(0, low ? 6 : 10).forEach(([t, off, name], i) => launch(3, name, from[3] + (end - from[3]) * t, off, {
    turn: i % 2 ? 0.15 : Math.PI, cargo: name === "ghe_hoa" ? FLOWERS : [], crew: [[PEOPLE[i % 8], name === "ghe_hoa" ? 2.9 : -3.1, 0.5, 0, off > 0 ? 0 : 3]],
  }));

  Object.entries(planted).forEach(([key, places]) => scatter(Number(key[0]), key.slice(2), places, { twin: key[0] > 1 && !low && !/dua$|cau$|la_sen|luc_binh/.test(key) }));
  Object.entries(crowd).forEach(([key, places]) => scatter(Number(key[0]), key.slice(2), places));
  lanterns.forEach(({ round, bud }, zone) => {
    scatter(zone, "tet/den_tron", round, { twin: zone > 1 });
    scatter(zone, "tet/den_bup", bud, { twin: zone > 1 });
  });

  // ---- the wires of the lanterns
  const wire = new InstancedMesh(mine(new CylinderGeometry(0.014, 0.014, 1, 3).translate(0, 0.5, 0)), mine(new MeshBasicMaterial({ color: "#2a1c16" })), wires.length), up = new Vector3(0, 1, 0);
  wires.forEach(([a, b], i) => {
    const way = new Vector3().subVectors(b, a), long = way.length();
    wire.setMatrixAt(i, new Matrix4().compose(a, new Quaternion().setFromUnitVectors(up, way.normalize()), new Vector3(1, long, 1)));
  });
  root.add(wire);

  // ---- what lies on the ground: soft shade under things, light in front of the doors, fallen petals
  const spot = mine(softSpot(0.95, 0.6)), sheet = mine(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
  const shadeKind = mine(new MeshBasicMaterial({ map: spot, color: "#1d0f0c", transparent: true, opacity: 0.5, depthWrite: false }));
  const poolKind = mine(new MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  const spread = (zone, list, material, y, order) => {
    if (!list.length) return;
    const many = new InstancedMesh(sheet, material, list.length);
    list.forEach((one, i) => {
      many.setMatrixAt(i, matrixAt(one.x, (one.y || 0) + y, one.z, 0, one.wide));
      if (one.colour) many.setColorAt(i, new Color(one.colour));
    });
    many.renderOrder = order;
    zones[zone].add(many);
  };
  shades.forEach((list, zone) => spread(zone, list, shadeKind, 0.02, 1));
  pools.forEach((list, zone) => spread(zone, list, poolKind, 0.03, 2));
  const petal = mine(new CircleGeometry(0.055, 6).scale(1, 0.72, 1).rotateX(-Math.PI / 2)), petalKind = mine(new MeshStandardMaterial({ roughness: 0.8, side: DoubleSide, envMapIntensity: 0.6 }));
  [[0, -8, court, low ? 260 : 900], [1, court, bank - 1, low ? 120 : 420]].forEach(([zone, a, b, many]) => {
    const fallen = new InstancedMesh(petal, petalKind, many);
    for (let i = 0; i < many; i += 1) {
      const at = besideWay(plan, between(a, b), between(-1, 1) * between(1, 9.5));
      fallen.setMatrixAt(i, matrixAt(at.x, 0.024 + random() * 0.012, at.z, random() * 6, between(0.8, 1.5), between(-0.25, 0.25)));
      fallen.setColorAt(i, new Color(i % 7 === 3 ? "#e63f86" : i % 3 ? "#ffd02e" : "#ffe36a"));
    }
    zones[zone].add(fallen);
  });

  // ---- a soft halo round every lamp
  const halo = mine(softSpot(0.75, 0.24));
  const halos = zones.flatMap((zone, i) => [false, true].map((small) => {
    const list = lamps.filter((lamp) => lamp.zone === i && Boolean(lamp.small) === small), geometry = mine(new BufferGeometry());
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(list.flatMap(({ x, y, z }) => [x, y, z])), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(list.flatMap(({ colour }) => new Color(colour).toArray())), 3));
    const points = new Points(geometry, mine(new PointsMaterial({ map: halo, size: small ? 1.1 : 2, vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending })));
    if (list.length) zone.add(points);
    return points;
  }));

  // ---- an arch of flowers at the start of every stage
  const gates = [];
  const addGate = (stage, text) => {
    const at = besideWay(plan, from[stage] + (stage ? 1.7 : 6.6), 0), y = stage ? plan.steps[STAGES[stage]].middle.y : plan.start.y + 0.4;
    const matrix = matrixAt(at.x, y + 4.35, at.z, at.turn);
    const before = zones[stage].children.length;
    scatter(stage, "tet/cong", [{ matrix }]);
    const map = mine(canvasOf(1024, 176, (c) => {
      c.font = `800 118px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.shadowColor = "rgba(70,0,0,0.7)";
      c.shadowOffsetY = 5;
      c.fillStyle = "#ffe19a";
      c.fillText(text, 512, 96, 900);
    }));
    const board = new Mesh(mine(new PlaneGeometry(5.1, 0.88)), mine(new MeshBasicMaterial({ map, transparent: true, color: new Color(1.3, 1.25, 1.2) })));
    board.applyMatrix4(new Matrix4().multiplyMatrices(matrix, matrixAt(0, 0.35, -0.13, Math.PI))); // read by whoever comes
    zones[stage].add(board);
    gates.push({ parts: zones[stage].children.slice(before).map((part) => ({ part, y: part.position.y })), at, go: forward(at.turn) });
  };
  // It is lifted out of the picture as the eye comes near, or its board would hide half of the way.
  const liftGates = (eye) => gates.forEach(({ parts: all, at, go }) => {
    const ahead = (at.x - eye.x) * go.x + (at.z - eye.z) * go.z;
    const up = ahead > 4.2 ? 0 : Math.min(1, (4.2 - ahead) / 2.6) ** 2 * 5;
    all.forEach(({ part, y }) => { part.position.y = y + up; });
  });

  // ---- the hour of the day, going over from one stage to the next
  let shown = -1;
  const isColour = (value) => typeof value === "string";
  const mood = Object.fromEntries(Object.entries(MOODS[0]).map(([key, value]) => [key, isColour(value) ? new Color(value) : value.clone?.() ?? value]));
  const goals = MOODS.map((one) => Object.fromEntries(Object.entries(one).map(([key, value]) => [key, isColour(value) ? new Color(value) : value])));
  const drift = (t, goal) => Object.keys(goal).forEach((key) => {
    if (mood[key].lerp) mood[key].lerp(goal[key], t);
    else mood[key] += (goal[key] - mood[key]) * t;
  });
  const back = new Matrix4(), roll = new Matrix4(), tip = new Matrix4();
  const rock = (now, stage) => {
    boats.forEach((boat) => {
      if (Math.abs(boat.zone - stage) > 1) return;
      const long = Math.sin(now * 0.12 + boat.own) * boat.glide, axis = { x: Math.cos(boat.turn), z: -Math.sin(boat.turn) };
      roll.makeRotationAxis(tip3.set(axis.x, 0, axis.z), 0.022 * Math.sin(now * 1.1 + boat.own));
      back.makeTranslation(-boat.x, -boat.y, -boat.z);
      boat.now.makeTranslation(boat.x + axis.x * long, boat.y + 0.035 * Math.sin(now * 0.9 + boat.own * 2), boat.z + axis.z * long).multiply(roll).multiply(back);
    });
    afloat.forEach(({ many, i, at, boat }) => {
      if (Math.abs(boat.zone - stage) > 1) return;
      many.setMatrixAt(i, tip.multiplyMatrices(boat.now, at));
      many.instanceMatrix.needsUpdate = true;
    });
  };
  const tip3 = new Vector3();

  return {
    root, from, end, addGate,
    // Only the stage one is in and its neighbours are drawn.
    show: (stage) => {
      if (stage === shown) return;
      if (stage < shown || shown < 0) drift(1, goals[stage]); // a new climb begins in the morning at once
      shown = stage;
      zones.forEach((zone, i) => { zone.visible = Math.abs(i - stage) < 2; });
      mirrored.forEach((copy, i) => { copy.visible = i <= stage + 1 && i >= stage; });
      mirror.visible = stage > 0;
      swallows.root.visible = stage < 2;
    },
    update: (dt, now, stage, eye, lion, { flash, flashColour }, party) => {
      drift(1 - Math.exp(-dt * 0.55), goals[stage]);
      const { uniforms } = sky.material;
      sky.position.copy(eye);
      ["top", "low", "haze", "grove", "sun", "sunAt"].forEach((key) => uniforms[key].value.copy(mood[key]));
      ["cloud", "stars", "grown", "disc"].forEach((key) => { uniforms[key].value = mood[key]; });
      uniforms.time.value = now;
      uniforms.flash.value.copy(flashColour).multiplyScalar(flash * 0.2);
      const w = water.material.uniforms;
      w.time.value = now;
      ["haze", "low", "top"].forEach((key) => w[key].value.copy(mood[key]));
      w.dense.value = mood.dense;
      w.flash.value.copy(uniforms.flash.value);
      air.time.value = now;
      air.flash.value.copy(flashColour).multiplyScalar(flash * 0.5);
      air.glow.value = mood.lamps * (1 + party * 0.35 * Math.sin(now * 12));
      air.through.value = mood.through;
      flies.material.uniforms.time.value = now;
      poolKind.opacity = mood.halo * 0.75;
      shadeKind.opacity = 0.5 + 0.12 * (1 - mood.stars);
      halos.forEach(({ material }, i) => { material.opacity = mood.halo * (0.95 + 0.08 * Math.sin(now * 3 + i)) * (1 + party * (0.5 + 0.5 * Math.sin(now * 12))); });
      if (stage < 2) swallows.update(now, lion);
      if (stage) rock(now, stage);
      liftGates(eye);
      return mood;
    },
    dispose: () => {
      own.forEach((one) => one.dispose());
      [sky, swallows.root].forEach((one) => { one.geometry.dispose(); one.material.dispose(); });
      root.traverse((one) => one.isInstancedMesh && one.dispose());
    },
  };
};
