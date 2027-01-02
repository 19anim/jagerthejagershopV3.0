// The dancing lion: sculpted parts from lion.glb hung on a small skeleton, with a cloth back between
// the two dancers that is worked out again for every picture. It walks towards +z; the origin is on the
// ground between its feet. `pose(name, how)` says what to do, `update(seconds)` moves towards it.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, MathUtils, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from "three";

export const SKINS = {
  red: { main: "#c4101a", second: "#f3a51c", third: "#0fa394", fur: "#fff8ee", scale: "#8e0a12", edge: "#ffc34d" },
  gold: { main: "#f0a10f", second: "#c4101a", third: "#0c7f8c", fur: "#fff6da", scale: "#c26f06", edge: "#fff0b0" },
  teal: { main: "#0b7c86", second: "#f0542a", third: "#f6c23c", fur: "#f4fbff", scale: "#065059", edge: "#7ff0d8" },
};
export const SKIN_NAMES = Object.keys(SKINS);

const { damp, lerp, clamp } = MathUtils;

// A tuft is lit like the skin it grows from, whichever side of it is seen.
const makeFur = (material) => {
  material.side = DoubleSide;
  material.emissive.set("#ffffff");
  material.emissiveIntensity = 0.09;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal; float faceDirection = 1.0;");
  };
  return material;
};
const BONE = 0.4; // thigh and shin
const LONG = 26, ROUND = 18; // the cloth, in squares
const HALF_TURN = 1.95; // how far round the back the cloth goes, in radians
const HEAD_SIZE = 0.92;

// rear and front hips (y, z), the head (y, z, tilt), feet as (y, z), how high the back bends, jaw 0 to 1,
// lids 0 to 1, and how far the front feet are apart
const POSES = {
  stand: { rear: [0.8, -0.3], front: [0.86, 0.2], head: [1.12, 0.42, 0.02], rearFoot: [0, -0.24], frontFoot: [0, 0.2], arch: 0.2, jaw: 0.25, lid: 0.12, ears: 0.1 },
  crouch: { rear: [0.56, -0.36], front: [0.52, 0.16], head: [0.7, 0.44, -0.2], rearFoot: [0, -0.24], frontFoot: [0, 0.2], arch: 0.3, jaw: 0.02, lid: 0.42, ears: -0.55 },
  leap: { rear: [0.7, -0.62], front: [1.0, 0.3], head: [1.3, 0.6, -0.34], rearFoot: [0.12, -1.08], frontFoot: [0.62, 0.72], arch: 0.06, jaw: 0.6, lid: 0, ears: -0.7 },
  glide: { rear: [0.86, -0.56], front: [0.92, 0.32], head: [1.16, 0.62, -0.02], rearFoot: [0.36, -0.86], frontFoot: [0.36, 0.6], arch: 0.16, jaw: 0.45, lid: 0, ears: -0.4 },
  reach: { rear: [0.86, -0.42], front: [0.8, 0.3], head: [0.98, 0.6, 0.26], rearFoot: [0.34, -0.34], frontFoot: [0.06, 0.42], arch: 0.3, jaw: 0.3, lid: 0.1, ears: 0.2 },
  stretch: { rear: [0.84, -0.78], front: [1.0, 0.36], head: [1.22, 0.86, -0.16], rearFoot: [0.6, -1.36], frontFoot: [0.66, 0.86], arch: 0.03, jaw: 1, lid: 0, ears: -0.8 },
  land: { rear: [0.62, -0.34], front: [0.58, 0.2], head: [0.8, 0.46, 0.12], rearFoot: [0, -0.24], frontFoot: [0, 0.2], arch: 0.34, jaw: 0.5, lid: 0.3, ears: 0.5 },
  hang: { rear: [-0.95, -0.5], front: [-0.18, -0.36], head: [0.12, -0.2, -0.5], rearFoot: [-1.5, -0.62], frontFoot: [0.02, 0.04], arch: 0.02, jaw: 0.75, lid: 0, ears: 0.6 },
  fall: { rear: [0.9, -0.5], front: [0.7, 0.3], head: [0.86, 0.6, 0.5], rearFoot: [0.9, -1.1], frontFoot: [0.5, 0.9], arch: 0.3, jaw: 1, lid: 0, ears: 0.8 },
  cheer: { rear: [0.76, -0.24], front: [1.42, 0.02], head: [1.78, 0.2, -0.24], rearFoot: [0, -0.24], frontFoot: [1.12, 0.5], arch: 0.1, jaw: 0.9, lid: 0, ears: 0.4 },
};

