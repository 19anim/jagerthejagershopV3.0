// Fireworks, sparks, smoke and paper: many small points, few drawing calls.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, NormalBlending, Points, ShaderMaterial } from "three";

const roundDot = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d");
  const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.25, "rgba(255,255,255,0.75)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
};

// ---- fireworks, worked out by the graphics card: every star draws a tail of points behind it
const SHELL = `
  attribute vec3 way; attribute float late; attribute float lag;
  uniform float age, lasts, wide, size, dots, droop, rise;
  uniform vec3 near, far_;
  varying vec3 vColour; varying float vLight;
  void main() {
    float now = age - late * 0.08 - lag * (0.055 + droop * 0.075), up = step(age, 0.0);
    float t = clamp(now / lasts, 0.0, 1.0);
    float out_ = 1.0 - pow(1.0 - t, 3.4);
    vec3 at = way * wide * out_;
    at.y -= wide * (0.55 * t * t + droop * 1.15 * pow(t, 1.7));
    // before it opens, the shell climbs with a few sparks behind it
    at = mix(at, vec3(way.x * 0.1, age * rise - lag * 1.4 * late, way.z * 0.1), up);
    vec4 seen = modelViewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * seen;
    float blink = t > 0.55 ? 0.6 + 0.4 * sin(age * 38.0 + late * 90.0) : 1.0;
    float burst = (1.0 - t * t) * step(0.0001, now) * blink * mix(1.0, 0.12, lag);
    vLight = mix(burst, 0.5 * (1.0 - lag), up);
    vColour = mix(mix(near, far_, smoothstep(0.02, 0.4, t + lag * 0.16)), near, up);
    gl_PointSize = dots * size * (0.35 + 0.65 * out_) * (1.0 - 0.4 * t) * mix(1.0, 0.42, lag) / -seen.z;
  }`;
const SHELL_COLOUR = `
  uniform sampler2D dot_; uniform float dim; varying vec3 vColour; varying float vLight;
  void main() { float a = texture2D(dot_, gl_PointCoord).a; gl_FragColor = vec4(vColour * (0.55 + a * 0.9), a * vLight * dim); if (gl_FragColor.a < 0.01) discard; }`;
const PAIRS = [["#fff2c0", "#ff9b2e"], ["#ffd9d0", "#ff2f2f"], ["#e6fff6", "#20e0a8"], ["#fff6d8", "#ffc93a"], ["#ffe0f2", "#ff4aa0"], ["#e4f0ff", "#4f9cff"], ["#f4e6ff", "#b06bff"]];
const RIVER = -0.42, CLIMB = 0.55; // seconds from the first spark to the burst

// Where the stars of a shell fly: a ball, a ball in a ball, a tilted ring, a few thick arms.
const SHAPES = [
  (i, n, y, a) => { const r = Math.sqrt(1 - y * y), k = 0.94 + 0.08 * Math.sin(i * 7.7); return [Math.cos(a) * r * k, y * k, Math.sin(a) * r * k]; },
  (i, n, y, a) => { const r = Math.sqrt(1 - y * y), k = i % 3 ? 1 : 0.48; return [Math.cos(a) * r * k, y * k, Math.sin(a) * r * k]; },
  (i, n) => { const a = (i / n) * Math.PI * 2 * (i % 4 ? 1 : -1), k = i % 4 ? 1 : 0.35; return [Math.cos(a) * k, Math.sin(a) * 0.42 * k, Math.sin(a) * 0.9 * k]; },
  (i) => { const arm = i % 14, y = 0.2 + 0.7 * Math.abs(Math.sin(arm * 5.3)), a = arm * 2.4, r = Math.sqrt(1 - y * y), k = 0.82 + 0.2 * Math.sin(i * 3.1), off = 0.06; return [(Math.cos(a) * r + off * Math.sin(i * 9.1)) * k, (y + off * Math.sin(i * 5.7)) * k, (Math.sin(a) * r + off * Math.sin(i * 7.3)) * k]; },
];

