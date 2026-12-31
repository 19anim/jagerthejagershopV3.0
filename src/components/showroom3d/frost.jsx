// The close-up looks ice cold: frost creeps up the glass and mist rolls off the plinth.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, MathUtils, MeshStandardMaterial, Vector3 } from "three";
import { bottleHeight } from "../../utils/bottle-art";
import { formOf } from "../../utils/bottle-forms";
import { bottleParts } from "./bottle-geometry";
import { rng } from "./rng";

const NOISE = `
uniform float grow; uniform vec3 paper; varying vec3 vP;
float h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.5 + vn(p*2.1+7.)*.28 + vn(p*4.3+3.)*.15 + vn(p*9.+1.)*.07; }`;

export const Frost = ({ model, scale, active }) => {
  const grow = useMemo(() => ({ value: 0 }), []);
  const material = useMemo(() => {
    const { size: [height], label } = formOf(model);
    const m = new MeshStandardMaterial({ color: "#c9dedd", roughness: 0.85, transparent: true, depthWrite: false, envMapIntensity: 0.7 });
    m.onBeforeCompile = (s) => {
      s.uniforms.grow = grow;
      s.uniforms.paper = { value: new Vector3(...label).divideScalar(height) }; // half width, bottom, top
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;")
        .replace("#include <begin_vertex>", "vP = position; vec3 transformed = position + normal * 0.0035;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${NOISE}`)
        .replace("#include <color_fragment>", `
          float n = fbm(vP * 13.0), fine = fbm(vP * 58.0);
          float edge = grow * 1.25 - 0.12 + (n - 0.5) * 0.22;
          float reach = smoothstep(edge, edge - 0.3, vP.y);
          float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
          // Even haze, fine feathered crystals, thicker near the foot and the silhouette.
          float vein = 1.0 - abs(2.0 * vn(vP * vec3(95.0, 34.0, 95.0) + n * 9.0) - 1.0);
          float ice = 0.05 + 0.1 * smoothstep(0.35, 0.65, n) + 0.2 * vein * vein * vein * smoothstep(0.35, 0.6, n) + 0.36 * rim * rim + 0.5 * pow(smoothstep(0.5, 0.0, vP.y), 1.6) * (0.6 + 0.7 * n);
          // The label stays readable: only a thin bloom of frost over it.
          float label = smoothstep(paper.x + 0.03, paper.x - 0.01, abs(vP.x)) * smoothstep(paper.y - 0.02, paper.y + 0.02, vP.y) * smoothstep(paper.z + 0.01, paper.z - 0.05, vP.y) * step(0.0, vP.z);
          diffuseColor.a *= reach * ice * mix(1.0, 0.2, label);`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness - fine * 0.45;");
    };
    return m;
  }, [grow, model]);
  useFrame((_, dt) => {
    // Grows in about three seconds, melts quickly.
    grow.value = active ? Math.min(1, grow.value + dt * 0.34) : MathUtils.damp(grow.value, 0, 5, dt);
    material.visible = grow.value > 0.01;
  });
  return <mesh scale={scale * bottleHeight(model)} geometry={bottleParts(model).glass} material={material} renderOrder={3} />;
};

const drawPuff = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
};
const PUFFS = (() => { const r = rng(5); return Array.from({ length: 16 }, () => [r(), r(), r()]); })();
export const Mist = ({ radius }) => {
  const ref = useRef();
  const puff = useMemo(drawPuff, []);
  const born = useRef(null);
  useFrame(({ clock }) => {
    born.current ??= clock.elapsedTime;
    const age = clock.elapsedTime - born.current;
    ref.current.children.forEach((s, i) => {
      const [a, b, c] = PUFFS[i], t = (age * (0.1 + b * 0.05) + c) % 1, d = radius * (0.35 + t * 0.95);
      s.position.set(Math.cos(a * 6.28) * d, 0.07 - Math.max(0, d - radius) * 1.3, Math.sin(a * 6.28) * d);
      s.scale.set(0.34 + t * 0.3, 0.16 + t * 0.12, 1);
      s.material.opacity = Math.sin(t * Math.PI) * 0.2 * Math.min(1, age / 2);
    });
  });
  return <group ref={ref}>{PUFFS.map((_, i) => <sprite key={i} renderOrder={4}><spriteMaterial map={puff} transparent depthWrite={false} opacity={0} color="#dcecf0" /></sprite>)}</group>;
};
