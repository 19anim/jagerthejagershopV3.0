// The lion of a friend, as a see-through shape of light that climbs beside the player's own. It follows
// its own game object of engine.js. It never stands on the player's posts: it has a lane next to them,
// on the side away from the camera, and grows faint when something else has to be seen.
import { CanvasTexture, CircleGeometry, Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace, ShaderMaterial, Sprite, SpriteMaterial, Vector3 } from "three";
import { forward, rightOf } from "./course";
import { CLIMB_TICKS, FALL_TICKS, JUMPS } from "./engine";
import { SKINS, createLion } from "./figure";

const { clamp, damp, lerp, smoothstep } = MathUtils;
export const GHOST_COLOUR = "#9ff3e6";
const BODY = "#1fb3a8";
const SOLID = 0.86, FAINT = 0.14; // how much of it is seen: as a rule, and with something in the way
const FORK = 1.2; // the posts of a fork stand this far from the middle of the way
const LANES = { wide: 2, narrow: 1.3, menu: 0.8 };
const BEHIND = 2.1; // in the menu it looks over the shoulder of the player's lion
const LIGHTS = { white: "#ffffff", fur: "#a9f5e8", tuft: "#8feee0", eye: "#0b2f36", mouth: "#14494d", shoe: "#3c9a95", mirror: "#ffffff", gold: "#ffe9a8" };

const spirit = (colour, power) => new ShaderMaterial({
  transparent: true,
  side: DoubleSide,
  uniforms: { body: { value: new Color(colour) }, edge: { value: new Color("#f2fffb") }, power },
  vertexShader: `
    varying vec3 vFace, vEye;
    void main() {
      vec4 at = modelViewMatrix * vec4(position, 1.0);
      vFace = normalMatrix * normal;
      vEye = -at.xyz;
      gl_Position = projectionMatrix * at;
    }`,
  fragmentShader: `
    uniform vec3 body, edge; uniform float power;
    varying vec3 vFace, vEye;
    void main() {
      vec3 face = normalize(vFace) * (gl_FrontFacing ? 1.0 : -1.0);
      float rim = 1.0 - abs(dot(face, normalize(vEye)));
      rim *= rim;
      vec3 lit = body * (0.72 + 0.34 * face.y); // light from above, or it would have no shape
      gl_FragColor = vec4(mix(lit, edge, rim * 0.55), power * (0.82 + 0.18 * rim));
      #include <colorspace_fragment>
    }`,
});

const createLabel = (text, font) => {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  c.font = font;
  const wide = Math.ceil(c.measureText(text).width) + 56;
  [canvas.width, canvas.height] = [wide, 76];
  c.font = font;
  c.fillStyle = "rgba(8,38,42,0.82)";
  c.beginPath();
  c.roundRect(3, 3, wide - 6, 70, 35);
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = GHOST_COLOUR;
  c.stroke();
  c.fillStyle = "#eafffa";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, wide / 2, 40);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const label = new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  label.scale.set((0.36 * wide) / 76, 0.36, 1);
  label.renderOrder = 4;
  return label;
};