const createFireworks = (scene, dot, low) => {
  const stars = low ? 70 : 150, tail = low ? 4 : 7, shells = [];
  const shapes = SHAPES.map((shape) => {
    const count = stars * tail, geometry = new BufferGeometry(), way = new Float32Array(count * 3), late = new Float32Array(count), lag = new Float32Array(count);
    for (let i = 0; i < stars; i += 1) {
      const to = shape(i, stars, 1 - (2 * (i + 0.5)) / stars, i * 2.39996), own = Math.abs(Math.sin(i * 91.7));
      for (let k = 0; k < tail; k += 1) {
        way.set(to, (i * tail + k) * 3);
        late[i * tail + k] = own;
        lag[i * tail + k] = k / (tail - 1);
      }
    }
    geometry.setAttribute("position", new BufferAttribute(way, 3));
    geometry.setAttribute("way", new BufferAttribute(way, 3));
    geometry.setAttribute("late", new BufferAttribute(late, 1));
    geometry.setAttribute("lag", new BufferAttribute(lag, 1));
    return geometry;
  });
  for (let i = 0; i < 10; i += 1) {
    const uniforms = { age: { value: 0 }, lasts: { value: 2 }, wide: { value: 8 }, size: { value: 1 }, dots: { value: 800 }, droop: { value: 0 }, rise: { value: 20 }, near: { value: new Color() }, far_: { value: new Color() }, dot_: { value: dot } };
    const [points, twin] = [1, 0.75].map((dim) => {
      const one = new Points(shapes[0], new ShaderMaterial({ vertexShader: SHELL, fragmentShader: SHELL_COLOUR, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...uniforms, dim: { value: dim } } }));
      one.frustumCulled = false;
      one.visible = false;
      scene.add(one);
      return one;
    });
    twin.scale.y = -1; // its reflection, which the water is drawn over
    twin.renderOrder = -1;
    shells.push({ points, twin, uniforms, from: -9, lit: true });
  }
  let next = 0, flash = 0;
  const flashColour = new Color();
  return {
    burst: ({ x, y, z }, time, { wide = 8, long = 2.3, pair = Math.floor(Math.random() * PAIRS.length), size = 1, shape = Math.floor(Math.random() * 5), mirrored = false } = {}) => {
      const shell = shells[next % shells.length], isWillow = shape === 4;
      next += 1;
      Object.assign(shell, { from: time + CLIMB, lit: false, mirrored });
      [shell.points, shell.twin].forEach((one, i) => {
        one.geometry = shapes[isWillow ? 0 : shape];
        one.position.set(x, i ? RIVER * 2 - y : y, z);
        one.rotation.y = next * 1.7;
      });
      const { uniforms } = shell;
      uniforms.wide.value = wide;
      uniforms.lasts.value = isWillow ? long * 1.5 : long;
      uniforms.droop.value = isWillow ? 1 : 0;
      uniforms.rise.value = Math.min(30, y * 1.1);
      uniforms.size.value = size * (0.4 + wide * 0.042);
      uniforms.near.value.set(PAIRS[isWillow ? 0 : pair][0]);
      uniforms.far_.value.set(PAIRS[isWillow ? 0 : pair][1]);
    },
    update: (dt, time, height) => {
      flash = Math.max(0, flash - dt * 2.4);
      shells.forEach((shell) => {
        const { points, twin, uniforms, from } = shell, age = time - from;
        points.visible = age > -CLIMB - 0.1 && age < uniforms.lasts.value + 0.4;
        twin.visible = points.visible && Boolean(shell.mirrored);
        if (!points.visible) return;
        uniforms.age.value = age;
        uniforms.dots.value = height * 0.62;
        if (age < 0 || shell.lit) return;
        shell.lit = true;
        flash = 1;
        flashColour.copy(uniforms.far_.value);
      });
      return { flash, flashColour };
    },
    dispose: () => {
      shapes.forEach((geometry) => geometry.dispose());
      shells.forEach(({ points, twin }) => [points, twin].forEach((one) => one.material.dispose()));
    },
  };
};

// ---- a pool of points moved one by one
const LOOSE = `
  attribute vec4 look; attribute float big; uniform float dots; varying vec4 vLook;
  void main() { vec4 seen = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * seen; gl_PointSize = min(big * dots / -seen.z, dots * 0.028); vLook = look; }`;
const LOOSE_COLOUR = `
  uniform sampler2D dot_; uniform float paper; varying vec4 vLook;
  void main() {
    float a = paper > 0.5 ? step(max(abs(gl_PointCoord.x - 0.5) * 1.5, abs(gl_PointCoord.y - 0.5)), 0.42) : texture2D(dot_, gl_PointCoord).a;
    gl_FragColor = vec4(vLook.rgb, vLook.a * a); if (gl_FragColor.a < 0.012) discard;
    #include <colorspace_fragment>
  }`;

