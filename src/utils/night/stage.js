// Draws one moment of the shift. All it knows comes from the game object of engine.js and the clock,
// so it can be asked for any moment at any time. Nothing here changes the rules.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, Color, FogExp2, FrontSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFSoftShadowMap, PerspectiveCamera,
  PMREMGenerator, PointLight, RepeatWrapping, Scene, SpotLight, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import peopleUrl from "../../assets/night/people.glb?url";
import streetUrl from "../../assets/night/street.glb?url";
import wall from "../../assets/night/wall.webp";
import wallBumps from "../../assets/night/wall-bumps.webp";
import wallGloss from "../../assets/night/wall-gloss.webp";
import ground from "../../assets/night/ground.webp";
import groundBumps from "../../assets/night/ground-bumps.webp";
import groundWater from "../../assets/night/ground-water.webp";
import wood from "../../assets/shop3d-textures/dark_wood_diff.webp";
import { DOOR, createAlley, selfLit } from "./alley";
import { CLOSE_TICKS } from "./engine";
import { createPerson, createThing } from "./figures";

const START = -11.6;
const STOP = -2.7; // just outside, so nobody stands in the way of the door
const LIFT = 26; // ticks for the door to go up again
const EYE = { x: 0, y: 1.62, z: 0.95 };

// Every file is fetched once; a weak device does without the bumps.
const kept = {};
const once = (url, load) => {
  kept[url] ||= load().catch((error) => {
    delete kept[url]; // try again next time
    throw error;
  });
  return kept[url];
};
const loadModel = (url) => once(url, () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(({ scene }) => scene));
const loadMap = (url, colour) => once(url, () => new TextureLoader().loadAsync(url).then((map) => {
  if (colour) map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 8;
  return map;
}));
export const loadNight = async (low) => {
  const files = { wall: [wall, true], wallGloss: [wallGloss], ground: [ground, true], groundWater: [groundWater], wood: [wood, true], ...(!low && { wallBumps: [wallBumps], groundBumps: [groundBumps] }) };
  const [people, street, ...maps] = await Promise.all([loadModel(peopleUrl), loadModel(streetUrl), ...Object.values(files).map((file) => loadMap(...file))]);
  return { people, street, maps: Object.fromEntries(Object.keys(files).map((name, i) => [name, maps[i]])) };
};

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

// How far along the alley somebody is: quick at first, slower at the door.
const along = (p) => 1 - (1 - clamp(p)) ** 1.4;

// How far down the door is at a (fractional) tick, 0 to 1.
export const doorAt = ({ shutAt, openAt, pressedAt }, tick) => {
  if (shutAt) {
    if (tick < shutAt) return clamp((tick - pressedAt) / CLOSE_TICKS) ** 2;
    return 1;
  }
  return openAt ? 1 - smooth(clamp((tick - openAt) / LIFT)) : 0;
};

// The lamps go out twice while somebody walks up. Honest people have bad lamps too, so the lamps alone
// say nothing; what stands there in between does.
const blinkAt = ({ tell, ask, from, arrive }, tick) => {
  if (tell !== "flicker" && ask % 4 !== 0) return { power: 1, changed: false };
  const p = (tick - from) / (arrive - from);
  for (const at of [0.42, 0.62, 0.76]) {
    const t = (p - at) * (arrive - from);
    if (t >= 0 && t < 5) return { power: 0.06, changed: false };
    if (t >= 5 && t < 14) return { power: 0.75, changed: tell === "flicker" };
    if (t >= 14 && t < 18) return { power: 0.04, changed: false };
  }
  return { power: 1, changed: false };
};