// Embroidered scales, a crest with five-petalled flowers along the spine and a border at the hem. Across is
// round the back, down is from the neck to the tail. `relief` paints how high the threads lie instead.
const paintCloth = ({ main, second, third, scale, edge }, relief = false) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [512, 1024];
  const c = canvas.getContext("2d");
  const [cloth, thread, crest, dark, leaf] = relief ? ["#777", "#fff", "#999", "#444", "#bbb"] : [main, edge, second, scale, third];
  c.fillStyle = cloth;
  c.fillRect(0, 0, 512, 1024);
  const wide = 512 / 9, tall = 1024 / 19;
  const drop = (x, y, w, h) => {
    c.beginPath();
    c.moveTo(x - w, y);
    c.bezierCurveTo(x - w, y + h * 0.75, x - w * 0.4, y + h * 0.95, x, y + h * 1.2);
    c.bezierCurveTo(x + w * 0.4, y + h * 0.95, x + w, y + h * 0.75, x + w, y);
    c.closePath();
  };
  for (let row = 20; row >= -1; row -= 1) {
    for (let i = -1; i < 10; i += 1) {
      const x = (i + (row % 2 ? 0.5 : 0)) * wide + wide / 2, y = row * tall;
      const shine = c.createLinearGradient(x, y, x, y + tall * 1.4);
      shine.addColorStop(0, dark);
      shine.addColorStop(0.5, cloth);
      shine.addColorStop(1, relief ? "#ddd" : cloth);
      drop(x, y, wide * 0.52, tall * 1.25);
      c.fillStyle = shine;
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = thread;
      c.stroke();
      drop(x, y + tall * 0.42, wide * 0.24, tall * 0.62); // a smaller one within
      c.fillStyle = (row + i) % 3 ? crest : leaf;
      c.fill();
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = thread;
      [[0, 1.2], [-0.2, 1.02], [0.2, 1.02], [-0.34, 0.8], [0.34, 0.8]].forEach(([dx, dy]) => { // sequins
        c.beginPath();
        c.arc(x + dx * wide, y + dy * tall, 2.6, 0, 7);
        c.fill();
      });
    }
  }
  const flower = (x, y, size, petal, heart) => {
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      c.fillStyle = petal;
      c.beginPath();
      c.arc(x + Math.cos(a) * size * 0.55, y + Math.sin(a) * size * 0.55, size * 0.45, 0, 7);
      c.fill();
    }
    c.fillStyle = heart;
    c.beginPath();
    c.arc(x, y, size * 0.28, 0, 7);
    c.fill();
  };
  // the crest
  c.fillStyle = crest;
  c.fillRect(222, 0, 68, 1024);
  c.strokeStyle = thread;
  c.lineWidth = 6;
  c.strokeRect(222, -10, 68, 1044);
  for (let y = 34; y < 1024; y += 68) {
    flower(256, y, 23, relief ? "#eee" : main, thread);
    c.fillStyle = leaf;
    [-1, 1].forEach((d) => { c.beginPath(); c.ellipse(256 + d * 21, y + 34, 5, 9, d * 0.6, 0, 7); c.fill(); });
  }
  // the hems
  [0, 1].forEach((side) => {
    const x = side ? 512 - 46 : 0;
    c.fillStyle = crest;
    c.fillRect(x, 0, 46, 1024);
    c.fillStyle = thread;
    c.fillRect(side ? x : x + 39, 0, 7, 1024);
    for (let y = 20; y < 1024; y += 44) flower(x + 23, y, 13, relief ? "#eee" : leaf, thread);
  });
  const map = new CanvasTexture(canvas);
  if (!relief) map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};

const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);