const createPool = (scene, dot, size, { glow, paper }) => {
  const at = new Float32Array(size * 3), look = new Float32Array(size * 4), big = new Float32Array(size), bits = Array.from({ length: size }, () => ({ left: 0 }));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(at, 3));
  geometry.setAttribute("look", new BufferAttribute(look, 4));
  geometry.setAttribute("big", new BufferAttribute(big, 1));
  const material = new ShaderMaterial({ vertexShader: LOOSE, fragmentShader: LOOSE_COLOUR, transparent: true, depthWrite: false, blending: glow ? AdditiveBlending : NormalBlending, uniforms: { dot_: { value: dot }, dots: { value: 800 }, paper: { value: paper ? 1 : 0 } } });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  let next = 0;
  return {
    // `life` in seconds, `fall` metres a second squared, `grow` how much bigger it is at the end
    add: (x, y, z, vx, vy, vz, { life = 1, colour, size: wide = 0.1, fall = 6, drag = 1, grow = 0, light = 1 }) => {
      Object.assign(bits[next], { x, y, z, vx, vy, vz, left: life, life, colour, wide, fall, drag, grow, light, spin: Math.random() * 6 });
      next = (next + 1) % size;
    },
    update: (dt, time, height) => {
      material.uniforms.dots.value = height * 1.1;
      bits.forEach((bit, i) => {
        if (bit.left <= 0) { big[i] = 0; look[i * 4 + 3] = 0; return; }
        bit.left -= dt;
        const slow = Math.exp(-bit.drag * dt), old = 1 - Math.max(0, bit.left) / bit.life;
        bit.vx *= slow; bit.vz *= slow;
        bit.vy = bit.vy * slow - bit.fall * dt;
        bit.x += bit.vx * dt; bit.y += bit.vy * dt; bit.z += bit.vz * dt;
        at[i * 3] = bit.x + (paper ? 0.05 * Math.sin(time * 5 + bit.spin) : 0); at[i * 3 + 1] = bit.y; at[i * 3 + 2] = bit.z;
        const { r, g, b } = bit.colour, shine = paper ? 0.55 + 0.45 * Math.abs(Math.sin(time * 7 + bit.spin)) : 1;
        look[i * 4] = r * shine; look[i * 4 + 1] = g * shine; look[i * 4 + 2] = b * shine;
        look[i * 4 + 3] = bit.light * (glow ? 1 - old * old : Math.min(1, (1 - old) * 2.2) * Math.min(1, old * 8 + 0.2));
        big[i] = bit.wide * (1 + bit.grow * old);
      });
      geometry.attributes.position.needsUpdate = geometry.attributes.look.needsUpdate = geometry.attributes.big.needsUpdate = true;
    },
    dispose: () => { geometry.dispose(); material.dispose(); },
  };
};

const any = (n) => (Math.random() - 0.5) * 2 * n;
const GOLD = new Color("#ffc04a"), ORANGE = new Color("#ff7a24"), WHITE = new Color("#fff3d6"), SMOKE = new Color("#8d8a92"), MAI = new Color("#ffcf26"), DROP = new Color("#cfe6ea"), BREEZE = new Color("#ffe9c4"), PAPER = ["#ff3b30", "#ffc83d", "#ff8fb6", "#2fd0b0", "#fff0d0"].map((c) => new Color(c));

