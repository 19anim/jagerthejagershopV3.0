// The arc-shaped room: wall panels, lit arches, floor and the ring of light. It never changes with the season.
import { useMemo } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";
import {
  AdditiveBlending, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute,
  MeshBasicMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import plasterUrl from "../../assets/shop3d-textures/plaster_diff.webp";
import oakUrl from "../../assets/shop3d-textures/oak_diff.webp";
import woodUrl from "../../assets/shop3d-textures/dark_wood_diff.webp";
import { brass, dark, plinthGeometry, useMap } from "./materials";
import { useShowroom } from "./showroom-context";

export const R = 8.5; // room centre to wall
export const STEP = (28 * Math.PI) / 180;
export const ARCH = { hw: 1.18, spring: 1.44, depth: 1.0 };
const HALF = R * Math.tan(STEP / 2);
const H = 5.2;

// Stations stand side by side, centred on the visitor.
export const angleOf = (i, count) => (i - (count - 1) / 2) * STEP;
// Group transform for something standing on the wall at an angle, facing the room centre.
export const onWall = (angle, r = R) => ({ position: [Math.sin(angle) * r, 0, -Math.cos(angle) * r], rotation: [0, -angle, 0] });

// Point on the arch outline, pushed outwards by `off`. t runs from the left foot to the right foot.
export const archPoint = (t, off = 0) => {
  const { hw, spring } = ARCH, arc = Math.PI * hw, d = t * (spring * 2 + arc), w = hw + off;
  if (d <= spring) return [-w, d];
  if (d >= spring + arc) return [w, spring * 2 + arc - d];
  const a = Math.PI - (d - spring) / hw;
  return [Math.cos(a) * w, spring + Math.sin(a) * w];
};
const N = 96;
const outline = (T) => {
  const s = new T();
  for (let i = 0; i <= N; i++) s[i ? "lineTo" : "moveTo"](...archPoint(i / N));
  s.closePath();
  return s;
};
const strip = (point, colors) => {
  const pos = [], idx = [], col = [], uv = [];
  for (let i = 0; i <= N; i++) {
    point(i / N).forEach((p) => pos.push(...p));
    if (colors) col.push(1, 1, 1, 0, 0, 0);
    uv.push((i / N) * 3, 0, (i / N) * 3, 0.5);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  if (colors) g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
};
const TUNNEL = strip((t) => { const [x, y] = archPoint(t); return [[x, y, 0], [x, y, -ARCH.depth]]; });
const HALO = strip((t) => { const a = archPoint(t, 0.02), b = archPoint(t, 0.6); return [[...a, 0.012], [...b, 0.012]]; }, true);
// Light washing up and down the wall from the cornice.
const WASH = (() => {
  const g = new BufferGeometry(), w = HALF - 0.1;
  const rows = [[2.5, 0], [3.42, 0.75], [3.6, 1], [5.0, 0]], pos = [], col = [], idx = [];
  rows.forEach(([y, c], i) => {
    pos.push(-w, y, 0.014, w, y, 0.014);
    col.push(c, c, c, c, c, c);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
})();
export const ARCH_SHAPE = new ShapeGeometry(outline(Shape), 1);
const LED = new TubeGeometry(new CatmullRomCurve3(Array.from({ length: N + 1 }, (_, i) => new Vector3(...archPoint(i / N, 0.035), 0.02))), 220, 0.016, 8);
const wallShape = (hole) => {
  const s = new Shape([new Vector2(-HALF, -0.02), new Vector2(HALF, -0.02), new Vector2(HALF, H), new Vector2(-HALF, H)]);
  if (hole) s.holes.push(outline(Path));
  return new ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.12);
};
const WALL = wallShape(true), BLANK = wallShape(false);

const COLUMN = mergeGeometries([
  new CylinderGeometry(0.17, 0.17, H, 20).toNonIndexed(),
  ...Array.from({ length: 10 }, (_, i) => new CylinderGeometry(0.032, 0.032, H - 0.5, 8).translate(Math.cos((i / 10) * 6.283) * 0.17, 0, Math.sin((i / 10) * 6.283) * 0.17).toNonIndexed()),
]).translate(0, H / 2, 0);
const wallLed = new MeshStandardMaterial({ color: "#000", emissive: "#ffc98a", emissiveIntensity: 1.5 });
const BASE1 = plinthGeometry(1.2, 0.12), BASE2 = plinthGeometry(1.0, 0.24);

export const Room = ({ count }) => {
  const { quality } = useShowroom();
  const wash = useMemo(() => { const m = haloMaterial(); m.color.set("#3a2a18"); return m; }, []);
  const plaster = useMap(plasterUrl, 0.35, 0.35);
  // Plain panels carry the wall on past the stations, so the room looks closed from every seat.
  const side = Math.ceil((11 - count) / 2), panels = count + side * 2;
  return (
    <>
      {Array.from({ length: panels }, (_, i) => (
        <group key={i} {...onWall(angleOf(i, panels))}>
          <mesh geometry={i >= side && i < side + count ? WALL : BLANK} receiveShadow>
            <meshStandardMaterial bumpMap={plaster} bumpScale={0.6} color="#26392f" roughness={0.92} envMapIntensity={0.9} />
          </mesh>
          <mesh geometry={WASH} material={wash} />
          <mesh position={[0, 3.5, 0.07]} material={dark}><boxGeometry args={[HALF * 2, 0.16, 0.22]} /></mesh>
          <mesh position={[0, 3.6, 0.07]} material={wallLed}><boxGeometry args={[HALF * 2 - 0.4, 0.02, 0.1]} /></mesh>
        </group>
      ))}
      {Array.from({ length: panels + 1 }, (_, i) => (
        <group key={i} {...onWall(angleOf(i - 0.5, panels), R / Math.cos(STEP / 2) - 0.02)}>
          <mesh geometry={COLUMN} material={dark} castShadow />
          {[0.12, 3.5].map((y) => <mesh key={y} position-y={y} material={brass}><cylinderGeometry args={[0.215, 0.23, 0.14, 32]} /></mesh>)}
        </group>
      ))}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[13, 72]} />
        {quality.reflections
          ? <MeshReflectorMaterial resolution={1024} blur={[320, 90]} mixBlur={0.9} mixStrength={16} mixContrast={1} mirror={0} color="#1b2721" roughness={0.5} metalness={0.3} envMapIntensity={0.35} />
          : <meshStandardMaterial color="#1b2721" roughness={0.35} metalness={0.3} envMapIntensity={0.5} />}
      </mesh>
      {[1.72, 6.9].map((r) => <mesh key={r} rotation-x={-Math.PI / 2} position-y={0.004} material={brass}><ringGeometry args={[r, r + 0.035, 128]} /></mesh>)}
      <mesh rotation-x={Math.PI / 2} position-y={H}><circleGeometry args={[13, 48]} /><meshStandardMaterial color="#0c130f" roughness={1} envMapIntensity={0.2} /></mesh>
      {/* Hanging ring of light above the centrepiece */}
      <mesh rotation-x={Math.PI / 2} position-y={3.95}><torusGeometry args={[2.3, 0.035, 12, 128]} /><meshStandardMaterial color="#000" emissive="#ffd3a0" emissiveIntensity={3} /></mesh>
      <mesh rotation-x={Math.PI / 2} position-y={4.0} material={brass}><torusGeometry args={[2.3, 0.06, 12, 128]} /></mesh>
      {/* Stepped base for the centrepiece */}
      <mesh geometry={BASE1} material={dark} receiveShadow castShadow />
      <mesh geometry={BASE2} material={dark} receiveShadow castShadow />
      <mesh position-y={0.125} rotation-x={Math.PI / 2} material={wallLed}><torusGeometry args={[1.04, 0.012, 8, 128]} /></mesh>
    </>
  );
};

// The arch itself. `led` and `halo` are materials whose brightness follows the visitor.
export const Arch = ({ style, led, halo }) => {
  const oak = useMap(oakUrl, 1, 1), wood = useMap(woodUrl, 1, 1), plank = useMap(oakUrl, 0.45, 0.45), board = useMap(woodUrl, 0.5, 0.5);
  const [side, back] = {
    oak: [{ map: oak, color: "#a07c58", roughness: 0.8 }, { map: plank, color: "#a07c58", roughness: 0.8 }],
    wood: [{ map: wood, color: "#b08a66", roughness: 0.7 }, { map: board, color: "#b08a66", roughness: 0.7 }],
    metal: [{ color: "#2b3034", roughness: 0.38, metalness: 0.85 }, { color: "#2b3034", roughness: 0.62, metalness: 0.7 }],
  }[style.look] || [{ color: style.niche, roughness: 0.9 }, { color: style.niche, roughness: 0.9 }];
  return (
    <>
      <mesh geometry={TUNNEL} receiveShadow scale={[0.993, 0.997, 1]} position-z={0.001}><meshStandardMaterial {...side} side={DoubleSide} envMapIntensity={0.8} /></mesh>
      <mesh geometry={ARCH_SHAPE} position={[0, 0, -ARCH.depth]} receiveShadow><meshStandardMaterial {...back} envMapIntensity={0.8} /></mesh>
      <mesh position={[0, 0.005, -0.5]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[2.35, 1]} /><meshStandardMaterial {...back} envMapIntensity={0.8} /></mesh>
      <mesh geometry={LED} material={led} />
      <mesh geometry={HALO} material={halo} />
    </>
  );
};
export const ledMaterial = (color) => new MeshStandardMaterial({ color: "#000", emissive: new Color(color), emissiveIntensity: 0 });
// Soft glow on the wall around the arch, fading with the vertex colour.
export const haloMaterial = () => {
  const m = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vColor * vColor * vColor;");
  };
  return m;
};
