// Draws one moment of the climb: the posts, the lion, the envelopes, the mark that shows where a jump
// would end, and the camera behind it all. Everything it knows comes from the game object of engine.js,
// the clock and the events it is told about. Nothing here changes the rules.
import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  FogExp2, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry,
  PointLight, Points, PointsMaterial, RingGeometry, SRGBColorSpace, Scene, TorusGeometry, Vector3, Vector4, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { besideWay, forward, layCourse, rightOf } from "./course";
import { createEffects } from "./effects";
import {
  BEAT, CLIMB_TICKS, FALL_TICKS, JUMPS, LEAD_BEATS, PLUCKS, PLUCK_OK, STAGES, STRETCH, createClimb, driftAt, envelopeTick, flightTicks, reachAt, sinkLeft, stageOf, targetOf, wouldHit,
} from "./engine";
import { createExtras } from "./extras";
import { createLion } from "./figure";
import { createGhost } from "./ghost";
import { createMaterials, loadSheets } from "./surfaces";
import { createWorld } from "./world";

const { clamp, damp, lerp } = MathUtils;
const WATER = -0.42;
const AHEAD = 7; // how many posts are drawn in front of the lion
const FONT = '"Bricolage Grotesque Variable", "Be Vietnam Pro", sans-serif';
const RIM = { plain: "#ffd9a0", hard: "#ffbe1a", sink: "#ff6a2a", drift: "#4fe0d0" };

const models = import.meta.glob("../../assets/lion/*.glb", { query: "?url", import: "default", eager: true });
const pictures = import.meta.glob("../../assets/lion/*.webp", { query: "?url", import: "default", eager: true });
const modelOf = (name) => models[`../../assets/lion/${name}.glb`], pictureOf = (name) => pictures[`../../assets/lion/${name}.webp`];
const KITS = ["crowd", "tet", "dinh", "street", "river", "extras"]; // the models of the surroundings
const SHEETS = { crowd: { relief: true }, extras: { relief: true }, tet: {}, flora: {}, dinh: { lit: true }, street: { lit: true }, river: { lit: true }, gach: { tiled: true }, duong: { tiled: true }, co: { tiled: true } };

const kept = {};
const loadModel = (url) => {
  kept[url] ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(({ scene }) => scene).catch((error) => {
    delete kept[url]; // try again next time
    throw error;
  });
  return kept[url];
};
/** Everything the stage is made of. A small device gets smaller pictures. `withGhost`: a friend's lion too. */
export const loadLion = async ({ low = false, withGhost = false } = {}) => {
  const key = low ? "small" : "large";
  kept[key] ||= loadSheets(Object.fromEntries(Object.entries(SHEETS).map(([name, { relief, ...rest }]) => [
    name, { ...rest, colour: pictureOf(low ? `${name}-small` : name), relief: relief && !low ? pictureOf(`${name}-relief`) : null },
  ]))).catch((error) => {
    delete kept[key];
    throw error;
  });
  const [lion, small, sheets, ...kits] = await Promise.all([loadModel(modelOf(low ? "lion-small" : "lion")), withGhost ? loadModel(modelOf("lion-small")) : null, kept[key], ...KITS.map((name) => loadModel(modelOf(name)))]);
  await document.fonts?.ready;
  const found = {};
  KITS.forEach((kit, i) => kits[i].children.forEach((one) => { found[`${kit}/${one.name}`] = one; }));
  return { lion, ghost: small, sheets, parts: (name) => found[name] };
};

const canvasMap = (width, height, paint) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  paint(canvas.getContext("2d"));
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};

const paintFlower = (c, x, y, size, petal, heart) => {
  c.fillStyle = petal;
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    c.beginPath();
    c.arc(x + Math.cos(a) * size * 0.56, y + Math.sin(a) * size * 0.56, size * 0.44, 0, 7);
    c.fill();
  }
  c.fillStyle = heart;
  c.beginPath();
  c.arc(x, y, size * 0.26, 0, 7);
  c.fill();
  for (let i = 0; i < 10; i += 1) {
    const a = (i * Math.PI) / 5;
    c.beginPath();
    c.arc(x + Math.cos(a) * size * 0.42, y + Math.sin(a) * size * 0.42, size * 0.045, 0, 7);
    c.fill();
  }
};

const paintEnvelope = (isGold) => canvasMap(256, 384, (c) => {
  const [paper, dark, ink] = isGold ? ["#ffc527", "#e39a08", "#b3120c"] : ["#d8161b", "#a80c12", "#ffd261"];
  c.fillStyle = paper;
  c.fillRect(0, 0, 256, 384);
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(256, 0);
  c.lineTo(256, 70);
  c.quadraticCurveTo(128, 150, 0, 70);
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 7;
  c.strokeRect(12, 12, 232, 360);
  paintFlower(c, 128, 222, 66, ink, paper);
  c.fillStyle = ink;
  c.font = `800 54px ${FONT}`;
  c.textAlign = "center";
  c.fillText("LỘC", 128, 346);
});

// What lacquer, gold and eyes have to mirror: a warm evening full of lanterns.
const createReflections = (renderer) => {
  const scene = new Scene();
  const block = (color, power, size, at, side) => {
    const one = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), ...(side && { side }) }));
    one.position.set(...at);
    scene.add(one);
  };
  block("#2a2438", 1, [30, 16, 30], [0, 4, 0], BackSide);
  block("#1b0f0c", 1, [30, 0.2, 30], [0, -3.8, 0]);
  for (let i = 0; i < 7; i += 1) block(i % 2 ? "#ff5a2a" : "#ffb347", 13, [1.3, 1.3, 1.3], [-9 + i * 3, 6 + (i % 2), i % 3 ? -8 : 9]);
  block("#ffd9a0", 9, [0.3, 2.4, 6], [11, 3, 0]);
  block("#ffb066", 7, [0.3, 2.4, 6], [-11, 3, 2]);
  block("#9fc4ff", 5, [5, 0.2, 5], [2, 11, -3]);
  const maker = new PMREMGenerator(renderer);
  const { texture } = maker.fromScene(scene, 0.04);
  maker.dispose();
  scene.traverse((one) => { one.geometry?.dispose(); one.material?.dispose(); });
  return texture;
};