export const createEffects = (scene, low) => {
  const dot = roundDot(), many = low ? 0.5 : 1;
  const sky = createFireworks(scene, dot, low);
  const sparks = createPool(scene, dot, low ? 260 : 620, { glow: true });
  const smoke = createPool(scene, dot, low ? 60 : 150, {});
  const paper = createPool(scene, dot, low ? 140 : 360, { paper: true });
  return {
    burst: sky.burst,
    dust: ({ x, y, z }, n = 14) => {
      for (let i = 0; i < n * many; i += 1) {
        const a = (i / n / many) * 6.28;
        smoke.add(x + Math.cos(a) * 0.3, y + 0.05, z + Math.sin(a) * 0.3, Math.cos(a) * 1.3, 0.35 + any(0.2), Math.sin(a) * 1.3, { life: 0.7, colour: SMOKE, size: 0.42, fall: -0.3, drag: 4, grow: 1.4, light: 0.26 });
      }
    },
    sparkle: ({ x, y, z }, n = 26, speed = 3.2) => {
      for (let i = 0; i < n * many; i += 1) sparks.add(x + any(0.2), y + any(0.1), z + any(0.2), any(speed), Math.random() * speed * 1.2, any(speed), { life: 0.5 + Math.random() * 0.5, colour: i % 3 ? GOLD : WHITE, size: 0.1 + Math.random() * 0.09, fall: 7, drag: 1.4 });
    },
    trail: ({ x, y, z }) => sparks.add(x + any(0.3), y + any(0.3), z + any(0.3), any(0.4), any(0.4), any(0.4), { life: 0.8, colour: Math.random() > 0.4 ? GOLD : ORANGE, size: 0.16, fall: 1.2, drag: 1 }),
    // what a rocket leaves behind
    tail: ({ x, y, z }, way) => {
      for (let i = 0; i < 2; i += 1) sparks.add(x + any(0.05), y + any(0.05), z + any(0.05), any(0.7) - way.x * 3, any(0.7) - way.y * 3, any(0.7) - way.z * 3, { life: 0.42, colour: i ? ORANGE : WHITE, size: 0.2, fall: 3, drag: 2 });
      if (Math.random() < 0.35) smoke.add(x, y, z, any(0.2), any(0.2), any(0.2), { life: 0.9, colour: SMOKE, size: 0.24, fall: -0.2, drag: 1, grow: 2, light: 0.22 });
    },
    splash: ({ x, y, z }, n = 24) => {
      for (let i = 0; i < n * many; i += 1) {
        const a = Math.random() * 6.28, out = Math.random();
        smoke.add(x + Math.cos(a) * 0.2, y + 0.05, z + Math.sin(a) * 0.2, Math.cos(a) * out * 2.2, 1 + Math.random() * (n > 10 ? 4.6 : 1.2), Math.sin(a) * out * 2.2, { life: 0.55 + Math.random() * 0.4, colour: DROP, size: 0.09 + Math.random() * 0.1, fall: 9, drag: 0.6, light: 0.7 });
      }
    },
    // the wind of a fan
    gust: ({ x, y, z }) => sparks.add(x + any(0.6), y + 0.6, z + any(0.6), any(0.5), 3 + Math.random() * 2.4, any(0.5), { life: 0.6, colour: BREEZE, size: 0.16, fall: 1, drag: 1.4, light: 0.8 }),
    crackers: ({ x, y, z }, n = 6) => {
      for (let i = 0; i < n * many; i += 1) {
        sparks.add(x + any(0.4), y + any(0.5), z + any(0.4), any(4), any(4), any(4), { life: 0.28, colour: i % 2 ? WHITE : ORANGE, size: 0.24, fall: 3, drag: 3 });
        if (i % 2 === 0) paper.add(x + any(0.3), y + any(0.3), z + any(0.3), any(2.4), Math.random() * 2.6, any(2.4), { life: 1.5, colour: PAPER[0], size: 0.05, fall: 4, drag: 1.6 });
      }
      smoke.add(x + any(0.4), y + any(0.4), z + any(0.4), any(0.4), 0.7, any(0.4), { life: 1.6, colour: SMOKE, size: 0.8, fall: -0.2, drag: 1.2, grow: 1.6, light: 0.3 });
    },
    confetti: ({ x, y, z }, n = 60) => {
      for (let i = 0; i < n * many; i += 1) paper.add(x + any(1.2), y + Math.random(), z + any(1.2), any(3), 2 + Math.random() * 4, any(3), { life: 2.6, colour: PAPER[i % PAPER.length], size: 0.07 + Math.random() * 0.05, fall: 3.4, drag: 1.5 });
    },
    // petals and glowing ash that float past all the time
    drift: ({ x, y, z }, petal) => (petal ? paper : sparks).add(x + any(7), y + 2 + Math.random() * 3, z + any(7), any(0.5), petal ? -0.4 : 0.3, any(0.5), petal ? { life: 5, colour: Math.random() < 0.8 ? MAI : PAPER[2], size: 0.075, fall: 0.12, drag: 0.4 } : { life: 4, colour: ORANGE, size: 0.07, fall: -0.1, drag: 0.4, light: 0.8 }),
    update: (dt, time, height) => {
      [sparks, smoke, paper].forEach((pool) => pool.update(dt, time, height));
      return sky.update(dt, time, height);
    },
    dispose: () => {
      [sky, sparks, smoke, paper].forEach((one) => one.dispose());
      dot.dispose();
    },
  };
};