/** `high(reach)` is how high a jump goes, `dot` a soft round picture. */
export const createGhost = (model, { skin, name, low, dot, high, font }) => {
  const root = new Group(), power = { value: 0 }, tint = new Color(SKINS[skin].main), own = [];
  // Mostly light, with a little of the friend's own colours in it.
  const colourOf = (kind) => LIGHTS[kind] || `#${new Color(BODY).lerp(kind === "main" || kind === "cloth" ? tint : new Color(SKINS[skin].second), 0.24).getHexString()}`;
  const made = {};
  const lion = createLion(model, { skin, low: true, spirit: (kind) => (made[kind] ||= spirit(colourOf(kind), power)) });
  // Its shape is drawn first without colour, so that its far side does not shine through the near one.
  const shape = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide, transparent: true });
  const solid = [];
  lion.root.traverse((one) => { if (one.isMesh) solid.push(one); });
  solid.forEach((one) => {
    one.renderOrder = 3;
    if (low) return;
    const first = new Mesh(one.geometry, shape);
    first.renderOrder = 2;
    first.frustumCulled = one.frustumCulled;
    one.add(first);
  });

  const disc = new Group();
  const glow = new Mesh(new PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: dot, color: GHOST_COLOUR, transparent: true, depthWrite: false, toneMapped: false }));
  const pad = new Mesh(new CircleGeometry(0.56, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#d8fff6", transparent: true, depthWrite: false, toneMapped: false }));
  const ring = new Mesh(new RingGeometry(0.56, 0.62, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, toneMapped: false }));
  [glow, pad, ring].forEach((one, i) => { one.position.y = i * 0.006; one.renderOrder = 1; own.push(one.geometry, one.material); });
  disc.add(glow, pad, ring);
  const label = createLabel(name, font);
  root.add(lion.root, disc, label);
  own.push(shape, label.material.map, label.material);

  const at = new Vector3(), last = new Vector3(), settle = new Vector3(), here = new Vector3(), next = new Vector3(), padAt = new Vector3();
  const seen = { side: 0, mode: "", turn: 0, off: 0, stretchedAt: 0, pad: 1, skipped: 0, odd: false };

  const anchor = ({ start, steps }, jump, lane, to) => {
    const step = jump < 0 ? null : steps[Math.min(jump, JUMPS - 1)], middle = step?.middle || start;
    const right = rightOf(middle.turn), aside = seen.side * (lane + (step?.posts.length > 1 ? FORK : 0));
    return to.set(middle.x + right.x * aside, middle.y, middle.z + right.z * aside);
  };

  return {
    root,
    restart: () => {
      Object.assign(seen, { side: 0, mode: "", stretchedAt: 0, pad: 1 });
      settle.set(0, 0, 0);
      power.value = 0;
    },
    // `game` is the friend's, null behind the menu; `own` is the player's. `side` is where there is room
    // (1 right, -1 left), `narrow` a phone held upright.
    draw: ({ game, tick, dt, time, beat, plan, player, side, narrow, eye }) => {
      const lane = !game ? LANES.menu : narrow ? LANES.narrow : LANES.wide;
      if (!seen.side || power.value < 0.03) seen.side = side;
      const jump = game?.jump ?? 0, mode = game?.mode ?? "menu", isOut = Boolean(game?.over) && game.ending !== "top";
      const passed = game ? tick - game.since : 0;
      anchor(plan, jump - 1, lane, here);
      anchor(plan, jump, lane, next);
      const way = jump >= JUMPS || !game ? forward((plan.steps[jump - 1]?.middle || plan.start).turn) : { x: next.x - here.x, z: next.z - here.z };
      let turn = Math.atan2(way.x, way.z), goal = SOLID, pitch = 0, onPad = true;
      if (!game) {
        here.x -= (way.x / Math.hypot(way.x, way.z)) * BEHIND;
        here.z -= (way.z / Math.hypot(way.x, way.z)) * BEHIND;
      }
      at.copy(here);

      if (!game) lion.pose((time + 3) % 8 > 6.4 ? "cheer" : "stand", { dance: 5.2, quick: 7 });
      else if (isOut || mode === "pluck") {
        // Resting where it got to, or plucking its luck.
        lion.pose(mode === "pluck" ? "cheer" : time % 5 > 3.8 ? "cheer" : "stand", { quick: 8, dance: 4 });
        if (isOut) goal *= 0.85;
      } else if (mode === "stand") lion.pose(passed < 10 ? "land" : "stand", { quick: passed < 10 ? 26 : 12 });
      else if (mode === "charge") lion.pose("crouch", { quick: 16, still: true });
      else if (mode === "fly") {
        const { flight } = game, { gap } = game.course[jump];
        if (!flight.stretched) seen.stretchedAt = passed;
        const isStretching = flight.stretched && passed - seen.stretchedAt < 13, q = clamp(passed / flight.ticks, 0, 1);
        const gone = clamp((q * (flight.reach + (flight.stretched ? 600 : 0))) / gap, 0, 1.3);
        at.lerpVectors(here, next, gone);
        at.y = lerp(here.y, next.y, Math.min(1, gone)) + high(flight.reach) * 4 * q * (1 - q);
        lion.pose(flight.hit ? "fall" : isStretching ? "stretch" : q < 0.34 ? "leap" : q < 0.66 ? "glide" : "reach", { quick: isStretching ? 24 : 13 });
        onPad = false;
      } else if (mode === "hang") {
        const size = Math.hypot(way.x, way.z);
        at.copy(next);
        at.x -= (way.x / size) * 0.6;
        at.z -= (way.z / size) * 0.6;
        at.y += game.taps * 0.14;
        lion.pose("hang", { quick: 20, shake: 0.4 + (0.8 * passed) / CLIMB_TICKS });
      } else {
        // A fall: it sinks a little and is gone, and comes back on the post it was going to.
        const t = clamp(passed / FALL_TICKS, 0, 1);
        at.copy(game.flight ? next : here);
        at.y -= 2.2 * t * t;
        pitch = 0.5 * t;
        goal = mode === "lift" ? SOLID * 0.5 : t < 0.35 ? SOLID : 0;
        lion.pose("fall", { quick: 12 });
        onPad = false;
      }

      // No jerk from one thing to the next.
      if (mode !== seen.mode) {
        settle.subVectors(last, at);
        if (!seen.mode || settle.length() > 1.3) settle.set(0, 0, 0);
        seen.mode = mode;
      }
      settle.multiplyScalar(Math.exp(-dt * 10));
      at.add(settle);
      last.copy(at);

      const ahead = jump - (player?.jump ?? 0);
      if (player && !player.over) {
        const isNear = ahead >= 0 && ahead <= 1;
        if (player.course[Math.min(player.jump, JUMPS - 1)].hazard && isNear) goal = Math.min(goal, FAINT);
        else if (ahead < 0) goal *= 0.6;
        if (player.mode === "pluck") goal = Math.min(goal, 0.3);
      }
      if (seen.side !== side) goal = 0; // it changes sides out of sight
      goal *= smoothstep(eye.distanceTo(at), 1.6, 3.4);
      power.value = damp(power.value, goal, goal < power.value ? 11 : 6, dt);
      root.visible = power.value > 0.015;

      const spin = Math.atan2(Math.sin(turn - seen.turn), Math.cos(turn - seen.turn));
      seen.turn += spin * (1 - Math.exp(-dt * 11));
      lion.root.position.copy(at);
      lion.root.position.y += 0.03 * Math.sin(time * 1.9);
      lion.root.rotation.set(pitch, seen.turn, 0, "YXZ");
      padAt.copy(mode === "hang" ? next : here);
      if (onPad || mode === "hang") disc.position.copy(padAt);
      seen.pad = damp(seen.pad, onPad || mode === "hang" ? 1 : 0, 12, dt);
      disc.position.y = disc.position.y - 0.01;
      const shine = power.value / SOLID;
      glow.material.opacity = 0.5 * seen.pad * shine;
      pad.material.opacity = 0.34 * seen.pad * shine;
      ring.material.opacity = 0.9 * seen.pad * shine;
      label.material.opacity = clamp(shine * 1.15, 0, 1);
      label.position.copy(at);
      label.position.y += mode === "hang" ? 1.1 : mode === "pluck" ? 2.75 : 2.35;
      // The cloth is worked out again for every second picture: nobody looks at it that closely.
      seen.skipped += dt;
      seen.odd = !seen.odd;
      if (root.visible && seen.odd) {
        lion.update(seen.skipped, time, { beat });
        seen.skipped = 0;
      }
    },
    dispose: () => {
      root.removeFromParent();
      lion.dispose();
      own.forEach((one) => one.dispose());
    },
  };
};