// The cloth with rows of fringe on it. `shape(line)` lays it along seven points of the back.
const createCloth = (skin, low, spirit) => {
  const across = ROUND + 1, count = (LONG + 1) * across;
  const at = new Float32Array(count * 3), normals = new Float32Array(count * 3), uv = new Float32Array(count * 2), index = [];
  for (let i = 0; i <= LONG; i += 1) {
    for (let j = 0; j <= ROUND; j += 1) {
      uv.set([j / ROUND, 1 - i / LONG], (i * across + j) * 2);
      if (i < LONG && j < ROUND) {
        const a = i * across + j;
        index.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(at, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const cloth = new Mesh(geometry, spirit ? spirit("cloth") : new MeshStandardMaterial({ map: paintCloth(skin), bumpMap: low ? null : paintCloth(skin, true), bumpScale: 1.6, roughness: 0.4, metalness: 0.18, side: DoubleSide }));

  // Tufts: rings round the back, and a skirt along both hems.
  const tufts = [];
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const ring = low ? 60 : 130;
  [2, 8, 14, 20, 25].forEach((row) => {
    for (let k = 0; k < ring; k += 1) tufts.push({ i: row, j: random() * ROUND, long: 0.075 + random() * 0.03, along: random() * 0.03 });
    for (let k = 0; k < ring * 0.6; k += 1) tufts.push({ i: row + 0.45, j: random() * ROUND, long: 0.1 + random() * 0.035, along: 0, dyed: true });
  });
  const hem = low ? 90 : 210;
  [0, ROUND].forEach((j) => {
    for (let k = 0; k < hem; k += 1) tufts.push({ i: random() * LONG, j, long: 0.15 + random() * 0.06, along: 0, hem: true });
    for (let k = 0; k < hem * 0.6; k += 1) tufts.push({ i: random() * LONG, j, long: 0.21 + random() * 0.07, along: 0, hem: true, dyed: true });
  });
  const ROWS = 4, per = ROWS * 2;
  const fAt = new Float32Array(tufts.length * per * 3), fNormals = new Float32Array(tufts.length * per * 3), fColours = new Float32Array(tufts.length * per * 3), lights = new Float32Array(tufts.length * per), fIndex = [];
  tufts.forEach((tuft, n) => {
    tuft.row = Math.min(LONG - 1, Math.floor(tuft.i));
    tuft.col = Math.min(ROUND - 1, Math.floor(tuft.j));
    tuft.lean = (random() - 0.5) * 0.9;
    for (let r = 0; r < ROWS; r += 1) {
      const light = (0.5 + 0.5 * Math.min(1, (r / (ROWS - 1)) * 1.4)) * (0.88 + random() * 0.12);
      for (let s = 0; s < 2; s += 1) lights[n * per + r * 2 + s] = light;
      if (r < ROWS - 1) {
        const a = n * per + r * 2;
        fIndex.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
  });
  const dye = ({ fur, second }) => {
    const [plain, dyed] = [new Color(fur), new Color(second)];
    lights.forEach((light, k) => {
      const { r, g, b } = tufts[Math.floor(k / per)].dyed ? dyed : plain;
      fColours.set([r * light, g * light, b * light], k * 3);
    });
  };
  dye(skin);
  const fringe = new BufferGeometry();
  fringe.setAttribute("position", new BufferAttribute(fAt, 3));
  fringe.setAttribute("normal", new BufferAttribute(fNormals, 3));
  fringe.setAttribute("color", new BufferAttribute(fColours, 3));
  fringe.setIndex(fIndex);
  const fur = new Mesh(fringe, spirit ? spirit("tuft") : makeFur(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
  [cloth, fur].forEach((mesh) => { mesh.frustumCulled = false; mesh.castShadow = !low; mesh.receiveShadow = !low; });

  const WIDTHS = [0.96, 1.02, 0.98, 1, 1, 0.94, 0.62]; // of the back, from the neck to the tail
  const shape = (line, sway, time) => {
    const last = line.length - 1;
    for (let i = 0; i <= LONG; i += 1) {
      const u = (i / LONG) * last, k = Math.min(last - 1, Math.floor(u)), t = u - k;
      const [p0, p1, p2, p3] = [line[Math.max(0, k - 1)], line[k], line[k + 1], line[Math.min(last, k + 2)]];
      const y = catmull(p0[0], p1[0], p2[0], p3[0], t), z = catmull(p0[1], p1[1], p2[1], p3[1], t);
      const y2 = catmull(p0[0], p1[0], p2[0], p3[0], Math.min(1, t + 0.02)), z2 = catmull(p0[1], p1[1], p2[1], p3[1], Math.min(1, t + 0.02));
      const y0 = catmull(p0[0], p1[0], p2[0], p3[0], Math.max(0, t - 0.02)), z0 = catmull(p0[1], p1[1], p2[1], p3[1], Math.max(0, t - 0.02));
      const size = Math.hypot(y2 - y0, z2 - z0) || 1;
      const ty = (y2 - y0) / size, tz = (z2 - z0) / size; // towards the tail
      const ny = -tz, nz = ty; // up from the back
      const wide = 0.31 * lerp(WIDTHS[k], WIDTHS[k + 1], t), high = wide * 0.78;
      const side = sway * Math.sin((i / LONG) * Math.PI) + 0.012 * Math.sin(time * 3 + i * 0.5);
      for (let j = 0; j <= ROUND; j += 1) {
        const a = ((j / ROUND) * 2 - 1) * HALF_TURN;
        const hang = Math.max(0, Math.abs(a) - 1.25); // below the widest place it falls straight down
        const fold = hang * 0.035 * Math.sin(i * 1.25 + (j ? 1.5 : 0) + time * 1.6);
        const across_ = Math.sin(clamp(a, -1.45, 1.45)) * (wide + fold);
        const up = (Math.cos(Math.min(Math.abs(a), 1.45)) - 0.55) * high;
        const at3 = (i * across + j) * 3;
        at[at3] = side + across_;
        at[at3 + 1] = y + ny * up - hang * 0.34;
        at[at3 + 2] = z + nz * up;
        const nx = Math.sin(clamp(a, -1.5, 1.5)), nu = Math.cos(clamp(a, -1.5, 1.5));
        normals[at3] = nx;
        normals[at3 + 1] = ny * nu;
        normals[at3 + 2] = nz * nu + 0.35 * hang * Math.cos(i * 1.25 + (j ? 1.5 : 0) + time * 1.6);
      }
    }
    geometry.attributes.position.needsUpdate = geometry.attributes.normal.needsUpdate = true;

    tufts.forEach(({ i, j, row, col, long, lean, hem: isHem }, n) => {
      const a = (row * across + col) * 3, b = a + 3, c = a + across * 3;
      const s = j - col, t = i - row;
      const px = at[a] + (at[b] - at[a]) * s + (at[c] - at[a]) * t, py = at[a + 1] + (at[b + 1] - at[a + 1]) * s + (at[c + 1] - at[a + 1]) * t, pz = at[a + 2] + (at[b + 2] - at[a + 2]) * s + (at[c + 2] - at[a + 2]) * t;
      const g = s > 0.5 ? b : a;
      const nx = normals[g], ny = normals[g + 1], nz = normals[g + 2];
      let tx = at[c] - at[a], ty = at[c + 1] - at[a + 1], tz = at[c + 2] - at[a + 2];
      const size = Math.hypot(tx, ty, tz) || 1;
      [tx, ty, tz] = [tx / size, ty / size, tz / size];
      // The rings lie back over the cloth, the hems hang.
      const wind = 0.12 * Math.sin(time * 4 + n);
      for (let r = 0; r < ROWS; r += 1) {
        const q = r / (ROWS - 1), out = isHem ? 0.006 + 0.03 * q : 0.004 + 0.036 * Math.sin(q * 2.4), down = isHem ? q * long : q * q * 0.03;
        const back = isHem ? q * (lean * 0.06 + wind * 0.2) : q * long;
        const cx = px + nx * out + tx * back, cy = py + ny * out + ty * back - down, cz = pz + nz * out + tz * back;
        const w = 0.011 * (1 - q * q) + 0.0008;
        // across the tuft: round the back for the rings, along the hem for the skirt
        const [wx, wy, wz] = isHem ? [0, ty * w, tz * w] : [(ny * tz - nz * ty) * w, (nz * tx - nx * tz) * w + lean * w * 0.6, (nx * ty - ny * tx) * w];
        const o = (n * per + r * 2) * 3;
        fAt[o] = cx - wx; fAt[o + 1] = cy - wy; fAt[o + 2] = cz - wz;
        fAt[o + 3] = cx + wx; fAt[o + 4] = cy + wy; fAt[o + 5] = cz + wz;
        for (let h = 0; h < 6; h += 3) { fNormals[o + h] = nx; fNormals[o + h + 1] = ny + 0.25; fNormals[o + h + 2] = nz; }
      }
    });
    fringe.attributes.position.needsUpdate = fringe.attributes.normal.needsUpdate = true;
  };
  return { parts: [cloth, fur], shape, recolour: (next) => {
    cloth.material.map.dispose();
    cloth.material.map = paintCloth(next);
    cloth.material.bumpMap?.dispose();
    if (cloth.material.bumpMap) cloth.material.bumpMap = paintCloth(next, true);
    dye(next);
    fringe.attributes.color.needsUpdate = true;
  } };
};

/** `spirit(kind)` gives other materials for all of it: a lion made of light, which has no skin to change. */
export const createLion = (model, { skin = "red", low = false, spirit } = {}) => {
  const root = new Group(), tinted = {};
  const part = (name) => {
    const one = model.getObjectByName(name).clone();
    one.position.set(0, 0, 0);
    one.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.castShadow = !low;
      mesh.receiveShadow = !low;
      const { name: kind } = mesh.material;
      if (!tinted[kind]) {
        tinted[kind] = spirit ? spirit(kind) : mesh.material.clone();
        if (kind === "fur" && !spirit) makeFur(tinted[kind]);
      }
      mesh.material = tinted[kind];
    });
    return one;
  };
  const joint = (x, y, z, ...children) => {
    const one = new Group();
    one.position.set(x, y, z);
    if (children.length) one.add(...children);
    return one;
  };

  // The head. Its own origin is under the skull, so it turns round the neck.
  const jaw = joint(0, 0.05, -0.02, part("jaw"));
  const lids = joint(0, 0.325, 0.315, part("lid"));
  const ears = [1, -1].map((side) => {
    const ear = joint(0.315 * side, 0.44, -0.03, part("ear"));
    ear.scale.x = side;
    return ear;
  });
  const pompoms = [1, -1].map((side) => joint(0.13 * side, 0.6, 0.16, part("pompom")));
  const head = joint(0, 0, 0, part("head"), jaw, lids, ...ears, ...pompoms);
  head.scale.setScalar(HEAD_SIZE);
  const tail = joint(0, 0, 0, part("tail"));
  const legs = [["rear", 1], ["rear", -1], ["front", 1], ["front", -1]].map(([end, side]) => {
    const shin = joint(0, -BONE, 0, part("shin")), thigh = joint(0, 0, 0, part("thigh"), shin);
    root.add(thigh);
    return { end, side, thigh, shin };
  });
  const cloth = createCloth(SKINS[skin], low, spirit);
  root.add(head, tail, ...cloth.parts);

  const recolour = (name) => {
    const { main, second, third, fur } = SKINS[name];
    tinted.main.color.set(main);
    tinted.second.color.set(second);
    tinted.third.color.set(third);
    tinted.fur.color.set(fur);
  };
  if (!spirit) recolour(skin);

  // What it is doing now, and what follows behind it.
  const now = JSON.parse(JSON.stringify(POSES.stand));
  let goal = POSES.stand, speed = 10, how = {};
  const loose = { sway: 0, swayBy: 0, drop: 0, dropBy: 0, tilt: 0, tiltBy: 0 };
  let last = null, blinkAt = 2;

  const approach = (a, b, dt) => Object.keys(b).forEach((key) => {
    if (Array.isArray(b[key])) b[key].forEach((v, i) => { a[key][i] = damp(a[key][i], v, speed, dt); });
    else a[key] = damp(a[key], b[key], speed, dt);
  });

  const bendLeg = ({ end, side, thigh, shin }, lift) => {
    const [hy, hz] = now[end];
    const [fy, fz] = now[`${end}Foot`];
    const x = end === "rear" ? 0.13 : 0.15;
    thigh.position.set(x * side, hy, hz);
    const dy = fy + lift + 0.03 - hy, dz = fz + side * (how.scatter || 0) - hz;
    const far = clamp(Math.hypot(dy, dz), 0.12, BONE * 2 - 0.005);
    const knee = Math.acos(clamp((2 * BONE * BONE - far * far) / (2 * BONE * BONE), -1, 1));
    const aim = Math.atan2(dz, -dy); // 0 is straight down, positive forward
    thigh.rotation.x = -(aim + (Math.PI - knee) / 2);
    shin.rotation.x = Math.PI - knee;
    // the foot stays flat only as far as the trousers allow; a little roll reads as weight
  };

  return {
    root,
    head,
    recolour: (name) => {
      recolour(name);
      cloth.recolour(SKINS[name]);
    },
    // `quick` is how fast it gets there, `scatter` moves the feet apart, `shake` trembles, `gape` holds the jaw.
    pose: (name, { quick = 11, ...rest } = {}) => {
      goal = POSES[name];
      speed = quick;
      how = rest;
    },
    update: (dt, time, { beat = 0, rise = 0 } = {}) => {
      approach(now, goal, dt);
      // Cloth and tail come after the rest: a spring each for sideways, downwards and tilt.
      const { x, y } = root.position, turn = root.rotation.z;
      const vx = last ? (x - last.x) / Math.max(dt, 1e-3) : 0, vy = last ? (y - last.y) / Math.max(dt, 1e-3) : 0;
      last = { x, y };
      const pull = (value, by, aim) => {
        loose[by] += ((aim - loose[value]) * 120 - loose[by] * 11) * Math.min(dt, 0.04);
        loose[value] += loose[by] * Math.min(dt, 0.04);
      };
      pull("sway", "swayBy", clamp(-vx * 0.05, -0.2, 0.2));
      pull("drop", "dropBy", clamp(-vy * 0.03, -0.22, 0.22));
      pull("tilt", "tiltBy", clamp(rise * 0.3 + turn, -0.6, 0.6));

      const shake = (how.shake || 0) * Math.sin(time * 70) * 0.012;
      const breath = 0.012 * Math.sin(time * 2.6);
      const [hy, hz, tilt] = now.head;
      const nod = beat * (how.still ? 0 : 0.07);
      head.position.set(shake + loose.sway * -0.5, hy + breath - nod - loose.drop * 0.25, hz + 0.02);
      head.rotation.set(tilt + nod * 1.6 + loose.drop * 0.7, 0.09 * Math.sin(time * 1.3) * (how.still ? 0 : 1) + (how.look || 0), 0.05 * Math.sin(time * 1.9) * (how.still ? 0 : 1));
      jaw.rotation.x = 0.62 * clamp(how.gape ?? now.jaw + 0.12 * Math.sin(time * 5.2) * now.jaw + nod, 0, 1);
      if (time > blinkAt + 0.16) blinkAt = time + 1.4 + ((time * 7919) % 2.6);
      const wink = time > blinkAt ? Math.sin(((time - blinkAt) / 0.16) * Math.PI) : 0;
      lids.rotation.x = lerp(-1.25, 0.72, clamp(Math.max(now.lid, wink), 0, 1));
      ears.forEach((ear, i) => {
        const side = i ? -1 : 1;
        ear.rotation.z = side * (now.ears * 0.6 + loose.drop * 1.4 + 0.12 * Math.sin(time * 6 + i));
        ear.rotation.y = side * (0.35 + 0.1 * Math.sin(time * 4.4 + i * 2));
      });
      pompoms.forEach((one, i) => { one.rotation.set(0.5 - loose.drop * 2.4 + 0.1 * Math.sin(time * 8 + i), 0, (i ? 1 : -1) * 0.22 + loose.sway * 2); });

      const step = how.dance ? Math.max(0, Math.sin(time * how.dance)) * 0.1 : 0;
      const other = how.dance ? Math.max(0, -Math.sin(time * how.dance)) * 0.1 : 0;
      legs.forEach((leg) => bendLeg(leg, (leg.end === "rear") === (leg.side > 0) ? step : other));

      // neck, shoulders, the middle, hips, tail: (y, z)
      const [ry, rz] = now.rear, [fy, fz] = now.front;
      const mid = [(ry + fy) / 2 + now.arch + 0.16 - loose.drop * 0.8 + breath, (rz + fz) / 2];
      const neck = [hy + 0.3 * HEAD_SIZE + 0.05 * Math.sin(-tilt), hz - 0.06];
      const line = [neck, [lerp(neck[0], fy + 0.26, 0.42), Math.min(neck[1] - 0.2, lerp(neck[1], fz, 0.62))], [lerp(fy + 0.24, mid[0], 0.45), lerp(fz, mid[1], 0.45)], mid, [lerp(ry + 0.2, mid[0], 0.4), lerp(rz, mid[1], 0.45)], [ry + 0.17, rz - 0.08], [ry - 0.02 - loose.drop * 0.3, rz - 0.24]];
      cloth.shape(line, loose.sway + shake * 1.5, time);
      tail.position.set(loose.sway * 0.6, ry + 0.16, rz - 0.2);
      tail.rotation.set(0.25 + loose.drop * 1.6, 0, 0.35 * Math.sin(time * 7) * (how.still ? 0.3 : 1));
    },
    // The middle of the open mouth, in the world.
    mouth: (to = new Vector3()) => head.localToWorld(to.set(0, 0.05, 0.42)),
    dispose: () => {
      cloth.parts.forEach(({ geometry, material }) => {
        geometry.dispose();
        material.map?.dispose();
        material.bumpMap?.dispose();
        material.dispose();
      });
      Object.values(tinted).forEach((material) => material.dispose());
    },
  };
};
