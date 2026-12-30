// Mid-Autumn (moon, star lanterns, mooncakes) and Halloween (jack-o'-lanterns).
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, SRGBColorSpace, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import moonUrl from "../../assets/season/moon.webp";
import { Hanging, TASSEL, cordMat } from "./season-props";
import { useShowroom } from "./showroom-context";

const drawing = (size, draw) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  return new CanvasTexture(canvas);
};

// ---------- Mid-Autumn ----------
const drawGlow = () => drawing(256, (c) => {
  const g = c.createRadialGradient(128, 128, 60, 128, 128, 128);
  g.addColorStop(0, "rgba(255,214,140,.5)");
  g.addColorStop(0.35, "rgba(255,196,110,.16)");
  g.addColorStop(1, "rgba(255,180,90,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
});
export const Moon = ({ radius = 0.9, ...props }) => {
  const { reduce } = useShowroom();
  const ref = useRef();
  const surface = useTexture(moonUrl, (map) => { map.colorSpace = SRGBColorSpace; map.anisotropy = 8; });
  const glow = useMemo(drawGlow, []);
  useFrame((_, dt) => { if (!reduce) ref.current.rotation.y += dt * 0.03; });
  return (
    <group {...props}>
      <mesh ref={ref} rotation={[0.1, 1.2, 0.2]}>
        <sphereGeometry args={[radius, 64, 40]} />
        <meshStandardMaterial color="#1a150c" emissive="#ffe2b0" emissiveMap={surface} emissiveIntensity={1.5} roughness={1} />
      </mesh>
      <sprite scale={radius * 4.1} renderOrder={-1}><spriteMaterial map={glow} transparent depthWrite={false} blending={AdditiveBlending} /></sprite>
    </group>
  );
};

const TIP = 0.5, WAIST = 0.21, BELLY = 0.13, RING = 0.53;
const starPoint = (k) => {
  const r = k % 2 ? WAIST : TIP, a = Math.PI / 2 + (k * Math.PI) / 5;
  return new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
};
// Paper on both faces, from fraction `a` to `b` of the way out from the raised middle.
const starFaces = (a, b) => {
  const pos = [];
  [1, -1].forEach((side) => {
    const middle = new Vector3(0, 0, BELLY * side);
    const at = (k, t) => middle.clone().lerp(starPoint(k), t);
    for (let k = 0; k < 10; k++) {
      const quad = [at(k, a), at(k, b), at(k + 1, b), at(k, a), at(k + 1, b), at(k + 1, a)];
      (side > 0 ? quad : quad.reverse()).forEach((p) => pos.push(p.x, p.y, p.z));
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};
const STAR_CORE = starFaces(0, 0.42), STAR_ARMS = starFaces(0.42, 1);
const UP = new Vector3(0, 1, 0);
const rod = (a, b, r) => new CylinderGeometry(r, r, a.distanceTo(b), 6)
  .applyQuaternion(new Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()))
  .translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
const STAR_FRAME = mergeGeometries([
  ...Array.from({ length: 10 }, (_, k) => rod(starPoint(k), starPoint(k + 1), 0.007)),
  ...[1, -1].flatMap((side) => Array.from({ length: 10 }, (_, k) => rod(new Vector3(0, 0, BELLY * side), starPoint(k), k % 2 ? 0.004 : 0.006))),
  new TorusGeometry(RING, 0.009, 8, 96),
]);
// Cut paper fringe round the ring.
const fringe = (odd) => {
  const pos = [], count = 120;
  for (let i = odd; i < count; i += 2) {
    const a = (i / count) * Math.PI * 2, w = Math.PI / count, z = i % 4 < 2 ? 0.012 : -0.012;
    const p = (r, t, depth) => [Math.cos(t) * r, Math.sin(t) * r, depth];
    pos.push(...p(RING, a - w, 0), ...p(RING, a + w, 0), ...p(RING + 0.085, a, z));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};
const FRINGES = [fringe(0), fringe(1)];
const bamboo = new MeshStandardMaterial({ color: "#dcb56c", roughness: 0.6 });
const cellophane = (color, glow = 0.55) => new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.22, side: DoubleSide });
const coreMat = cellophane("#ffc02e", 0.7), paperMats = [cellophane("#ffcf57", 0.25), cellophane("#e8452c", 0.25)];

export const StarLantern = ({ color = "#d8241a", cord = 2, phase = 0, scale = 1, turn = 0, ...props }) => {
  const arms = useMemo(() => cellophane(color), [color]);
  return (
    <Hanging cord={cord} phase={phase} {...props}>
      <group scale={scale} rotation-y={turn}>
        <mesh geometry={STAR_CORE} material={coreMat} />
        <mesh geometry={STAR_ARMS} material={arms} castShadow />
        <mesh geometry={STAR_FRAME} material={bamboo} />
        {FRINGES.map((g, i) => <mesh key={i} geometry={g} material={paperMats[i]} />)}
        {[-0.31, 0.31].map((x) => <mesh key={x} geometry={TASSEL} material={cordMat} position={[x, -0.5, 0]} />)}
      </group>
    </Hanging>
  );
};

const MOONCAKE = (() => {
  const outline = new Shape(), lobes = 12, steps = 144;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2, r = 0.46 + 0.045 * Math.abs(Math.cos((a * lobes) / 2)) ** 0.6;
    outline[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  const body = new ExtrudeGeometry(outline, { depth: 0.3, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
  const top = 0.36, ring = (r, tube) => new TorusGeometry(r, tube, 8, 64).rotateX(Math.PI / 2).translate(0, top, 0);
  const petals = Array.from({ length: 8 }, (_, i) => new SphereGeometry(1, 12, 8).scale(0.095, 0.02, 0.045).translate(0.18, 0, 0).rotateY((i / 8) * Math.PI * 2).translate(0, top, 0));
  const flat = [body, ring(0.37, 0.016), ring(0.3, 0.008), ...petals, new SphereGeometry(0.055, 12, 8).scale(1, 0.4, 1).translate(0, top, 0)];
  return mergeGeometries(flat.map((g) => (g.index ? g.toNonIndexed() : g)));
})();
const crust = new MeshStandardMaterial({ color: "#a65a1c", roughness: 0.42 });
const PLATE = new CylinderGeometry(1, 0.8, 0.07, 64).translate(0, 0.035, 0);
const plateMat = new MeshStandardMaterial({ color: "#1c2f5c", roughness: 0.2, metalness: 0.1 });
export const Mooncakes = (props) => (
  <group {...props}>
    <mesh geometry={PLATE} material={plateMat} castShadow receiveShadow />
    {[[-0.47, 0.07, 0.12, 0.2], [0.47, 0.07, 0.16, 0.5], [0.02, 0.43, 0.1, 0.9]].map(([x, y, z, turn]) => (
      <mesh key={x} geometry={MOONCAKE} material={crust} position={[x, y, z]} rotation-y={turn} castShadow receiveShadow />
    ))}
  </group>
);

// ---------- Halloween ----------
const PUMPKIN = (() => {
  const g = new SphereGeometry(0.5, 96, 56), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), flat = Math.hypot(x, z);
    const rib = 0.9 + 0.1 * Math.abs(Math.cos(Math.atan2(x, z) * 5)) ** 0.55;
    p.setXYZ(i, x * rib, y * 0.8 - Math.sign(y) * 0.12 * Math.exp(-((flat / 0.17) ** 2)), z * rib);
    // The face is projected from the front. Points behind land outside the picture, on either side.
    uv.setXY(i, x + 0.5 + (z > 0 ? 0 : x < 0 ? -2 : 2), y + 0.5);
  }
  g.computeVertexNormals();
  return g;
})();
const STEM = new TubeGeometry(new CatmullRomCurve3([[0, 0.26, 0], [0.01, 0.36, 0], [0.05, 0.44, 0.02], [0.12, 0.49, 0.03]].map((p) => new Vector3(...p))), 12, 0.035, 7);
const stemMat = new MeshStandardMaterial({ color: "#5a5a2a", roughness: 0.9 });
// White is rind, black is cut away.
const drawFace = () => {
  const map = drawing(512, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#000";
    const cut = (points) => { c.beginPath(); points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.fill(); };
    cut([[118, 226], [170, 150], [220, 214], [196, 232], [160, 220]]);
    cut([[394, 226], [342, 150], [292, 214], [316, 232], [352, 220]]);
    cut([[256, 236], [236, 276], [276, 276]]);
    cut([[96, 292], [150, 316], [168, 342], [186, 326], [226, 334], [240, 360], [256, 336], [272, 360], [286, 334], [326, 326], [344, 342], [362, 316], [416, 292],
      [380, 362], [338, 392], [322, 370], [304, 402], [256, 410], [208, 402], [190, 370], [174, 392], [132, 362]]);
  });
  map.anisotropy = 4;
  return map;
};
export const Pumpkin = ({ phase = 0, ...props }) => {
  const { reduce } = useShowroom();
  const [rind, flesh, candle] = useMemo(() => {
    const face = drawFace();
    return [
      new MeshStandardMaterial({ color: "#d4600f", roughness: 0.5, alphaMap: face, alphaTest: 0.5 }),
      new MeshStandardMaterial({ color: "#ffb347", emissive: "#ff8a1e", emissiveIntensity: 0.9, roughness: 0.8, alphaMap: face, alphaTest: 0.5, side: DoubleSide }),
      new MeshBasicMaterial({ color: "#ffb02e" }),
    ];
  }, []);
  useFrame(({ clock }) => {
    if (reduce) return;
    const t = clock.elapsedTime + phase * 3;
    candle.color.setRGB(1, 0.52, 0.09).multiplyScalar(1.5 + 0.22 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.12 * Math.sin(t * 13));
  });
  return (
    <group {...props}>
      <mesh geometry={PUMPKIN} material={rind} castShadow />
      <mesh geometry={PUMPKIN} material={flesh} scale={0.92} />
      <mesh geometry={PUMPKIN} material={flesh} scale={0.88} />
      <mesh scale={[0.78, 0.6, 0.78]} material={candle}><sphereGeometry args={[0.5, 24, 16]} /></mesh>
      <mesh geometry={STEM} material={stemMat} castShadow />
    </group>
  );
};