// ---- the posts of one course
const LENGTH = 1.8, HEAD = 0.8; // of one piece of pole, and how far the head is pressed flat
const meshOf = (part) => {
  part.updateMatrixWorld(true);
  let found;
  part.traverse((one) => { if (one.isMesh) found = one; });
  return found;
};
const createPosts = (plan, low, { parts, kind }) => {
  const root = new Group(), piece = meshOf(parts("tet/tru")), head = meshOf(parts("tet/dau_tru"));
  const pieces = low ? 4 : 5, move = new Matrix4();
  const ring = new TorusGeometry(1, 0.022, 8, low ? 28 : 52).rotateX(Math.PI / 2);
  const centre = new RingGeometry(0.17, 0.2, 40).rotateX(-Math.PI / 2);
  const aimAt = new MeshBasicMaterial({ color: new Color("#fff0b0").multiplyScalar(1.3), transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

  const build = ({ x, y, z, radius, sink, drift, envelope }) => {
    const one = new Group(), size = radius / 1000;
    const look = envelope === 2 ? "hard" : sink ? "sink" : drift ? "drift" : "plain";
    const colour = new Color(RIM[look]);
    const rim = new Mesh(ring, new MeshBasicMaterial({ color: colour.clone().multiplyScalar(1.6) }));
    rim.scale.set(size, 1, size);
    rim.position.y = -0.035;
    const top = new Mesh(head.geometry, kind(head.material));
    top.applyMatrix4(move.makeScale(size, HEAD, size).multiply(head.matrixWorld));
    const pole = new InstancedMesh(piece.geometry, kind(piece.material), pieces);
    for (let i = 0; i < pieces; i += 1) pole.setMatrixAt(i, move.makeTranslation(0, -0.6 - LENGTH * (i + 1), 0).multiply(piece.matrixWorld));
    pole.frustumCulled = false;
    const middle = new Mesh(centre, aimAt);
    middle.position.y = 0.012;
    middle.renderOrder = 1;
    [top, pole].forEach((mesh) => { mesh.castShadow = mesh.receiveShadow = !low; });
    one.add(pole, top, rim, middle);
    one.position.set(x, y, z);
    root.add(one);
    return { root: one, rim, pole, colour, home: new Vector3(x, y, z), drop: 0, swing: 1, pulse: 0 };
  };
  const start = build({ ...plan.start, radius: 900 });
  const steps = plan.steps.map(({ posts }) => posts.map(build));
  return { root, start, steps, dispose: () => {
    [ring, centre, aimAt].forEach((one) => one.dispose());
    [start, ...steps.flat()].forEach(({ rim, pole }) => { rim.material.dispose(); pole.dispose(); });
  } };
};

// The mark on the way: a ring, with a dotted arc leading to it.
const DOTS = 15;
const BLOCKED = "#ff3b2e";
const createMark = (dot) => {
  const root = new Group();
  const make = (colour) => {
    const ring = new Mesh(new RingGeometry(0.24, 0.36, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: colour, transparent: true, toneMapped: false, depthTest: false, side: DoubleSide }));
    const disc = new Mesh(new CircleGeometry(0.24, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: colour, transparent: true, toneMapped: false, opacity: 0.25, depthTest: false, side: DoubleSide }));
    const one = new Group();
    one.add(ring, disc);
    one.renderOrder = ring.renderOrder = disc.renderOrder = 5;
    root.add(one);
    return { root: one, ring, disc };
  };
  const main = make("#ffffff"), far = make("#ffc21f");
  // a bar across the ring: not now
  const bar = new Mesh(new PlaneGeometry(0.62, 0.13).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), new MeshBasicMaterial({ color: BLOCKED, toneMapped: false, depthTest: false, side: DoubleSide }));
  bar.renderOrder = 6;
  main.root.add(bar);
  const at = new Float32Array(DOTS * 3), geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(at, 3));
  const arc = new Points(geometry, new PointsMaterial({ map: dot, size: 0.19, color: "#fff3da", transparent: true, opacity: 0.95, toneMapped: false, depthTest: false, depthWrite: false }));
  arc.frustumCulled = false;
  arc.renderOrder = 5;
  root.add(arc);
  return { root, main, far, bar, at, arc, geometry };
};

