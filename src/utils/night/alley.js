// The wet alley in front of the shop and the doorway the player looks through. Everything here
// stands still or loops by itself; the visitors are in figures.js, the story in stage.js.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group,
  LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Sprite, SpriteMaterial,
  SRGBColorSpace, TubeGeometry, Vector2, Vector3,
} from "three";

export const DOOR = { z: -1.9, width: 2.3, height: 2.55 };
const FAR = -19;
const SIDE = 1.95; // from the middle to each wall

// The same "random" picture every time.
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const texture = (width, height, paint) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};

const blot = (c, x, y, r, colour) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, colour.replace(/[\d.]+\)$/, "0)"));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};

const glowMap = () => texture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.42)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});

const sign = (width, height, paint) => new MeshBasicMaterial({ map: texture(width, height, paint), transparent: true, toneMapped: false });

const neon = (words, colour, size) => sign(512, 256, (c, w, h) => {
  c.font = `800 ${size}px "Bricolage Grotesque Variable", "Be Vietnam Pro", sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  words.forEach((word, i) => {
    const y = (h * (i + 1)) / (words.length + 1) + (words.length > 1 ? (i ? 14 : -14) : 0);
    c.shadowColor = colour;
    c.shadowBlur = 34;
    c.strokeStyle = colour;
    c.lineWidth = 9;
    c.strokeText(word, w / 2, y);
    c.shadowBlur = 0;
    c.strokeStyle = "#fff6ee";
    c.lineWidth = 2.5;
    c.strokeText(word, w / 2, y);
  });
});

const mesh = (geometry, material, x = 0, y = 0, z = 0, ry = 0) => {
  const one = new Mesh(geometry, material);
  one.position.set(x, y, z);
  one.rotation.y = ry;
  return one;
};

const paint = (color, roughness = 0.85, extra) => new MeshStandardMaterial({ color, roughness, ...extra });

// The same material shining a little in its own colours, for what the lamps do not reach.
const inOwnColours = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= diffuseColor.rgb;");
};
export const selfLit = (material, tint, power) => {
  const one = material.clone();
  one.emissive.set(tint);
  one.emissiveIntensity = power;
  one.onBeforeCompile = inOwnColours;
  return one;
};

const cable = (points, material) => {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  return new Mesh(new TubeGeometry(curve, 20, 0.012, 5), material);
};

// Where the things from street.glb stand. What hangs on a wall was made for the left one.
const LEFT = { x: -SIDE, turn: 0 };
const RIGHT = { x: SIDE, turn: Math.PI };
const PROPS = [
  ...["plant_snake", "plant_monstera", "plant_palm", "plant_vine", "stool_red", "stool_blue", "stool_far", "cat", "moped", "crates",
    "umbrellas", "lucky_cat", "shelf", "lantern_amber", "lantern_red", "lantern_jade"].map((name) => ({ name })),
  { name: "plant_snake", at: [1.6, 0, -10.6], turn: 2 },
  { name: "plant_palm", at: [-1.6, 0, -12.2], turn: 1 },
  { name: "window", ...LEFT, y: 2.75, z: -5.6 },
  { name: "window", ...LEFT, y: 2.75, z: -8.2 },
  { name: "window", ...LEFT, y: 2.8, z: -13.6 },
  { name: "window", ...RIGHT, y: 2.85, z: -4.1 },
  { name: "window", ...RIGHT, y: 2.6, z: -11.9 },
  { name: "cooler", ...RIGHT, y: 2.3, z: -8.9 },
  { name: "meters", ...RIGHT, y: 1.75, z: -7.75 },
  { name: "drain", ...LEFT, y: 0, z: -4.3 },
  { name: "drain", ...RIGHT, y: 0, z: -10.3 },
  { name: "awning_red", ...RIGHT, y: 2.3, z: -6.35 },
  { name: "awning_green", ...LEFT, y: 2.3, z: -10.6 },
];

// Everything of one material becomes one mesh, so the whole street is a handful of drawing calls.
const gather = (street, materials) => {
  const lists = {};
  const point = new Vector3(), turn = new Matrix4(), matrix = new Matrix4();
  PROPS.forEach(({ name, at, turn: angle = 0, x, y, z }) => {
    const node = street.getObjectByName(name);
    const home = at || (x === undefined ? node.position.toArray() : [x, y, z]);
    turn.makeRotationY(angle);
    matrix.copy(turn).scale(node.scale).setPosition(...home);
    node.traverse(({ isMesh, geometry, material }) => {
      if (!isMesh) return;
      const list = (lists[material.name] ||= { position: [], normal: [], color: [], index: [] });
      const { position, normal, color } = geometry.attributes;
      const first = list.position.length / 3;
      for (let i = 0; i < position.count; i += 1) {
        list.position.push(...point.fromBufferAttribute(position, i).applyMatrix4(matrix));
        list.normal.push(...point.fromBufferAttribute(normal, i).applyMatrix4(turn));
        list.color.push(color.getX(i), color.getY(i), color.getZ(i));
      }
      for (let i = 0; i < geometry.index.count; i += 1) list.index.push(geometry.index.getX(i) + first);
    });
  });
  return Object.entries(lists).map(([name, { index, ...lines }]) => {
    const geometry = new BufferGeometry();
    Object.entries(lines).forEach(([key, line]) => geometry.setAttribute(key, new Float32BufferAttribute(line, 3)));
    geometry.setIndex(index);
    const one = new Mesh(geometry, materials[name]);
    one.name = name;
    return one;
  });
};

// Behind the bars: a drawn curtain with a lamp on, or a dark room.
const pane = (lit) => texture(128, 144, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, lit || "#0e171a");
  g.addColorStop(1, lit ? "#3a1f0c" : "#070b0d");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  if (!lit) return;
  blot(c, w * 0.62, h * 0.3, 60, "rgba(255,236,190,0.75)");
  for (let x = 0; x < w; x += 9) {
    c.fillStyle = `rgba(60,24,8,${x < w * 0.3 || x > w * 0.74 ? 0.6 : 0.12})`;
    c.fillRect(x, 0, 4, h);
  }
  // Somebody's plant on the sill.
  c.fillStyle = "rgba(20,10,5,0.9)";
  c.fillRect(w * 0.42, h * 0.84, 20, h * 0.16);
  for (let i = -4; i < 5; i += 1) {
    c.save();
    c.translate(w * 0.42 + 10, h * 0.86);
    c.rotate(i * 0.24);
    c.fillRect(-2, -34 + Math.abs(i) * 3, 4, 34);
    c.restore();
  }
});

// A place that is still open, seen at a sharp angle from the shop.
const front = (tone, seed) => texture(256, 320, (c, w, h) => {
  const roll = dice(seed);
  c.fillStyle = "#1a120c";
  c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, tone);
  g.addColorStop(1, "#2a1408");
  c.fillStyle = g;
  c.fillRect(14, 12, w - 28, h - 12);
  blot(c, w * 0.5, 60, 120, "rgba(255,232,180,0.7)");
  for (const y of [96, 142, 188]) {
    c.fillStyle = "rgba(40,20,10,0.85)";
    c.fillRect(24, y, w - 48, 6);
    for (let x = 30; x < w - 40; x += 11 + roll() * 9) {
      const tall = 14 + roll() * 20;
      c.fillStyle = `hsla(${roll() * 60 + (roll() < 0.3 ? 120 : 5)},45%,${22 + roll() * 26}%,0.95)`;
      c.fillRect(x, y - tall, 8 + roll() * 5, tall);
    }
  }
  c.fillStyle = "#241208";
  c.fillRect(24, 222, w - 48, h - 222);
  c.fillStyle = "rgba(255,210,140,0.35)";
  c.fillRect(24, 220, w - 48, 5);
});

// Rain is one drawing call; the falling happens on the graphics card.
const createRain = (count) => {
  const roll = dice(77);
  const at = [], tail = [], speed = [];
  for (let i = 0; i < count; i += 1) {
    const x = (roll() - 0.5) * 3.8, y = roll() * 6, z = DOOR.z - 0.35 - roll() * 13, v = 7 + roll() * 3;
    for (const end of [0, 1]) {
      at.push(x, y, z);
      tail.push(end);
      speed.push(v);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(at, 3));
  geometry.setAttribute("tail", new Float32BufferAttribute(tail, 1));
  geometry.setAttribute("speed", new Float32BufferAttribute(speed, 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { time: { value: 0 }, light: { value: 1 } },
    vertexShader: `
      attribute float tail; attribute float speed; uniform float time; varying float fade;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - time * speed, 6.0) + tail * 0.24;
        p.x += tail * 0.012;
        fade = (1.0 - tail) * smoothstep(-15.0, -4.0, p.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: "uniform float light; varying float fade; void main() { gl_FragColor = vec4(vec3(0.62, 0.72, 0.8) * light, fade * 0.42); }",
  });
  const rain = new LineSegments(geometry, material);
  rain.frustumCulled = false;
  return rain;
};