// What wet cloth, brass and paint have to mirror: a dark street with a few bright things in it.
const createReflections = (renderer) => {
  const scene = new Scene();
  const block = (color, power, size, at, side = FrontSide) => {
    const one = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side }));
    one.position.set(...at);
    scene.add(one);
  };
  block("#16232a", 1, [12, 8, 24], [0, 2, 0], BackSide);
  block("#ffc987", 26, [0.9, 0.2, 0.9], [1.4, 4.4, 1]);
  block("#ffd49a", 16, [0.9, 0.2, 0.9], [-1.6, 4.6, -4]);
  block("#ff3d6e", 7, [0.1, 1, 2], [4.6, 3, -1]);
  block("#35e0c0", 5, [0.1, 1, 2.4], [-4.8, 3, -4]);
  block("#ffb066", 9, [2.6, 2.4, 0.1], [0, 1.4, 9]); // the shop's own door, warm, in front of everybody
  block("#7fb4cc", 4, [4, 5, 0.1], [0, 2, -11]);
  const maker = new PMREMGenerator(renderer);
  const { texture } = maker.fromScene(scene, 0.03);
  maker.dispose();
  scene.traverse((one) => { one.geometry?.dispose(); one.material?.dispose(); });
  return texture;
};

export const createStage = (canvas, { people, street, maps }, { low, calm }) => {
  const renderer = new WebGLRenderer({ canvas, antialias: !low, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.background = new Color("#060b0e");
  scene.fog = new FogExp2("#0a1519", 0.078);
  const camera = new PerspectiveCamera(50, 1, 0.05, 40);

  scene.environment = createReflections(renderer);

  const alley = createAlley({ street, maps, low });
  scene.add(alley.world);

  const sky = new HemisphereLight("#6d93a6", "#1a1512", 0.55);
  const farLamp = new SpotLight("#ffd49a", 90, 11, 0.75, 0.8, 1.7);
  farLamp.position.set(-1.05, 3.45, -9);
  farLamp.target.position.set(0, 0, -8.6);
  const nearLamp = new SpotLight("#ffc987", 80, 9, 0.85, 0.8, 1.7);
  nearLamp.position.set(1.05, 3.3, -4.9);
  nearLamp.target.position.set(0, 0.3, -4.3);
  if (!low) {
    nearLamp.castShadow = true;
    nearLamp.shadow.mapSize.set(1024, 1024);
    nearLamp.shadow.bias = -0.002;
  }
  const doorLight = new PointLight("#ffdcae", 7, 5.5, 1.6); // so that a face at the door can be read
  doorLight.position.set(0.25, 2.05, -1.45);
  const room = new PointLight("#ffb066", 4.5, 5, 1.7);
  room.position.set(-1.1, 2.2, 0.5);
  const pink = new PointLight("#ff3d6e", 5.5, 5, 1.6);
  pink.position.set(1.3, 2.3, -6.3);
  const back = new PointLight("#7fb4cc", 26, 9, 1.4); // from the street behind, to cut people out of the dark
  back.position.set(0, 2.6, -14);
  scene.add(sky, farLamp, farLamp.target, nearLamp, nearLamp.target, doorLight, room, pink, back);

  // The upside-down people are out of reach of the lamps, so they bring some light of their own; the
  // creature a little more, because what the puddle shows has to be readable from the door.
  const wetMaterials = new Map();
  const wetOne = (material, thing) => {
    if (material.emissiveIntensity > 1) return material; // the eyes glow already
    const key = `${material.uuid}${thing}`;
    if (!wetMaterials.has(key)) wetMaterials.set(key, selfLit(material, thing ? "#b9e4f2" : "#8fa3ac", thing ? 2.4 : 0.5));
    return wetMaterials.get(key);
  };
  const part = (wet) => (name) => {
    const one = people.getObjectByName(name).clone();
    one.traverse((child) => {
      child.castShadow = !low && !wet;
      if (child.material?.emissiveIntensity > 1) child.material.emissiveIntensity = 2.4; // more washes out to white
      if (wet && child.isMesh) child.material = wetOne(child.material, name.startsWith("thing"));
    });
    return one;
  };
  const cast = (wet) => ({ person: createPerson(part(wet)), thing: createThing(part(wet)) });
  const real = cast(false), wet = cast(true);
  const under = new Group(); // the same people upside down, seen through the puddles
  under.scale.y = -1;
  under.add(wet.person.root, wet.thing.root);
  scene.add(real.person.root, real.thing.root, under);

  const shiny = new Set();
  scene.traverse(({ material }) => { if (material?.isMeshStandardMaterial) shiny.add(material); });

  let dressed = null, base = { fov: 50, z: EYE.z };
  const hide = () => [real, wet].forEach(({ person, thing }) => { person.root.visible = thing.root.visible = false; });
  const place = (figure, x, z, turn) => {
    figure.root.visible = true;
    figure.root.position.x = x;
    figure.root.position.z = z;
    figure.root.rotation.y = turn;
  };

  // Behind the menu something waits under the far lamp, and is gone when the light is steady.
  const drawIdle = (time) => {
    const beat = time % 7.5;
    const dark = (beat > 3 && beat < 3.12) || (beat > 3.5 && beat < 3.62);
    const there = beat >= 3.12 && beat <= 3.5;
    if (there) {
      [real, wet].forEach(({ thing }) => {
        thing.root.position.y = 0;
        place(thing, -0.1, -7.6, 0.1);
        thing.pose(0, 0, time);
      });
    }
    return dark ? 0.05 : 1;
  };

  // It ends with its skull filling the doorway, at the height of the player's eyes.
  const jump = (lunge) => mix(STOP, base.z - 0.9, lunge ** 1.6);

  const drawVisitor = (game, tick, time, lunge) => {
    const { visitor } = game;
    if (dressed !== visitor) {
      dressed = visitor;
      real.person.dress(visitor);
      wet.person.dress(visitor);
    }
    const { kind, tell, ask, from, arrive, follow, outcome, settledAt } = visitor;
    const p = (tick - from) / (arrive - from);
    const blink = blinkAt(visitor, tick);
    const behindDoor = (outcome === "refused" || outcome === "blocked") && !visitor.inside;
    const line = (ask % 7) / 7 - 0.43; // everybody walks a slightly different line
    const way = along(p);
    const inside = clamp((tick - arrive) / 46);
    const z = mix(START, STOP, way) + inside * 2.7;
    const x = mix(line, 0, way) - inside ** 2 * 1.9;
    const stride = z * 4.3;
    const pace = clamp((1.7 * 60 * 9.8) / (arrive - from) / 3.4, 0.6, 2);

    if (!(behindDoor && tick > settledAt + 2) && inside < 1) {
      const changed = blink.changed || lunge > 0;
      [real, wet].forEach((side) => {
        const isThing = kind === "creature" && (changed || (side === wet && tell === "reflection"));
        if (isThing) {
          side.thing.pose(stride, 1, time, lunge > 0 ? 1 : 0);
          place(side.thing, x, lunge > 0 ? jump(lunge) : z, 0);
          side.thing.root.position.y = -0.16 * lunge;
        } else {
          side.person.pose(stride, outcome === "caught" ? 0 : pace, time);
          place(side.person, x, z, 0);
        }
      });
    }
    if (follow && !(outcome === "blocked" && tick > game.shutAt) && !(behindDoor && tick > settledAt + 2)) {
      const q = 1 - (follow - tick) / (arrive - from);
      if (q > 0) {
        const its = mix(START, STOP, along(q));
        [real, wet].forEach(({ thing }) => {
          thing.pose(its * 4.3, 1, time, lunge > 0 ? 1 : clamp((tick - arrive) / 50) * 0.8);
          place(thing, mix(0.22, 0, clamp(q)), lunge > 0 ? jump(lunge) : its, 0);
          thing.root.position.y = -0.16 * lunge;
        });
      }
    }
    return blink.power;
  };

  const head = new Vector3();

  return {
    resize: () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.75));
      renderer.setSize(width, height, false);
      const aspect = width / height;
      // The door has to fit: a phone held upright steps back, a wide screen comes closer.
      base = aspect < 0.8 ? { fov: 58, z: 1.55 } : aspect < 1.2 ? { fov: 54, z: 1.2 } : { fov: 50, z: EYE.z };
      camera.aspect = aspect;
      camera.fov = base.fov;
      camera.updateProjectionMatrix();
    },
    // `game` null shows the alley behind the menu. `shake` 0 to 1, `lunge` 0 to 1 when something got in,
    // `dawn` 0 to 1 when the shift was won, `dark` 0 to 1 puts the lights out.
    draw: ({ game, tick, time, shake = 0, lunge = 0, dawn = 0, dark = 0, bang = 0 }) => {
      hide();
      let power = 1;
      if (!game) power = drawIdle(time);
      else if (game.visitor) power = drawVisitor(game, tick, time, lunge);
      power *= 1 - dark;
      const hum = Math.sin(time * 1.7) > 0.96 && Math.sin(time * 53) > 0 ? 0.2 : 1;
      alley.light(power, hum * (1 - dark * 0.8));
      alley.rain.material.uniforms.light.value *= 1 - dawn; // the rain is over by morning
      farLamp.intensity = 90 * power;
      nearLamp.intensity = 80 * power;
      doorLight.intensity = 7 * (0.25 + 0.75 * power) * (1 - dark * 0.85);
      room.intensity = 4.5 * (1 - dark * 0.8);
      room.position.set(mix(-1.1, 0.25, lunge), mix(2.2, 0.95, lunge), mix(0.5, base.z - 0.15, lunge)); // lights the skull from below
      pink.intensity = 5.5 * hum;
      back.intensity = 26 + dawn * 60;
      sky.intensity = 0.55 + dawn * 1.7;
      sky.color.set("#6d93a6").lerp(new Color("#ffc08a"), dawn);
      scene.background.set("#060b0e").lerp(new Color("#a5694a"), dawn);
      scene.fog.color.set("#0a1519").lerp(new Color("#8d5f4c"), dawn);

      shiny.forEach((material) => { material.envMapIntensity = (0.12 + 0.43 * power) * (1 - dark * 0.7) + dawn * 0.5; });
      const { arrive = 0, outcome } = game?.visitor || {};
      const rung = (tick - arrive) / 60;
      alley.bell.rotation.z = rung > 0 && rung < 2 && !outcome ? 0.3 * Math.sin(rung * 26) * Math.exp(-rung * 2.4) : 0;

      const down = game ? doorAt(game, tick) : 0;
      const rattle = bang * (calm ? 0.3 : 1);
      alley.shutter.position.y = (1 - down) * (DOOR.height + 0.06);
      alley.shutter.position.x = rattle * 0.014 * Math.sin(time * 90);
      alley.shutter.position.z = DOOR.z - 0.05 + rattle * 0.03 * Math.abs(Math.sin(time * 38));
      alley.rain.material.uniforms.time.value = time;

      const s = calm ? 0 : shake;
      const breath = calm ? 0 : 1;
      camera.position.set(
        EYE.x + breath * 0.02 * Math.sin(time * 0.6) + s * 0.05 * Math.sin(time * 71),
        EYE.y + breath * 0.012 * Math.sin(time * 1.1) + s * 0.05 * Math.sin(time * 83),
        base.z
      );
      camera.lookAt(0, lunge > 0 ? 1.6 : 0.95, -6);
      renderer.render(scene, camera);
      return power; // of the lamps, for the sound of them going out
    },
    // Where the speech bubble goes, in pixels, or null when nobody is there to speak.
    mouth: () => {
      const { root } = real.person;
      if (!root.visible) return null;
      head.set(root.position.x, 1.78 * root.scale.y, root.position.z).project(camera);
      return { x: ((head.x + 1) / 2) * canvas.clientWidth, y: ((1 - head.y) / 2) * canvas.clientHeight };
    },
    dispose: () => {
      scene.traverse((one) => {
        one.geometry?.dispose();
        [one.material].flat().filter(Boolean).forEach((material) => {
          material.map?.dispose();
          ["alphaMap", "normalMap", "roughnessMap"].forEach((key) => material[key]?.dispose());
          material.dispose();
        });
      });
      scene.environment.dispose();
      renderer.dispose();
    },
  };
};
