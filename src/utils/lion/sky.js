// The sky over the Mekong delta from morning to midnight, the river that mirrors it, and what flies there.
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, Points, ShaderMaterial, SphereGeometry, Vector3 } from "three";

// What the air is like in each stage. `key` is the sun or the moon and `from` where it stands, seen from the lion.
export const MOODS = [
  { // a clear morning in the yard
    top: "#1f6fc4", low: "#a9d6f2", haze: "#d3e3e4", grove: "#5f9468", sun: "#ffe7b0", key: "#fff0d4", air: "#cfe2ff", ground: "#b08a5e", glowColour: "#ffe2b4",
    dense: 0.0085, cloud: 0.75, disc: 1, stars: 0, grown: 1, keyPower: 2.7, airPower: 1.25, exposure: 0.98, glow: 5, edge: 3, mirror: 0.9, lamps: 0.5, through: 0.3, halo: 0.1, from: new Vector3(-5, 10, -5), sunAt: new Vector3(0.55, 0.42, 0.72),
  },
  { // the sun goes down behind the market
    top: "#3d4590", low: "#ff9a58", haze: "#b0726a", grove: "#5a3f56", sun: "#ff7a35", key: "#ffb27c", air: "#9a92cc", ground: "#7d4a38", glowColour: "#ffb066",
    dense: 0.0125, cloud: 0.9, disc: 1, stars: 0.15, grown: 1, keyPower: 1.7, airPower: 0.85, exposure: 1.06, glow: 12, edge: 8, mirror: 0.75, lamps: 1.15, through: 0.14, halo: 0.55, from: new Vector3(5, 7, -4), sunAt: new Vector3(-0.35, 0.09, 0.93),
  },
  { // night on the river; there is no moon at the end of a lunar year
    top: "#071230", low: "#24476a", haze: "#1a3044", grove: "#0e1c26", sun: "#dfe9ff", key: "#bcd4ff", air: "#7f97cc", ground: "#22303c", glowColour: "#ffb066",
    dense: 0.0105, cloud: 0.35, disc: 0, stars: 1, grown: 1, keyPower: 1.5, airPower: 0.75, exposure: 1.12, glow: 16, edge: 12, mirror: 0.55, lamps: 1.35, through: 0.07, halo: 0.62, from: new Vector3(4, 11, -5), sunAt: new Vector3(0.42, 0.36, 0.83),
  },
  { // New Year's Eve over the town
    top: "#0a0b2c", low: "#4a2b55", haze: "#241c38", grove: "#120d1c", sun: "#dfe9ff", key: "#ffd2a0", air: "#8792c4", ground: "#4a2c28", glowColour: "#ffb066",
    dense: 0.0088, cloud: 0.2, disc: 0, stars: 0.8, grown: 0, keyPower: 1.6, airPower: 0.95, exposure: 1.12, glow: 16, edge: 14, mirror: 0.6, lamps: 1.35, through: 0.07, halo: 0.62, from: new Vector3(4, 11, -5), sunAt: new Vector3(0.42, 0.36, 0.83),
  },
];

const NOISE = `
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + 1.0), f.x), f.y);
  }`;