// What the camera sees of the shop itself: the wall round the door and the notice.
const createShop = ({ wood }) => {
  const shop = new Group();
  const { width, height, z } = DOOR;
  const wall = paint("#6fb598", 0.6, { map: wood }); // painted boards
  const trim = paint("#8f8b78", 0.45, { map: wood });
  const board = (w, h, d, material, x, y, upright = false) => {
    const box = new BoxGeometry(w, h, d);
    const { uv } = box.attributes;
    for (let i = 0; i < uv.count; i += 1) {
      const [a, b] = [(uv.getX(i) * w) / 1.7, (uv.getY(i) * h) / 1.7];
      uv.setXY(i, upright ? b : a, upright ? a : b);
    }
    return mesh(box, material, x, y, z);
  };
  const t = 0.24;
  const floor = new PlaneGeometry(8, 3).rotateX(-Math.PI / 2);
  for (let i = 0, { uv } = floor.attributes; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 1.9);
  shop.add(
    board(5, 3, t, wall, 0, height + 1.5),
    board(4, height, t, wall, -(width / 2 + 2), height / 2),
    board(4, height, t, wall, width / 2 + 2, height / 2),
    board(width + 0.4, 0.19, t + 0.1, trim, 0, height + 0.06),
    board(0.17, height, t + 0.1, trim, -(width / 2 + 0.07), height / 2, true),
    board(0.17, height, t + 0.1, trim, width / 2 + 0.07, height / 2, true),
    board(width + 0.1, 0.035, t + 0.16, trim, 0, 0.012),
    mesh(floor, paint("#8a8070", 0.42, { map: wood }), 0, 0.004, z + 1.5)
  );
  const notice = sign(256, 320, (c, w, h) => {
    c.fillStyle = "#e9dfc6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#b3261e";
    c.font = `800 118px "Bricolage Grotesque Variable", sans-serif`;
    c.textAlign = "center";
    c.fillText("18+", w / 2, 142);
    c.fillStyle = "#2a1d14";
    c.font = `600 27px "Be Vietnam Pro", sans-serif`;
    ["Không bán cho", "người chưa đủ", "18 tuổi"].forEach((line, i) => c.fillText(line, w / 2, 204 + i * 36));
  });
  notice.color = new Color("#8d8371"); // lit like the room, not like a lamp
  shop.add(mesh(new BoxGeometry(0.47, 0.575, 0.024), trim, width / 2 + 0.47, 1.62, z + t / 2 + 0.008));
  shop.add(mesh(new PlaneGeometry(0.42, 0.525), notice, width / 2 + 0.47, 1.62, z + t / 2 + 0.022));

  return shop;
};