export const createStage = (canvas, { lion: lionModel, ghost: ghostModel, parts, sheets }, { low, calm, skin, words, play = () => {} }) => {
  const renderer = new WebGLRenderer({ canvas, antialias: !low, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.fog = new FogExp2("#1c1622", 0.019);
  scene.environment = createReflections(renderer);
  // the surroundings mirror less of it than the lion and the posts, so that these stand out
  const camera = new PerspectiveCamera(50, 1, 0.1, 320);

  // The light of the hour: sky and ground, the sun or the moon, the lamps near the lion, the night behind it.
  const air = new HemisphereLight(), moon = new DirectionalLight();
  if (!low) {
    moon.castShadow = true;
    moon.shadow.mapSize.set(1536, 1536);
    Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 32 });
    moon.shadow.bias = -0.0008;
    moon.shadow.normalBias = 0.03;
  }
  const glow = new PointLight("#ffb066", 16, 9, 1.6), edge = new PointLight("#6f9dff", 14, 10, 1.5);
  scene.add(air, moon, moon.target, glow, edge);
  // what the materials of the surroundings share
  const shared = { time: { value: 0 }, flash: { value: new Color(0, 0, 0) }, glow: { value: 1 }, through: { value: 0.1 } };
  const kit = { parts, sheets, air: shared, kind: createMaterials(sheets, { low, ...shared }) };

  const lion = createLion(lionModel, { skin, low });
  scene.add(lion.root);
  const effects = createEffects(scene, low);
  const extras = createExtras(kit, effects, { low, play });
  scene.add(extras.root);

  const softDot = canvasMap(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.5, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const mark = createMark(softDot);
  scene.add(mark.root);
  // A ring that runs outwards from a perfect landing.
  const ripples = Array.from({ length: 3 }, () => {
    const one = new Mesh(new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#ffd35a", transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }));
    one.visible = false;
    one.userData.age = 9;
    scene.add(one);
    return one;
  });

  const paper = new BoxGeometry(0.34, 0.5, 0.035);
  const envelopeLooks = [false, true].map((isGold) => {
    const face = new MeshStandardMaterial({ map: paintEnvelope(isGold), roughness: 0.42, metalness: isGold ? 0.35 : 0.05 });
    face.emissive.set("#ffffff");
    face.emissiveMap = face.map;
    face.emissiveIntensity = 0.55;
    return face;
  });
  const halo = [new Color("#ff6a3a"), new Color("#ffcf3a")].map((color) => new PointsMaterial({ map: softDot, size: 1.5, color, transparent: true, opacity: 0.34, depthWrite: false, blending: AdditiveBlending }));
  const onePoint = new BufferGeometry();
  onePoint.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
  const closing = new Mesh(new RingGeometry(0.93, 1, 48), new MeshBasicMaterial({ color: "#ffe08a", transparent: true, toneMapped: false, depthTest: false, side: DoubleSide }));
  closing.renderOrder = 6;
  scene.add(closing);

  // ---- a friend's lion
  let ghost = null;

  // ---- one course at a time
  let seed = null, plan = null, world = null, posts = null, bags = [], banners = null, flag = null;
  const clear = () => {
    if (!plan) return;
    [world.root, posts.root, ...bags.map((bag) => bag.root)].forEach((one) => scene.remove(one));
    world.dispose();
    posts.dispose();
  };

  const CANE = 2.45;
  // Two scrolls and a gate behind the last post, rolled up until somebody gets there.
  const hangBanners = () => {
    const root = new Group(), last = plan.steps.at(-1).middle, at = besideWay(plan, last.far, 0);
    const go = forward(last.turn);
    const wood = new MeshStandardMaterial({ color: "#a3170f", roughness: 0.4 }), gold = new MeshStandardMaterial({ color: "#e2b04a", metalness: 0.6, roughness: 0.35 });
    const scrolls = words.scrolls.map((text, i) => {
      const parts = text.split(" "), side = i ? 1 : -1;
      const map = canvasMap(256, 1024, (c) => {
        c.fillStyle = "#c4141a";
        c.fillRect(0, 0, 256, 1024);
        c.strokeStyle = "#ffcf62";
        c.lineWidth = 9;
        c.strokeRect(14, 14, 228, 996);
        c.fillStyle = "#ffe3a0";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = `800 92px ${FONT}`;
        parts.forEach((word, k) => c.fillText(word, 128, 130 + ((k + 0.5) * 780) / parts.length, 212));
        paintFlower(c, 128, 74, 34, "#ffcf62", "#c4141a");
        paintFlower(c, 128, 950, 34, "#ffcf62", "#c4141a");
      });
      const cloth = new Mesh(new PlaneGeometry(0.95, 3.8).translate(0, -1.9, 0), new MeshBasicMaterial({ map, side: DoubleSide, color: new Color(1.2, 1.15, 1.1) }));
      const roll = new Mesh(new CylinderGeometry(0.075, 0.075, 1.2, 14).rotateZ(Math.PI / 2), gold);
      const bar = new Mesh(new CylinderGeometry(0.06, 0.06, 1.2, 14).rotateZ(Math.PI / 2), gold);
      const pole = new Mesh(new CylinderGeometry(0.1, 0.1, last.y + 6, 12), wood);
      cloth.rotation.y = Math.PI;
      [cloth, bar].forEach((one) => one.position.set(-side * 2.05, 4.55, 0));
      pole.position.set(-side * 2.72, 4.9 - (last.y + 6) / 2, 0.08);
      root.add(cloth, roll, bar, pole);
      return { cloth, roll, x: -side * 2.05 };
    });
    // the beam of the gate, and a cane from it that reaches back over the last post
    const beam = new Mesh(new CylinderGeometry(0.085, 0.085, 5.9, 12).rotateZ(Math.PI / 2), wood);
    beam.position.set(0, 4.78, 0.08);
    const cane = new Mesh(new CylinderGeometry(0.026, 0.05, Math.hypot(CANE, 0.5), 10).rotateX(-Math.PI / 2 + Math.atan2(0.5, CANE)), extras.bamboo);
    cane.position.set(0, 4.6, -CANE / 2);
    root.add(beam, cane);
    root.position.set(at.x + go.x * 2.1, last.y, at.z + go.z * 2.1);
    extras.hang({ x: at.x + go.x * (2.1 - CANE), y: last.y + 4.35, z: at.z + go.z * (2.1 - CANE) });
    root.rotation.y = last.turn;
    world.root.add(root);
    return { scrolls, open: 0, root };
  };

  const flagMap = canvasMap(256, 160, (c) => {
    c.fillStyle = "#f36f21";
    c.fillRect(0, 0, 256, 160);
    paintFlower(c, 128, 80, 58, "#fff3d6", "#f36f21");
  });
  const plantFlag = (index) => {
    flag?.removeFromParent();
    flag = null;
    if (index < 1 || index >= JUMPS) return;
    flag = new Group();
    const stick = new Mesh(new CylinderGeometry(0.018, 0.018, 1.5, 8).translate(0, 0.75, 0), new MeshStandardMaterial({ color: "#e2b04a", metalness: 0.6, roughness: 0.4 }));
    const cloth = new Mesh(new PlaneGeometry(0.6, 0.38, 8, 1).translate(0.3, 1.28, 0), new MeshBasicMaterial({ map: flagMap, side: DoubleSide }));
    flag.add(stick, cloth);
    flag.userData.cloth = cloth;
    const { posts: spots } = plan.steps[index - 1];
    const size = spots[0].radius / 1000, turn = plan.steps[index - 1].middle.turn, right = rightOf(turn);
    flag.position.set(-right.x * size * 0.86, 0, -right.z * size * 0.86);
    flag.rotation.y = turn + Math.PI;
    posts.steps[index - 1][0].root.add(flag);
  };

  const lay = (nextSeed) => {
    if (nextSeed === seed) return;
    clear();
    seed = nextSeed;
    const { course } = createClimb(seed);
    plan = layCourse(course);
    world = createWorld(kit, plan, { low });
    words.gates.forEach((text, i) => world.addGate(i, text));
    posts = createPosts(plan, low, kit);
    bags = [];
    plan.steps.forEach((step, i) => step.posts.forEach((post, k) => {
      if (!post.envelope) return;
      const root = new Group(), isGold = post.envelope === 2;
      const card = new Mesh(paper, envelopeLooks[isGold ? 1 : 0]);
      root.add(card, new Points(onePoint, halo[isGold ? 1 : 0]));
      scene.add(root);
      bags.push({ root, card, jump: i, side: k, taken: 0, size: isGold ? 1.18 : 1 });
    }));
    extras.lay(plan, course);
    scene.add(world.root, posts.root);
    banners = hangBanners();
    camera.userData.set = false;
    // Everything is sent to the graphics card now, not when the lion first gets to it.
    [world.root, extras.root].forEach((all) => all.traverse((one) => { one.visible = true; }));
    renderer.compile(scene, camera);
    Object.values(sheets).forEach(({ map, normalMap }) => [map, normalMap].forEach((one) => one && renderer.initTexture(one)));
  };

  // ---- where things are
  const placeOf = (jump, side = 0) => (jump < 0 ? posts.start : posts.steps[jump][Math.min(side, posts.steps[jump].length - 1)]);
  const lionAt = new Vector3(), aim = new Vector3(0, 0, 1), from = new Vector3(), to = new Vector3(), spot = new Vector3(), look = new Vector3(), eye = new Vector3(), side_ = new Vector3();
  const seen = { stage: 0, turn: 0, settle: 0, settleBy: new Vector3(), stretchedAt: 0, landedAt: -9, drop: 0, on: null, jump: -1, orbit: 0, orbitBy: 0, lean: 1, spinning: 0, water: false, wet: false, party: 0, lastShell: 0, lastBit: 0, topAt: 0, endedAt: 0, pluckedAt: -9, plucked: false, hitAt: new Vector4(), liftAt: new Vector4(), lastAt: new Vector3() };
  const isAtTop = (game) => game?.mode === "pluck";
  const lookNow = new Vector3(), screen = new Vector3(), mouth = new Vector3();
  let frame = { portrait: false, back: 5.2, up: 2.5, fov: 50 };

  const high = (reach) => 0.75 + reach * 0.00017; // of the arc, in metres
  const isOverWater = (jump) => jump >= STAGES[2];

  // The post the lion stands on, or stood on before this jump.
  const standing = (game) => {
    if (!game.on) return { place: posts.start, jump: -1 };
    const jump = game.jump - 1;
    return { place: placeOf(jump, game.course[jump].posts.indexOf(game.on)), jump };
  };

  const drawPosts = (game, tick, dt, time, first) => {
    const stood = game ? standing(game).place : posts.start;
    const fromPost = Math.max(0, first - 3), last = Math.min(JUMPS - 1, first + AHEAD);
    posts.start.root.visible = first < 4;
    posts.steps.forEach((row, i) => row.forEach((post, k) => {
      const isNear = i >= fromPost && i <= last;
      post.root.visible = isNear;
      if (!isNear) return;
      const rule = game ? game.course[i].posts[k] : plan.steps[i].posts[k];
      const isOn = post === stood, isBehind = game && i < game.jump - 1;
      post.swing = damp(post.swing, isOn || isBehind ? 0 : 1, 12, dt);
      let drop = 0, shiver = 0;
      if (isOn && rule.sink && game && game.mode !== "fall") {
        const gone = 1 - clamp(sinkLeft(game) / rule.sink, 0, 1);
        drop = 0.75 * gone * gone;
        shiver = gone > 0.45 ? (gone - 0.45) * 0.05 : 0;
        post.rim.material.color.copy(post.colour).multiplyScalar(1.2 + 1.6 * (0.5 + 0.5 * Math.sin(time * (8 + gone * 34))));
        if (stageOf(i) === 3 && !calm && time - seen.lastBit > 0.07) {
          seen.lastBit = time;
          play("cracker");
          effects.crackers({ x: post.root.position.x, y: post.root.position.y - 0.9, z: post.root.position.z }, 3 + Math.round(gone * 5));
        }
      } else post.rim.material.color.copy(post.colour).multiplyScalar(1.5 + post.pulse * 3 + seen.party * (0.8 + 0.8 * Math.sin(time * 12 + i)));
      if (isBehind && rule.sink) drop = 9;
      post.pulse = Math.max(0, post.pulse - dt * 2.5);
      post.drop = damp(post.drop, drop, drop > 2 ? 0.9 : 16, dt);
      // it drifts along the way of the jump that leads to it
      const back = i ? placeOf(i - 1, 0).home : posts.start.home;
      const middle = i && posts.steps[i - 1].length > 1 ? spot.copy(back).add(posts.steps[i - 1][1].home).multiplyScalar(0.5) : back;
      side_.subVectors(post.home, middle).setY(0).normalize();
      const off = (driftAt(rule, Math.trunc(tick)) / 1000) * post.swing;
      post.root.position.set(post.home.x + side_.x * off + shiver * Math.sin(time * 61), post.home.y - post.drop - 0.05 * post.pulse, post.home.z + side_.z * off + shiver * Math.cos(time * 53));
    }));
  };

  const drawBags = (game, tick, time, dt) => {
    closing.visible = false;
    bags.forEach((bag) => {
      const { root, jump, side, card } = bag;
      const isNext = game ? jump >= game.jump && jump < game.jump + 5 : jump < 3;
      const isGone = bag.taken > 0;
      root.visible = isNext || (isGone && bag.taken < 0.5);
      if (!root.visible) return;
      const target = placeOf(jump, side).home, before = jump === (game?.jump ?? 0) && game ? standing(game).place.home : middleOf(jump - 1);
      const { gap } = createdGap(jump);
      root.position.lerpVectors(before, target, 0.5);
      root.position.y += high(gap - STRETCH) + 1.02 + 0.05 * Math.sin(time * 2.4 + jump);
      card.rotation.set(0, Math.atan2(target.x - before.x, target.z - before.z) + Math.PI + 0.35 * Math.sin(time * 1.6 + jump), 0.06 * Math.sin(time * 3.1 + jump));
      let size = bag.size;
      if (isGone) {
        bag.taken += dt;
        lion.mouth(spot);
        root.position.lerp(spot, clamp(bag.taken / 0.1, 0, 1));
        size *= clamp(1 - (bag.taken - 0.1) / 0.2, 0, 1);
      } else if (game?.mode === "fly" && jump === game.jump && side === Math.min(game.side, game.course[jump].posts.length - 1) && !game.flight.stretched) {
        // A ring closes on it: when they meet, it is time to stretch.
        const wait = envelopeTick(game) - (tick - game.since);
        if (wait > -9) {
          closing.visible = true;
          closing.position.copy(root.position);
          closing.quaternion.copy(camera.quaternion);
          closing.scale.setScalar(0.42 + Math.max(0, wait) * 0.055);
          const isNow = Math.abs(wait) <= 9;
          closing.material.color.set(isNow ? "#ffffff" : "#ffb52e");
          closing.material.opacity = isNow ? 1 : 0.7;
          size *= isNow ? 1.18 : 1;
        }
      }
      root.scale.setScalar(size);
    });
  };
  // The same ring for the beats at the top.
  const drawBeat = (passed) => {
    const wait = [...Array(PLUCKS).keys()].map((i) => (i + 1 + LEAD_BEATS) * BEAT - passed).find((left) => left > -PLUCK_OK);
    if (wait === undefined || wait > BEAT) return; // from one drum beat to the next
    const isNow = Math.abs(wait) <= PLUCK_OK;
    closing.visible = true;
    extras.luckAt(closing.position);
    closing.quaternion.copy(camera.quaternion);
    closing.scale.setScalar(0.8 + Math.max(0, wait) * 0.04);
    closing.material.color.set(isNow ? "#ffffff" : "#ffb52e");
    closing.material.opacity = isNow ? 1 : 0.75;
  };
  const middleOf = (jump) => {
    if (jump < 0) return posts.start.home;
    const row = posts.steps[jump];
    return row.length > 1 ? spot.addVectors(row[0].home, row[1].home).multiplyScalar(0.5) : row[0].home;
  };
  const gaps = {};
  const createdGap = (jump) => {
    if (gaps.seed !== seed) Object.assign(gaps, { seed, list: createClimb(seed).course });
    return gaps.list[jump];
  };

  const drawMark = (game, tick) => {
    const isOn = game?.mode === "charge";
    mark.root.visible = isOn;
    if (!isOn) return;
    const reach = reachAt(game, tick), rule = targetOf(game), { gap } = game.course[game.jump];
    const land = Math.trunc(tick) + flightTicks(Math.trunc(reach));
    const put = ({ root, ring, disc }, far) => {
      const t = far / gap;
      root.position.copy(from).addScaledVector(aim, far / 1000);
      root.position.y = lerp(from.y, to.y, Math.min(1, t)) + 0.03;
      const off = Math.abs(far - gap - driftAt(rule, land)), isGood = off <= rule.radius;
      root.scale.setScalar(isGood ? 1.15 : 0.95);
      ring.material.opacity = isGood ? 1 : 0.62;
      disc.material.opacity = isGood ? 0.45 : 0.14;
      return isGood;
    };
    const hasBag = rule.envelope > 0;
    mark.main.ring.material.color.set(put(mark.main, reach) ? "#7dffb0" : "#ffffff");
    mark.main.disc.material.color.copy(mark.main.ring.material.color);
    // Something would be in the way: a moment more or less than the rules say, to be on the safe side.
    const isBlocked = [-2, 0, 2].some((by) => wouldHit(game, Math.max(game.since, Math.trunc(tick) + by)));
    mark.bar.visible = isBlocked;
    mark.arc.material.color.set(isBlocked ? BLOCKED : "#fff3da");
    mark.arc.material.size = isBlocked ? 0.27 : 0.19;
    if (isBlocked) {
      const { ring, disc, root } = mark.main;
      ring.material.color.set(BLOCKED);
      disc.material.color.set(BLOCKED);
      ring.material.opacity = 1;
      disc.material.opacity = 0.5;
      root.scale.setScalar(1.2);
      placeOf(game.jump, game.side).rim.material.color.set(BLOCKED).multiplyScalar(2.6);
    }
    mark.far.root.visible = hasBag;
    if (hasBag) {
      mark.far.ring.material.color.set(put(mark.far, reach + STRETCH) ? "#ffe45a" : "#ff9d2e");
      mark.far.disc.material.color.copy(mark.far.ring.material.color);
    }
    const lift = high(reach);
    for (let i = 0; i < DOTS; i += 1) {
      const q = (i + 1) / (DOTS + 1);
      const y = lerp(from.y, lerp(from.y, to.y, Math.min(1, reach / gap)), q) + lift * 4 * q * (1 - q) + 0.35 * (1 - q);
      mark.at.set([from.x + (aim.x * reach * q) / 1000, y, from.z + (aim.z * reach * q) / 1000], i * 3);
    }
    mark.geometry.attributes.position.needsUpdate = true;
  };

  const drawLion = (game, tick, dt, time, beat) => {
    const { place: stood } = game ? standing(game) : { place: posts.start };
    const ahead = Math.min(JUMPS - 1, game ? game.jump : 0);
    const isFork = game && !game.over && game.course[ahead].posts.length > 1 && game.mode === "stand";
    from.copy(stood.home);
    from.y = stood.root.position.y;
    if (isAtTop(game)) to.copy(from).add(spot.set(forward(plan.steps.at(-1).middle.turn).x, 0, forward(plan.steps.at(-1).middle.turn).z));
    else to.copy(isFork ? middleOf(ahead) : placeOf(ahead, game?.side || 0).home);
    aim.subVectors(to, from).setY(0).normalize();
    lionAt.copy(stood.root.position).addScaledVector(seen.settleBy, seen.settle);
    seen.settle = damp(seen.settle, 0, 9, dt);

    const passed = game ? tick - game.since : 0;
    let turn = Math.atan2(aim.x, aim.z), roll = 0, pitch = 0, visible = true;
    const mode = game?.mode ?? "menu";
    if (mode === "menu") lion.pose(time % 9 > 7.6 ? "cheer" : "stand", { dance: 5.2, quick: 7 });
    else if (mode === "pluck" && !game.over) {
      // It rears up to the bunch, and jumps for it at a tap.
      const since = time - seen.pluckedAt;
      lion.pose("cheer", { quick: 12, gape: since < 0.3 ? 1 : 0.35 + 0.3 * beat, still: true });
      turn += Math.PI * 0.82 * clamp(passed / 40, 0, 1);
      if (since < 0.36) lionAt.y += (seen.plucked ? 0.42 : 0.2) * Math.sin((since / 0.36) * Math.PI);
    } else if (game.over && game.ending === "top") {
      const since = time - seen.endedAt;
      lion.pose(since % 2.6 > 1.3 || since < 1.1 ? "cheer" : "stand", { dance: 9, quick: 8, gape: 0.9 });
      turn += Math.PI * lerp(0.82, 1, clamp(since / 0.9, 0, 1)); // looks at the crowd
    } else if (mode === "stand") {
      const fresh = time - seen.landedAt;
      if (fresh < 0.17) lion.pose("land", { quick: 26 });
      else lion.pose("stand", { quick: 12, dance: seen.party > 0.5 ? 11 : 0 });
    } else if (mode === "charge") {
      const strong = clamp((reachAt(game, tick) - 1200) / 5000, 0, 1);
      lion.pose("crouch", { quick: 16, shake: calm ? 0 : strong, still: true });
      lionAt.y -= 0.02;
    } else if (mode === "fly") {
      const { flight } = game, base = flight.stretched ? flight.ticks - 5 : flight.ticks;
      if (flight.stretched && !seen.stretchedAt) seen.stretchedAt = passed;
      const speed = flight.reach / base;
      let gone = Math.min(1, passed / flight.ticks) * flight.reach, whole = flight.reach;
      if (flight.stretched) {
        const was = Math.min(passed, seen.stretchedAt) * speed, left = clamp((passed - seen.stretchedAt) / (flight.ticks - seen.stretchedAt), 0, 1);
        gone = lerp(was, flight.reach + STRETCH, left);
        whole += STRETCH * clamp((passed - seen.stretchedAt) / 8, 0, 1);
      }
      const q = clamp(gone / whole, 0, 1), { gap } = game.course[game.jump];
      lionAt.x = from.x + (aim.x * gone) / 1000 + seen.settleBy.x * seen.settle;
      lionAt.z = from.z + (aim.z * gone) / 1000 + seen.settleBy.z * seen.settle;
      lionAt.y = lerp(from.y, lerp(from.y, to.y, Math.min(1, whole / gap)), q) + high(flight.reach) * 4 * q * (1 - q);
      if (flight.hit) {
        // Knocked back, it only just reaches the near rim.
        const target = placeOf(game.jump, game.side), size = targetOf(game).radius / 1000;
        if (!seen.hitAt.w) seen.hitAt.set(lionAt.x, lionAt.y, lionAt.z, 1);
        const half = envelopeTick(game), t = clamp((passed - half) / Math.max(1, flight.ticks - half), 0, 1);
        lionAt.set(seen.hitAt.x, seen.hitAt.y, seen.hitAt.z).lerp(spot.copy(target.root.position).addScaledVector(aim, -size), t);
        lionAt.y += 0.5 * Math.sin(t * Math.PI);
        roll = 0.5 * Math.sin(t * Math.PI * 2);
        pitch = -0.35 * Math.sin(t * Math.PI);
      }
      const isStretching = flight.stretched && passed - seen.stretchedAt < 13;
      lion.pose(flight.hit ? "fall" : isStretching ? "stretch" : q < 0.34 ? "leap" : q < 0.66 ? "glide" : "reach", { quick: isStretching ? 24 : 13 });
      if ((game.combo >= 3 || game.party) && !low) effects.trail(spot.copy(lionAt).setY(lionAt.y + 0.7));
    } else if (mode === "hang" || (mode === "fall" && seen.hung)) {
      const target = placeOf(game.jump, game.side), size = targetOf(game).radius / 1000, isFar = game.flight.off > 0;
      const k = isFar ? 1 : -1;
      lionAt.copy(target.root.position).addScaledVector(aim, k * (size + (mode === "fall" ? 0.25 + passed / 45 : 0)));
      if (isFar) turn += Math.PI;
      if (mode === "hang") {
        const scared = passed / CLIMB_TICKS;
        lion.pose("hang", { quick: 20, shake: calm ? 0.2 : 0.6 + scared * 1.6, gape: 0.6 + 0.3 * Math.sin(time * 20) });
        roll = 0.08 * Math.sin(time * 7) * (0.6 + scared);
        lionAt.y += game.taps * 0.14;
      }
    }
    if (mode === "lift") {
      // Down a little way, then up on the wind of the fan and onto the post.
      const t = clamp(passed / FALL_TICKS, 0, 1), post = game.flight ? placeOf(game.jump, game.side).root.position : stood.home;
      if (!seen.liftAt.w) seen.liftAt.set(seen.lastAt.x, seen.lastAt.y, seen.lastAt.z, 1);
      const down = clamp(t / 0.3, 0, 1), rise = clamp((t - 0.3) / 0.7, 0, 1), soft = rise * rise * (3 - 2 * rise), low_ = seen.liftAt.y - 1.5;
      lionAt.set(lerp(seen.liftAt.x, post.x, soft), 0, lerp(seen.liftAt.z, post.z, soft));
      lionAt.y = rise ? lerp(low_, post.y, soft) + 0.9 * Math.sin(soft * Math.PI) : lerp(seen.liftAt.y, low_, down * down);
      lion.pose(rise > 0.85 ? "land" : rise ? "glide" : "fall", { quick: 12 });
      roll = 0.14 * Math.sin(passed * 0.22) * (1 - rise);
    } else if (seen.liftAt.w) seen.liftAt.w = 0;
    if (mode === "fall") {
      const t = passed / 60;
      if (!seen.hung && game.flight) {
        const far = (game.flight.reach + (game.flight.stretched ? STRETCH : 0)) / 1000 + t * 0.9;
        lionAt.copy(from).addScaledVector(aim, far);
        lionAt.y = Math.min(from.y, to.y);
      } else if (!game.flight) lionAt.y = stood.home.y - 0.75;
      const floor = isOverWater(game.jump) ? WATER - 0.7 : 0;
      lionAt.y = Math.max(floor, lionAt.y - 0.6 * t - 6.2 * t * t);
      if (lionAt.y <= floor + 0.02 || (isOverWater(game.jump) && lionAt.y < WATER)) {
        if (!seen.wet) {
          seen.wet = true;
          if (isOverWater(game.jump)) effects.sparkle({ x: lionAt.x, y: WATER, z: lionAt.z }, 50, 4.4);
          else effects.dust({ x: lionAt.x, y: 0.1, z: lionAt.z }, 26);
        }
        visible = !isOverWater(game.jump);
      }
      lion.pose(seen.wet && visible ? "land" : "fall", { quick: 12 });
      pitch = visible && !seen.wet ? clamp(t * 1.1, 0, 0.8) : 0;
    } else seen.wet = false;

    const spin = Math.atan2(Math.sin(turn - seen.turn), Math.cos(turn - seen.turn));
    seen.turn += spin * (1 - Math.exp(-dt * 11));
    lion.root.visible = visible;
    lion.root.position.copy(lionAt);
    seen.lastAt.copy(lionAt);
    lion.root.rotation.set(pitch, seen.turn, roll, "YXZ");
    lion.update(dt, time, { beat });
  };

  // Which side the camera looks from changes slowly, so that no two stretches look the same.
  const leanAt = (jump) => (frame.portrait ? 0.3 : 0.52) * Math.sin(0.9 + jump * 0.33);
  const drawGhost = (rival, game, dt, time, beat) => {
    if (!ghost) return;
    // On the far side of the way; the earth god has the right one when he comes along.
    const side = game && !game.guard && leanAt(game.jump) < 0 ? 1 : -1;
    ghost.draw({ game: rival?.game, tick: rival?.tick, dt, time, beat, plan, player: game, side, narrow: frame.portrait, eye: camera.position });
  };

  const drawCamera = (game, dt, time, shake) => {
    const isMenu = !game, isTop = isAtTop(game), { portrait, back, up } = frame;
    const ahead = game ? Math.min(JUMPS - 1, game.jump) : 0;
    const next = middleOf(ahead);
    const jump = game?.jump ?? 0;
    const lean = isMenu ? 0 : leanAt(jump);
    seen.lean = damp(seen.lean, lean, 1.3, dt);
    seen.orbit = damp(seen.orbit, 0, 1.6, dt);
    const base = plan.steps[Math.max(0, Math.min(JUMPS, jump) - 1)].middle.turn;
    let angle = base + seen.lean + (calm ? 0 : seen.orbit), far = back, height = up;
    if (isMenu) {
      // face to face with the lion, going slowly from side to side
      angle = plan.start.turn + Math.PI + 0.55 + (calm ? 0 : 0.3 * Math.sin(time * 0.23));
      far = portrait ? 5.4 : 4.7;
      height = 0.75;
    } else if (isTop) {
      const since = time - seen.topAt;
      angle = base + (calm ? 0 : (portrait ? 0.14 : 0.3) * Math.sin(since * 0.5));
      far = portrait ? 8 : 6.3;
      height = 0.5;
    }
    // Look between the lion and the post to come, without going up and down with every jump.
    if (isMenu) look.copy(posts.start.home).setY(posts.start.home.y + (portrait ? 0.2 : 0.85));
    else if (isTop) look.copy(posts.steps[JUMPS - 1][0].home).setY(posts.steps[JUMPS - 1][0].home.y + (portrait ? 1.7 : 2.05));
    else {
      look.set(lionAt.x, from.y + 0.25 * Math.max(0, lionAt.y - from.y), lionAt.z).lerp(spot.copy(next), portrait ? 0.45 : 0.42);
      look.y += portrait ? 1.3 : 1.75;
    }
    const isNew = !camera.userData.set;
    const quick = isNew ? 1 : 1 - Math.exp(-dt * (isMenu ? 3 : isTop ? 2 : 5));
    lookNow.lerp(look, quick);
    if (isMenu && !portrait) {
      // leave room for the words on the left
      const right = rightOf(angle);
      lookNow.x = look.x - right.x * 1.25;
      lookNow.z = look.z - right.z * 1.25;
    }
    const go = forward(angle);
    eye.set(lookNow.x - go.x * far, lookNow.y + height, lookNow.z - go.z * far);
    if (isNew) camera.position.copy(eye);
    else camera.position.lerp(eye, 1 - Math.exp(-dt * (isMenu || isTop ? 1.8 : 4.2)));
    camera.userData.set = true;
    if (shake && !calm) camera.position.add(spot.set(Math.sin(time * 71), Math.sin(time * 83), Math.sin(time * 67)).multiplyScalar(shake * 0.07));
    camera.lookAt(lookNow);
  };

  const shell = (time, near) => {
    if (seen.stage < 1) return; // no fireworks by daylight
    play("firework", near ? 1 : 0.45);
    // In the sky that the camera sees: a few degrees over the horizon, in front of it.
    const away = near ? 24 + Math.random() * 6 : 38 + Math.random() * 22, turn = Math.atan2(lookNow.x - camera.position.x, lookNow.z - camera.position.z) + (Math.random() - 0.5) * (frame.portrait ? 0.5 : 1.3);
    const go = forward(turn), y = camera.position.y + away * (0.13 + Math.random() * (frame.portrait ? 0.32 : 0.16));
    effects.burst({ x: camera.position.x + go.x * away, y, z: camera.position.z + go.z * away }, time, { wide: (near ? 3.6 : 6.5) + Math.random() * 5, mirrored: seen.stage > 1 && !low });
  };

  return {
    lay,
    plantFlag,
    recolour: lion.recolour,
    /** The lion of a friend, { skin, name }, or null for nobody. */
    invite: (friend) => {
      ghost?.dispose();
      ghost = friend && ghostModel ? createGhost(ghostModel, { ...friend, low, dot: softDot, high, font: `700 42px ${FONT}` }) : null;
      if (!ghost) return;
      scene.add(ghost.root);
      renderer.compile(scene, camera);
    },
    resize: () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.2 : 1.75));
      renderer.setSize(width, height, false);
      const aspect = width / height, portrait = aspect < 0.85;
      frame = portrait ? { portrait, back: 7, up: 2.7, fov: 62 } : { portrait, back: 5.9, up: 1.35, fov: 55 };
      camera.aspect = aspect;
      camera.fov = frame.fov;
      camera.updateProjectionMatrix();
    },
    // Forget the last climb.
    restart: () => {
      Object.assign(seen, { settle: 0, stretchedAt: 0, landedAt: -9, jump: -1, hung: false, wet: false, party: 0, orbit: 0, endedAt: 0, pluckedAt: -9 });
      [seen.hitAt, seen.liftAt].forEach((at) => { at.w = 0; });
      bags.forEach((bag) => { bag.taken = 0; });
      [posts.start, ...posts.steps.flat()].forEach((post) => { post.drop = 0; post.swing = 1; });
      banners.open = 0;
      extras.restart();
      ghost?.restart();
    },
    // Something happened in the rules; `time` is the clock of draw().
    hear: ({ type, isPerfect, combo, off, isGold, isHit }, game, time) => {
      const feet = lion.root.position;
      extras.hear({ type, isHit }, game);
      if (type === "jump") {
        seen.hitAt.w = 0;
        seen.stretchedAt = 0;
        seen.hung = false;
        effects.dust(feet, 8);
      } else if (type === "bite") {
        const bag = bags.find(({ jump, side }) => jump === game.jump && side === Math.min(game.side, game.course[jump].posts.length - 1));
        if (bag) bag.taken = 0.001;
        lion.mouth(spot);
        effects.sparkle(spot, isGold ? 46 : 26);
        effects.confetti(spot, isGold ? 34 : 12);
      } else if (type === "land") {
        const post = standing(game).place;
        seen.landedAt = time;
        seen.settleBy.copy(aim).multiplyScalar(off / 1000);
        seen.settle = 1;
        post.pulse = 1;
        effects.dust(post.root.position, isPerfect ? 16 : 10);
        if (isPerfect) {
          effects.sparkle(spot.copy(post.root.position).setY(post.root.position.y + 0.1), 14 + Math.min(combo, 8) * 4);
          const ripple = ripples.find((one) => !one.visible) || ripples[0];
          ripple.visible = true;
          ripple.userData.age = 0;
          ripple.position.copy(post.root.position);
          ripple.position.y += 0.03;
          if (combo >= 3 && combo % 2 === 1) shell(time, true);
        }
      } else if (type === "hang") seen.hung = true;
      else if (type === "climb") {
        seen.settleBy.copy(aim).multiplyScalar(((off_(game) > 0 ? 1 : -1) * 500) / 1000);
        seen.settle = 1;
        seen.landedAt = time;
      } else if (type === "back") {
        seen.settle = 0;
        seen.hung = false;
        seen.landedAt = time;
        const { place } = standing(game);
        effects.dust(place.root.position, 30);
      } else if (type === "hit") {
        effects.sparkle(spot.copy(feet).setY(feet.y + 0.8), 30, 4);
        effects.dust(spot, 12);
      } else if (type === "guest") {
        extras.guestAt(spot);
        effects.confetti(spot, 40);
        effects.sparkle(spot, 30);
      } else if (type === "pluck") {
        seen.pluckedAt = time;
        seen.plucked = isHit;
        extras.luckAt(spot);
        if (isHit) effects.sparkle(spot, 34, 3.6);
        if (isHit) effects.confetti(spot, 30);
      } else if (type === "bunch") {
        extras.luckAt(spot);
        effects.confetti(spot, 120);
        effects.sparkle(spot, 60, 5);
        for (let i = 0; i < 3; i += 1) shell(time, true);
      } else if (type === "party") {
        for (let i = 0; i < 3; i += 1) shell(time, true);
        effects.confetti(spot.copy(feet).setY(feet.y + 1.2), 90);
        seen.orbit = 0.9;
      } else if (type === "stage") {
        for (let i = 0; i < 2; i += 1) shell(time, true);
        seen.orbit = -0.55;
      } else if (type === "pass" || type === "above" || type === "beaten") {
        // ahead of the friend, in one way or another
        const shells = { pass: 1, above: 2, beaten: 4 }[type];
        for (let i = 0; i < shells; i += 1) shell(time, true);
        effects.confetti(spot.copy(feet).setY(feet.y + 1.4), 40 * shells);
      } else if (type === "over") seen.endedAt = time;
      if (type === "hang") seen.off = game.flight.off;
    },
    // `game` null shows the lion dancing behind the menu. `beat` 0 to 1 is how hard the drum is hit now.
    // `rival` is { game, tick } of the friend's climb.
    draw: ({ game, tick, time, dt, beat = 0, shake = 0, rival = null }) => {
      const jump = game?.jump ?? 0, stage = stageOf(Math.min(jump, JUMPS - 1));
      seen.jump = jump - 1;
      seen.stage = stage;
      seen.party = damp(seen.party, game?.party ? 1 : 0, 5, dt);
      world.show(stage);
      drawPosts(game, tick, dt, time, jump);
      drawLion(game, tick, dt, time, beat);
      drawGhost(rival, game, dt, time, beat);
      drawBags(game, tick, time, dt);
      drawMark(game, tick);
      extras.draw(game, tick, dt, time, { lion: lionAt, turn: Math.atan2(aim.x, aim.z), eye: camera.position, mouth: lion.mouth(mouth), narrow: frame.portrait });
      if (!isAtTop(game)) seen.topAt = time;
      else if (!game.over) drawBeat(tick - game.since);

      const isTop = game?.over && game.ending === "top";
      const wait = isTop ? 0.24 : seen.party > 0.5 ? 0.7 : [0, 9, 4.5, 1.05][stage];
      if (time - seen.lastShell > wait) {
        seen.lastShell = time - Math.random() * wait * 0.4;
        shell(time, false);
        if (isTop) effects.confetti(spot.copy(lionAt).setY(lionAt.y + 2.6), 16);
      }
      if (Math.random() < dt * [low ? 5 : 16, low ? 3 : 8, 2, 4][stage]) effects.drift(lionAt, stage < 2);
      ripples.forEach((one) => {
        if (!one.visible) return;
        one.userData.age += dt;
        const t = one.userData.age / 0.55;
        one.scale.setScalar(0.3 + 1.7 * (1 - (1 - Math.min(1, t)) ** 3));
        one.material.opacity = Math.max(0, 1 - t);
        one.visible = t < 1;
      });
      if (banners) {
        banners.open = isTop ? Math.min(1, banners.open + dt / 1.3) : 0;
        const open = 1 - (1 - banners.open) ** 3;
        banners.scrolls.forEach(({ cloth, roll, x }) => {
          cloth.scale.y = Math.max(0.001, open);
          cloth.visible = open > 0.01;
          roll.position.set(x, 4.55 - 3.8 * open - 0.05, 0);
          roll.rotation.x = open * 22;
        });
      }
      if (flag?.parent) {
        const { cloth } = flag.userData, { position } = cloth.geometry.attributes;
        for (let i = 0; i < position.count; i += 1) position.setZ(i, 0.07 * position.getX(i) * Math.sin(time * 7 - position.getX(i) * 9) * 1.6);
        position.needsUpdate = true;
      }

      drawCamera(game, dt, time, shake);
      const sky = effects.update(dt, time, renderer.domElement.height);
      if (calm) sky.flash *= 0.25;
      const mood = world.update(dt, time, stage, camera.position, lionAt, sky, calm ? 0 : seen.party);
      scene.fog.color.copy(mood.haze);
      scene.fog.density = mood.dense;
      renderer.setClearColor(mood.haze);
      renderer.toneMappingExposure = mood.exposure;

      air.intensity = mood.airPower + sky.flash * 0.7;
      air.color.copy(mood.air).lerp(sky.flashColour, sky.flash * 0.5);
      air.groundColor.copy(mood.ground);
      moon.color.copy(mood.key);
      moon.intensity = mood.keyPower;
      moon.position.copy(lionAt).add(mood.from);
      moon.target.position.set(lionAt.x, lionAt.y, lionAt.z + 1);
      glow.color.copy(mood.glowColour);
      edge.intensity = mood.edge;
      const go = forward(seen.turn), right = rightOf(seen.turn);
      glow.position.set(lionAt.x - go.x * 1.6 + right.x * 1.8, lionAt.y + 2.3, lionAt.z - go.z * 1.6 + right.z * 1.8);
      if (!game) glow.position.set(lionAt.x + go.x * 2.4 + right.x, lionAt.y + 1.9, lionAt.z + go.z * 2.4 + right.z);
      glow.intensity = mood.glow + 10 * seen.party * (0.5 + 0.5 * Math.sin(time * 12));
      edge.position.set(lionAt.x + go.x * 2.6 - right.x * 2, lionAt.y + 1.6, lionAt.z + go.z * 2.6 - right.z * 2);
      renderer.render(scene, camera);
    },
    // Where the lion's head is, in pixels, for the points that jump out of it.
    headOnScreen: () => {
      screen.copy(lion.root.position).setY(lion.root.position.y + 1.9).project(camera);
      return { x: ((screen.x + 1) / 2) * canvas.clientWidth, y: ((1 - screen.y) / 2) * canvas.clientHeight };
    },
    dispose: () => {
      clear();
      ghost?.dispose();
      lion.dispose();
      extras.dispose();
      effects.dispose();
      [softDot, flagMap, paper, onePoint, ...halo].forEach((one) => one.dispose());
      envelopeLooks.forEach((one) => { one.map.dispose(); one.dispose(); });
      scene.traverse((one) => {
        one.geometry?.dispose();
        [one.material].flat().filter(Boolean).forEach((material) => material.dispose());
      });
      kit.kind.dispose();
      scene.environment.dispose();
      renderer.dispose();
    },
  };

  function off_() {
    return seen.off || 0;
  }
};
