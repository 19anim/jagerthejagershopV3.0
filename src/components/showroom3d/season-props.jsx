// Light, garlands, blossom and everything else the seasons are built from.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import {
  BufferAttribute, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry,
  MeshStandardMaterial, Object3D, Quaternion, SphereGeometry, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "./rng";
import { useShowroom } from "./showroom-context";

// Softboxes for the glass and metal to reflect, with very little ambient fill. No network HDRI.
export const Studio = () => (
  <Environment resolution={512} frames={1}>
    <color attach="background" args={["#1a221d"]} />
    <Lightformer form="rect" intensity={1.1} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[10, 5, 1]} />
    <Lightformer form="rect" intensity={5} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[2.2, 6, 1]} />
    <Lightformer form="rect" intensity={3.5} color="#ffe2c0" position={[6, 2, 1]} rotation-y={-Math.PI / 2} scale={[1.2, 6, 1]} />
    <Lightformer form="rect" intensity={1.4} position={[0, 1, 8]} rotation-y={Math.PI} scale={[6, 3, 1]} />
  </Environment>
);

const Instances = ({ geometry, material, matrices, colors, castShadow = true }) => {
  const ref = useRef();
  useLayoutEffect(() => {
    matrices.forEach((m, i) => ref.current.setMatrixAt(i, m));
    colors?.forEach((c, i) => ref.current.setColorAt(i, c));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [matrices, colors]);
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} castShadow={castShadow} />;
};

// ---------- Tet: yellow apricot blossom (mai vang) and lanterns ----------
const paint = (g, hex) => {
  const c = new Color(hex);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute("color", new BufferAttribute(a, 3));
  return g;
};
const petal = () => {
  const g = new SphereGeometry(0.5, 8, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const w = 0.62 + 0.5 * (y + 0.5);
    p.setXYZ(i, x * w, y * 1.05, z * 0.1 + (x * x + (y + 0.1) * (y + 0.1)) * 0.42);
  }
  g.computeVertexNormals();
  return g;
};
const BLOSSOM = mergeGeometries([
  ...Array.from({ length: 5 }, (_, i) => paint(petal().translate(0, 0.52, 0).rotateX(0.18).rotateZ((i / 5) * Math.PI * 2), "#ffc21a")),
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2, r = i % 2 ? 0.2 : 0.13;
    return paint(new SphereGeometry(0.045, 4, 3).translate(Math.cos(a) * r, Math.sin(a) * r, 0.3), "#c8430f");
  }),
]);
const PETAL = petal();
const blossomMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: "#ff9a00", emissiveIntensity: 0.12 });
const barkMat = new MeshStandardMaterial({ color: "#4a3226", roughness: 0.95 });
const deadMat = new MeshStandardMaterial({ color: "#3a2f38", roughness: 0.95 });
const budMat = new MeshStandardMaterial({ color: "#7fa03a", roughness: 0.7 });
const BUD = new SphereGeometry(0.5, 8, 6).scale(0.7, 1.2, 0.7);