const createShutter = () => {
  const { width, height, z } = DOOR;
  const geometry = new PlaneGeometry(width + 0.1, height, 1, 168);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) position.setZ(i, 0.017 * Math.sin(position.getY(i) * 58));
  geometry.computeVertexNormals();
  const map = texture(512, 512, (c, w, h) => {
    const roll = dice(41);
    c.fillStyle = "#7f8b88";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i += 1) blot(c, roll() * w, roll() * h, 8 + roll() * 60, roll() < 0.45 ? "rgba(110,54,24,0.28)" : "rgba(14,22,20,0.22)");
    c.globalAlpha = 0.55;
    c.fillStyle = "#1a2422";
    c.font = `700 26px "Be Vietnam Pro", sans-serif`;
    c.fillText("KHOAN CẮT BÊ TÔNG", 34, 352);
    c.fillText("09xx 000 000", 34, 384);
  });
  const door = new Group();
  const sheet = mesh(geometry, new MeshStandardMaterial({ map, metalness: 0.45, roughness: 0.48, side: DoubleSide }), 0, height / 2);
  const bar = mesh(new BoxGeometry(width + 0.1, 0.09, 0.07), paint("#2b3230", 0.5, { metalness: 0.6 }), 0, 0.045);
  door.add(sheet, bar);
  door.position.z = z - 0.05;
  return door;
};