export const createSky = (low) => {
  const uniforms = { flash: { value: new Color(0, 0, 0) }, time: { value: 0 }, sunAt: { value: new Vector3(0, 1, 0) } };
  ["top", "low", "haze", "grove", "sun"].forEach((key) => { uniforms[key] = { value: new Color() }; });
  ["cloud", "stars", "grown", "disc"].forEach((key) => { uniforms[key] = { value: 0 }; });
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, uniforms, defines: { TIMES: low ? 3 : 5 },
    vertexShader: "varying vec3 way; void main() { way = normalize(position); vec4 at = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = at.xyww; }",
    fragmentShader: `
      uniform vec3 top, low, haze, grove, sun, flash, sunAt; uniform float time, cloud, stars, grown, disc; varying vec3 way;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
      ${NOISE}
      float puffs(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < TIMES; i++) { v += a * noise(p); p = p * 2.07 + 3.1; a *= 0.5; } return v; }
      void main() {
        vec3 w = normalize(way), sunWay = normalize(sunAt); float h = max(w.y, 0.0), near = max(dot(w, sunWay), 0.0);
        vec3 c = mix(low, top, pow(smoothstep(0.0, 0.6, h), 0.62));
        c = mix(c, haze, 0.65 * exp(-h * 16.0));
        c += sun * (0.32 * pow(near, 7.0) + 0.55 * pow(near, 90.0)) * disc;
        vec3 cell = floor(w * 130.0); float star = hash(cell);
        float at = length(fract(w * 130.0) - 0.5);
        c += stars * vec3(0.9, 0.92, 1.0) * step(0.9965, star) * smoothstep(0.32, 0.0, at) * smoothstep(0.08, 0.4, h) * (0.65 + 0.35 * sin(time * 2.0 + star * 900.0));
        c = mix(c, sun * 1.5, smoothstep(0.9988, 0.9991, near) * disc);
        vec2 p = w.xz / (h + 0.16) * 1.15 + vec2(time * 0.006, 0.0);
        float body = puffs(p), lit = clamp((body - puffs(p + sunWay.xz * 0.22)) * 2.6 + 0.55, 0.0, 1.0);
        float veil = smoothstep(0.5, 0.78, body) * smoothstep(0.03, 0.2, h) * cloud;
        c = mix(c, mix(mix(low, top, 0.35) * 0.8, mix(vec3(1.0), sun, 0.35) * mix(1.02, 0.12, stars), lit), veil);
        // groves of palms along the flat horizon
        float round_ = atan(w.x, w.z) * 57.0, tops = 0.012 + 0.018 * noise(vec2(round_ * 0.55, 3.0)) + 0.012 * noise(vec2(round_ * 2.6, 9.0)) * noise(vec2(round_ * 0.2, 1.0));
        c = mix(c, mix(grove, haze, 0.45), smoothstep(tops + 0.004, tops - 0.002, w.y) * grown);
        c += flash * (0.10 + 0.22 * exp(-h * 2.4));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new SphereGeometry(150, 32, 20), material);
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  return sky;
};

// Dark water that lets through what is mirrored below it, broken by ripples.
export const createWater = () => new ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { time: { value: 0 }, haze: { value: new Color() }, low: { value: new Color() }, top: { value: new Color() }, dense: { value: 0.013 }, flash: { value: new Color(0, 0, 0) } },
  vertexShader: "varying vec3 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `
    uniform float time, dense; uniform vec3 haze, low, top, flash; varying vec3 at;
    float wave(vec2 p) {
      return sin(p.x * 1.7 + time * 0.8 + sin(p.y * 0.9 + time * 0.5) * 1.4) * 0.5 + sin(p.y * 3.1 - time * 1.1 + sin(p.x * 1.3) * 1.1) * 0.3 + sin((p.x + p.y) * 5.3 + time * 1.7) * 0.2;
    }
    void main() {
      vec3 to = cameraPosition - at; float far_ = length(to); to /= far_;
      vec2 p = at.xz; float e = 0.06;
      float h = wave(p); vec2 slope = vec2(wave(p + vec2(e, 0.0)) - h, wave(p + vec2(0.0, e)) - h) / e;
      slope *= 0.05 * exp(-far_ * 0.035); // far away the ripples are too small to see
      vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
      float edge = pow(1.0 - max(dot(n, to), 0.0), 4.0);
      vec3 c = mix(top * 0.35 + vec3(0.004, 0.016, 0.016), low * 0.9 + haze * 0.3, edge);
      float glint = pow(max(0.0, h * 0.5 + 0.5), 14.0) * exp(-far_ * 0.03);
      c += (low * 0.6 + flash * 0.8) * glint * (0.2 + edge);
      c += flash * 0.08 * edge;
      float fog = 1.0 - exp(-dense * dense * far_ * far_);
      float gap = 0.5 + 0.5 * exp(-far_ * 0.05) * sin(p.y * 7.0 + h * 5.0) * sin(p.x * 0.9 + time * 0.4);
      gl_FragColor = vec4(mix(c, haze, fog), mix(0.42 + 0.34 * gap, 1.0, max(edge * 0.4, fog)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

// Swallows bring the spring: a few of them circle ahead of the lion while there is light.
export const createSwallows = (count) => {
  const shape = new BufferGeometry(), points = [
    [0, 0, 0.3], [0.07, 0, 0.02], [-0.07, 0, 0.02], [0, 0, -0.12], // body
    [0.05, 0, 0.12], [0.62, 0, -0.16], [0.05, 0, -0.04], [-0.05, 0, 0.12], [-0.62, 0, -0.16], [-0.05, 0, -0.04], // wings
    [0.12, 0, -0.36], [-0.12, 0, -0.36], // tail
  ];
  shape.setAttribute("position", new BufferAttribute(new Float32Array(points.flat()), 3));
  shape.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 7, 9, 8, 3, 10, 0, 3, 0, 11]);
  const time = { value: 0 }, material = new MeshBasicMaterial({ color: "#1c2740", side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n float own = float(gl_InstanceID); transformed.y += abs(position.x) * 0.9 * sin(time * (13.0 + own) + own) * step(-0.2, sin(time * 0.9 + own * 2.0));");
  };
  const flock = new InstancedMesh(shape, material, count), one = new Object3D();
  flock.frustumCulled = false;
  const at = new Vector3(), next = new Vector3();
  const path = (to, i, t) => {
    const a = t * (0.42 + 0.05 * (i % 4)) * (i % 2 ? 1 : -1) + i * 2.1, wide = 8 + (i % 5) * 2.4;
    return to.set(Math.sin(a) * wide, 5.4 + (i % 3) * 1.3 + 1.2 * Math.sin(t * 0.8 + i), Math.cos(a) * wide * 0.8);
  };
  return {
    root: flock,
    update: (now, { x, y, z }) => {
      time.value = now;
      for (let i = 0; i < count; i += 1) {
        path(at, i, now);
        path(next, i, now + 0.05);
        one.position.set(x + at.x, y + at.y, z + at.z);
        one.lookAt(x + next.x, y + next.y, z + next.z);
        one.updateMatrix();
        flock.setMatrixAt(i, one.matrix);
      }
      flock.instanceMatrix.needsUpdate = true;
    },
  };
};

// Fireflies in the palms by the water.
export const createFireflies = (places) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(places.flatMap(({ x, y, z }) => [x, y, z])), 3));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { time: { value: 0 }, power: { value: 1 }, tall: { value: 800 } },
    vertexShader: `
      uniform float time, tall; varying float on;
      void main() {
        float own = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 4375.5);
        vec3 p = position + vec3(sin(time * 0.5 + own * 40.0), 0.5 * sin(time * 0.8 + own * 70.0), cos(time * 0.4 + own * 50.0)) * 0.6;
        on = pow(max(0.0, sin(time * (0.9 + own) + own * 90.0)), 3.0);
        vec4 at = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(tall * 0.13 / -at.z, 1.0, 22.0);
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: "varying float on; uniform float power; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.78, 1.0, 0.35) * (smoothstep(1.0, 0.0, d) * 0.5 + smoothstep(0.35, 0.0, d)) * on * power, 1.0); }",
  });
  return new Points(geometry, material);
};