// `bare` is the same branch in winter: no blossom, dark bark.
export const MaiBranch = ({ seed = 7, length = 1.9, density = 1, bare = false, ...props }) => {
  const { quality } = useShowroom();
  const bloom = density * (0.4 + 0.6 * quality.foliage);
  const { wood, flowers, buds } = useMemo(() => {
    const r = rng(seed);
    const tubes = [], blooms = [], budList = [];
    const o = new Object3D();
    const grow = (start, dir, len, radius, depth) => {
      const pts = [start.clone()];
      const d = dir.clone();
      const at = start.clone();
      const steps = 5;
      for (let i = 0; i < steps; i++) {
        d.add(new Vector3((r() - 0.5) * 0.75, (r() - 0.35) * 0.4, (r() - 0.5) * 0.45)).normalize();
        at.addScaledVector(d, len / steps);
        pts.push(at.clone());
      }
      const curve = new CatmullRomCurve3(pts);
      const tube = new TubeGeometry(curve, 24, radius, 7);
      // Taper the twig towards its tip.
      const p = tube.attributes.position, c = new Vector3(), v = new Vector3();
      for (let i = 0; i <= 24; i++) {
        curve.getPointAt(i / 24, c);
        for (let j = 0; j <= 7; j++) {
          const k = i * 8 + j;
          v.fromBufferAttribute(p, k).sub(c).multiplyScalar(1 - 0.7 * (i / 24)).add(c);
          p.setXYZ(k, v.x, v.y, v.z);
        }
      }
      tubes.push(tube);
      if (depth < 3) {
        const kids = depth === 0 ? 7 : 3;
        for (let i = 0; i < kids; i++) {
          const t = 0.25 + (0.72 * (i + r() * 0.6)) / kids;
          const side = new Vector3((r() - 0.5) * 2, 0.35 + r() * 0.8, (r() - 0.4) * 1.1).normalize();
          grow(curve.getPointAt(t), curve.getTangentAt(t).multiplyScalar(0.75).add(side).normalize(), len * (0.36 + r() * 0.16), radius * 0.5, depth + 1);
        }
      }
      const n = Math.round((depth === 0 ? 3 : depth === 1 ? 6 : 5) * bloom);
      for (let i = 0; i < n; i++) {
        const t = depth === 0 ? 0.5 + r() * 0.5 : 0.2 + r() * 0.8;
        curve.getPointAt(t, o.position);
        o.position.add(new Vector3((r() - 0.5) * 0.05, (r() - 0.5) * 0.05, 0.015 + r() * 0.03));
        o.rotation.set((r() - 0.5) * 1.3, (r() - 0.5) * 1.5, r() * 6.28);
        const bud = r() < 0.22;
        o.scale.setScalar(bud ? 0.026 : 0.052 + r() * 0.03);
        o.updateMatrix();
        (bud ? budList : blooms).push(o.matrix.clone());
      }
    };
    grow(new Vector3(), new Vector3(0.25, 1, 0).normalize(), length, 0.032, 0);
    return { wood: mergeGeometries(tubes), flowers: blooms, buds: budList };
  }, [seed, length, bloom]);
  return (
    <group {...props}>
      <mesh geometry={wood} material={bare ? deadMat : barkMat} castShadow />
      {!bare && <Instances geometry={BLOSSOM} material={blossomMat} matrices={flowers} />}
      {!bare && <Instances geometry={BUD} material={budMat} matrices={buds} />}
    </group>
  );
};

const LANTERN = (() => {
  const g = new SphereGeometry(0.5, 96, 40);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.93 + 0.07 * Math.abs(Math.cos(Math.atan2(z, x) * 8));
    p.setXYZ(i, x * k, y * 0.82, z * k);
  }
  g.computeVertexNormals();
  return g;
})();
const CAP = new CylinderGeometry(0.19, 0.22, 0.07, 32);
const CORD = new CylinderGeometry(0.006, 0.006, 1, 6).translate(0, 0.5, 0);
export const TASSEL = mergeGeometries([
  new CylinderGeometry(0.035, 0.05, 0.08, 12),
  ...Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * 6.28;
    return new CylinderGeometry(0.004, 0.004, 0.4, 4).translate(Math.cos(a) * 0.03, -0.22, Math.sin(a) * 0.03);
  }),
]);
const brass = new MeshStandardMaterial({ color: "#d9a53a", metalness: 0.9, roughness: 0.25 });
export const cordMat = new MeshStandardMaterial({ color: "#7a1a16", roughness: 0.9 });
// Swings its children gently on a cord. The origin is at the lower end.
export const Hanging = ({ cord, phase = 0, children, ...props }) => {
  const { reduce } = useShowroom();
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!reduce) ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + phase) * 0.025;
  });
  return (
    <group {...props}>
      <group ref={ref} position={[0, cord, 0]}>
        <mesh geometry={CORD} material={cordMat} scale={[1, cord, 1]} position={[0, -cord, 0]} />
        <group position={[0, -cord, 0]}>{children}</group>
      </group>
    </group>
  );
};
export const Lantern = ({ color = "#f3a712", cord = 2, phase = 0, scale = 1, ...props }) => {
  const mat = useMemo(() => new MeshStandardMaterial({ color, roughness: 0.55, emissive: color, emissiveIntensity: 0.28 }), [color]);
  return (
    <Hanging cord={cord} phase={phase} {...props}>
      <group scale={scale}>
        <mesh geometry={LANTERN} material={mat} castShadow />
        <mesh geometry={CAP} material={brass} position={[0, 0.41, 0]} />
        <mesh geometry={CAP} material={brass} position={[0, -0.41, 0]} rotation-x={Math.PI} />
        <mesh geometry={TASSEL} material={cordMat} position={[0, -0.5, 0]} />
      </group>
    </Hanging>
  );
};