export const createAlley = ({ street, maps, low }) => {
  const roll = dice(2027);
  const world = new Group();
  const still = new Group(); // copied upside down under the ground, for the puddles
  const deep = DOOR.z - FAR;
  const middle = DOOR.z - deep / 2;
  const wall = (tint, side, shift) => {
    const plane = new PlaneGeometry(deep, 5.6);
    for (let i = 0, { uv } = plane.attributes; i < uv.count; i += 1) uv.setX(i, uv.getX(i) * 2 + shift);
    const material = paint(tint, 1, { map: maps.wall, roughnessMap: maps.wallGloss, ...(!low && { normalMap: maps.wallBumps }) });
    return mesh(plane, material, side * SIDE, 2.8, middle, (-side * Math.PI) / 2);
  };
  still.add(wall("#a9c4ae", -1, 0.12), wall("#d6b98c", 1, 0.55));

  const vivid = { vertexColors: true };
  const paper = new MeshBasicMaterial({ ...vivid, toneMapped: false });
  const materials = {
    matte: paint("#ffffff", 0.86, vivid), gloss: paint("#ffffff", 0.28, vivid), metal: paint("#ffffff", 0.36, { ...vivid, metalness: 0.75 }),
    leaf: paint("#ffffff", 0.42, { ...vivid, side: DoubleSide }), canvas: paint("#ffffff", 0.92, { ...vivid, side: DoubleSide }), lit: paper,
  };
  const props = gather(street, materials);
  props.forEach((one) => {
    if (one.name === "lit") return;
    one.castShadow = !low;
    one.receiveShadow = !low;
  });
  still.add(...props);

  const amber = pane("#d08a34"), green = pane("#8d9a52"), dark = pane();
  const glass = (map, side, y, z) => mesh(new PlaneGeometry(0.9, 1.06), new MeshBasicMaterial({ map }), side * (SIDE - 0.012), y, z, (-side * Math.PI) / 2);
  still.add(glass(dark, -1, 2.75, -5.6), glass(amber, -1, 2.75, -8.2), glass(green, -1, 2.8, -13.6), glass(amber, 1, 2.85, -4.1), glass(dark, 1, 2.6, -11.9));
  const open = (map, side, z) => mesh(new PlaneGeometry(1.35, 1.95), new MeshBasicMaterial({ map }), side * (SIDE - 0.015), 0.98, z, (-side * Math.PI) / 2);
  still.add(open(front("#c8752f", 31), 1, -6.35), open(front("#4f8f74", 57), -1, -10.6));

  const coffee = neon(["CÀ PHÊ"], "#ff3d6e", 108);
  const noodles = neon(["PHỞ", "ĐÊM"], "#35e0c0", 96);
  const signs = [mesh(new PlaneGeometry(1.5, 0.75), coffee, SIDE - 0.86, 2.78, -6.4, -0.22), mesh(new PlaneGeometry(1.7, 0.85), noodles, -SIDE + 0.95, 2.82, -10.6, 0.2)];
  still.add(...signs);

  world.add(still);
  const wire = paint("#0c0f10");
  for (let i = 0; i < 7; i += 1) {
    const y = 3.5 + roll() * 0.9, z = -3.4 - i * 1.7;
    world.add(cable([[-SIDE, y + 0.2, z], [0, y - 0.35 - roll() * 0.3, z - 0.6], [SIDE, y + roll() * 0.4, z - 1.3]], wire));
  }
  const lanterns = [[0.62, 3.32, -5.7], [-0.72, 3.385, -7.4], [0.25, 3.535, -9.9]];
  lanterns.forEach(([x, y, z]) => world.add(cable([[-SIDE, y + 0.32, z + 0.1], [x, y, z], [SIDE, y + 0.3, z - 0.1]], wire)));

  // The world in the puddles. On a weak device only what shines is worth a second look.
  const mirror = still.clone();
  if (low) mirror.children.filter(({ name }) => name && name !== "lit").forEach((one) => mirror.remove(one));
  mirror.traverse((one) => { if (one.material?.isMeshStandardMaterial) one.material = selfLit(one.material, "#7f98a3", 0.22); });
  mirror.scale.y = -1;
  world.add(mirror);

  maps.ground.repeat.set(1, 2);
  maps.groundWater.repeat.set(1, 2);
  maps.groundBumps?.repeat.set(1, 2);
  const ground = mesh(
    new PlaneGeometry(SIDE * 2, deep).rotateX(-Math.PI / 2),
    paint("#ffffff", 0.85, {
      map: maps.ground, alphaMap: maps.groundWater, roughnessMap: maps.groundWater, transparent: true, metalness: 0,
      ...(!low && { normalMap: maps.groundBumps, normalScale: new Vector2(0.9, 0.9) }),
    }),
    0, 0, middle
  );
  ground.renderOrder = 1;
  ground.receiveShadow = !low;
  world.add(ground);

  // Light that hangs in the wet air.
  const soft = glowMap();
  const halo = (color, size, x, y, z, opacity) => {
    const sprite = new Sprite(new SpriteMaterial({ map: soft, color, blending: AdditiveBlending, transparent: true, opacity, depthWrite: false, fog: false }));
    sprite.position.set(x, y, z);
    sprite.scale.set(...size, 1);
    sprite.userData.opacity = opacity;
    world.add(sprite);
    return sprite;
  };
  const lampHalos = [halo("#ffd9a0", [2.2, 2.2], -1.05, 3.45, -9, 0.75), halo("#ffcf8a", [1.7, 1.7], 1.05, 3.3, -4.9, 0.6)];
  const streetHalos = [halo("#5f8fa8", [6.5, 5], 0, 1.7, FAR + 1.6, 0.6), halo("#ff3d6e", [2.6, 1.7], SIDE - 0.86, 2.72, -6.45, 0.24), halo("#35e0c0", [2.8, 1.9], -SIDE + 0.95, 2.75, -10.65, 0.22)];
  // The same lights drawn out on the wet ground.
  const streaks = [halo("#ffcf8a", [0.9, 3.4], 0.7, -1.5, -5.4, 0.28), halo("#ff3d6e", [0.8, 3.6], 1.35, -1.7, -7, 0.3), halo("#5f8fa8", [2.4, 3.6], 0, -1.3, FAR + 3, 0.4)];
  streaks.forEach((one) => { one.renderOrder = 0; });
  halo("#ff9a2e", [0.95, 0.95], 0.62, 3, -5.65, 0.34);
  halo("#ff4a2a", [1, 0.95], -0.72, 3.08, -7.35, 0.36);
  halo("#46c98a", [0.9, 1], 0.25, 3.2, -9.85, 0.26);
  const bulb = new MeshBasicMaterial({ ...vivid, toneMapped: false });
  for (const name of ["lamp_near", "lamp_far"]) {
    const lamp = street.getObjectByName(name).clone();
    lamp.traverse((one) => { if (one.isMesh) one.material = one.material.name === "lit" ? bulb : materials[one.material.name]; });
    world.add(lamp);
  }
  const bell = new Group();
  const brass = street.getObjectByName("bell").clone();
  bell.position.copy(brass.position).y += 0.1;
  brass.position.set(0, -0.1, 0);
  brass.traverse((one) => { if (one.isMesh) one.material = materials[one.material.name]; });
  bell.add(brass);
  world.add(bell);

  const rain = createRain(low ? 260 : 620);
  world.add(rain, createShop({ wood: maps.wood }));
  const shutter = createShutter();
  world.add(shutter);

  return {
    world, shutter, rain, bell,
    // `power` 0 to 1 for the lamps, `hum` for the neon signs.
    light: (power, hum) => {
      lampHalos.forEach((one) => { one.material.opacity = one.userData.opacity * power; });
      streaks[0].material.opacity = streaks[0].userData.opacity * power;
      bulb.color.setScalar(0.1 + power * 0.9);
      coffee.opacity = 0.35 + hum * 0.65;
      streetHalos[1].material.opacity = streetHalos[1].userData.opacity * hum;
      streaks[1].material.opacity = streaks[1].userData.opacity * hum;
      rain.material.uniforms.light.value = 0.55 + power * 0.45;
    },
  };
};