// ---------- Christmas: fir garland and glass baubles ----------
const NEEDLE = new ConeGeometry(0.0065, 0.15, 4).translate(0, 0.07, 0);
const needleMat = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 });
const BULB = new SphereGeometry(0.014, 6, 4);
const bulbMat = new MeshStandardMaterial({ color: "#000", emissive: "#ffd9a0", emissiveIntensity: 3 });
const UP = new Vector3(0, 1, 0);
export const FirGarland = ({ points, count = 5200, seed = 3, thickness = 1 }) => {
  const { quality } = useShowroom();
  const { m, c, b } = useMemo(() => {
    const r = rng(seed);
    const total = Math.round(count * quality.foliage), size = thickness * (quality.foliage < 1 ? 1.25 : 1);
    const curve = new CatmullRomCurve3(points);
    const o = new Object3D(), q = new Quaternion(), d = new Vector3();
    const mats = [], cols = [], bulbs = [];
    const shades = ["#1f5a36", "#2d7547", "#174a2c", "#3b8a57"].map((h) => new Color(h));
    for (let i = 0; i < total; i++) {
      const t = r();
      curve.getPointAt(t, o.position);
      const tan = curve.getTangentAt(t);
      d.set(r() - 0.5, r() - 0.5, r() * 0.8 - 0.15).normalize().addScaledVector(tan, 0.75).normalize();
      o.position.addScaledVector(d, r() * 0.07 * thickness);
      o.quaternion.copy(q.setFromUnitVectors(UP, d));
      o.scale.setScalar((0.7 + r() * 0.7) * size);
      o.updateMatrix();
      mats.push(o.matrix.clone());
      cols.push(shades[(r() * 4) | 0]);
    }
    for (let i = 0; i < count / 65; i++) {
      curve.getPointAt(r(), o.position);
      o.position.add(new Vector3((r() - 0.5) * 0.2, (r() - 0.5) * 0.2, 0.09 + r() * 0.07));
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      bulbs.push(o.matrix.clone());
    }
    return { m: mats, c: cols, b: bulbs };
  }, [points, count, seed, thickness, quality.foliage]);
  return (
    <>
      <Instances geometry={NEEDLE} material={needleMat} matrices={m} colors={c} />
      <Instances geometry={BULB} material={bulbMat} matrices={b} castShadow={false} />
    </>
  );
};
const BALL = new SphereGeometry(0.5, 32, 20);
export const Bauble = ({ color = "#dd5a12", cord = 1.5, scale = 0.3, metal = 0.75, ...props }) => (
  <group {...props}>
    <mesh geometry={CORD} material={brass} scale={[0.6, cord, 0.6]} />
    <mesh geometry={BALL} scale={scale} castShadow>
      <meshPhysicalMaterial color={color} metalness={metal} roughness={0.16} clearcoat={1} />
    </mesh>
    <mesh geometry={CAP} material={brass} scale={scale * 0.5} position={[0, scale * 0.51, 0]} />
  </group>
);

// Slow drift of petals or snow.
export const Drift = ({ kind = "petal", count = 46, box = [16, 4.5, 2.4], centre = [0, 2, 1.2] }) => {
  const ref = useRef();
  const o = useMemo(() => new Object3D(), []);
  const items = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: count }, () => [r(), r(), r(), r(), r()]);
  }, [count]);
  useEffect(() => {
    ref.current.frustumCulled = false;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    items.forEach(([a, b, c, d, e], i) => {
      const fall = (b + t * (0.018 + d * 0.02)) % 1;
      o.position.set(centre[0] + (a - 0.5) * box[0] + Math.sin(t * 0.5 + e * 9) * 0.18, centre[1] + (0.5 - fall) * box[1], centre[2] + (c - 0.5) * box[2]);
      o.rotation.set(t * (0.3 + d) + e * 6, t * 0.4 + a * 6, e * 6);
      o.scale.setScalar(kind === "petal" ? 0.032 + d * 0.02 : 0.005 + d * 0.008);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[kind === "petal" ? PETAL : BALL, undefined, count]}>
      <meshStandardMaterial color={kind === "petal" ? "#ffc21a" : "#ffffff"} roughness={0.7} side={2} />
    </instancedMesh>
  );
};
