// The gift cabinet: one object on the shelf stands for each category that is not a drink.
import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import woodUrl from "../../assets/shop3d-textures/dark_wood_diff.webp";
import { lathe, useMap } from "./materials";
import { useShowroom } from "./showroom-context";

export const Cabinet = ({ count, led }) => {
  const wood = useMap(woodUrl, 1, 1);
  const cols = Math.ceil(count / 2);
  const geometry = useMemo(() => {
    const box = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);
    return mergeGeometries([
      box(2.2, 0.42, 0.62, 0, 0.23, -0.5),
      box(2.28, 0.05, 0.68, 0, 0.465, -0.5), box(2.28, 0.05, 0.62, 0, 1.25, -0.52),
      box(2.12, 0.05, 0.56, 0, 2.05, -0.55),
      ...Array.from({ length: cols + 1 }, (_, i) => box(0.05, 1.6, 0.56, -1.03 + (2.06 / cols) * i, 1.26, -0.55)),
    ]);
  }, [cols]);
  return (
    <>
      <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial map={wood} color="#8d6a4a" roughness={0.6} /></mesh>
      {[1.218, 2.018].map((y) => <mesh key={y} position={[0, y, -0.29]} material={led}><boxGeometry args={[2, 0.012, 0.012]} /></mesh>)}
    </>
  );
};

const SHOT = lathe([[0, 0], [0.062, 0], [0.066, 0.01], [0.078, 0.2], [0.072, 0.2], [0.062, 0.03], [0, 0.03]]);
const shotMat = (color) => ({
  real: new MeshPhysicalMaterial({ color, roughness: 0.32, transmission: 0.55, thickness: 0.05, clearcoat: 0.4 }),
  simple: new MeshStandardMaterial({ color, roughness: 0.32, transparent: true, opacity: 0.85 }),
});
const SHOTS = [[-0.13, 0.03, shotMat("#2f8a4b")], [0.14, 0.05, shotMat("#ff9a3c")], [0.01, -0.12, shotMat("#f3f6f2")]];
const Glasses = () => {
  const { quality } = useShowroom();
  return SHOTS.map(([x, z, material], i) => (
    <mesh key={i} geometry={SHOT} material={material[quality.realGlass ? "real" : "simple"]} position={[x, 0, z]} scale={1.3} castShadow />
  ));
};

const ribbon = new MeshStandardMaterial({ color: "#e0641c", roughness: 0.45 });
const GiftBox = () => (
  <>
    <RoundedBox args={[0.42, 0.26, 0.32]} radius={0.012} position={[0, 0.13, 0]} castShadow><meshStandardMaterial color="#0f3a22" roughness={0.5} /></RoundedBox>
    <RoundedBox args={[0.45, 0.07, 0.35]} radius={0.012} position={[0, 0.285, 0]} castShadow><meshStandardMaterial color="#14472b" roughness={0.5} /></RoundedBox>
    <mesh position={[0, 0.161, 0]} material={ribbon}><boxGeometry args={[0.055, 0.325, 0.356]} /></mesh>
    <mesh position={[0, 0.161, 0]} material={ribbon}><boxGeometry args={[0.456, 0.325, 0.055]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.065, 0.365, 0]} rotation={[0, 0, s * -0.5]} scale={[1, 0.62, 0.7]} material={ribbon} castShadow><torusGeometry args={[0.06, 0.018, 10, 28]} /></mesh>)}
  </>
);

// Stag-head pourer: cork, collar, head and antlers.
const tube = (points, r) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 16, r, 8);
const antler = (s) => [
  tube([[s * 0.022, 0.3, 0], [s * 0.07, 0.36, -0.02], [s * 0.115, 0.44, -0.02], [s * 0.1, 0.54, 0]], 0.008),
  tube([[s * 0.05, 0.335, -0.01], [s * 0.05, 0.38, 0.03], [s * 0.04, 0.42, 0.05]], 0.006),
  tube([[s * 0.1, 0.405, -0.02], [s * 0.15, 0.44, 0], [s * 0.165, 0.5, 0.01]], 0.006),
  tube([[s * 0.116, 0.46, -0.018], [s * 0.075, 0.5, 0.01], [s * 0.06, 0.54, 0.02]], 0.006),
];
const STAG = mergeGeometries([
  new CylinderGeometry(0.055, 0.055, 0.03, 32).translate(0, 0.125, 0),
  new CylinderGeometry(0.03, 0.045, 0.12, 24).translate(0, 0.19, 0),
  new SphereGeometry(0.05, 24, 18).scale(0.85, 1.05, 1).translate(0, 0.27, 0.012),
  new CylinderGeometry(0.02, 0.038, 0.1, 20).rotateX(1.95).translate(0, 0.247, 0.07),
  new SphereGeometry(0.021, 16, 12).translate(0, 0.229, 0.118),
  ...[-1, 1].map((s) => new SphereGeometry(0.03, 14, 10).scale(1.25, 0.5, 0.35).rotateZ(s * 0.35).translate(s * 0.07, 0.288, -0.005)),
  ...antler(1), ...antler(-1),
]);
const gold = new MeshStandardMaterial({ color: "#d9a84e", metalness: 1, roughness: 0.24, envMapIntensity: 1.4 });
const StagPourer = () => (
  <group scale={1.05}>
    <mesh position-y={0.055} castShadow><cylinderGeometry args={[0.036, 0.03, 0.11, 24]} /><meshStandardMaterial color="#a77a4c" roughness={0.95} /></mesh>
    <mesh geometry={STAG} material={gold} castShadow />
  </group>
);

const HAT = lathe([[0.255, 0.012], [0.25, 0.02], [0.155, 0.075], [0.15, 0.09], [0.125, 0.215], [0.115, 0.228], [0, 0.235]], 64);
const BAND = lathe([[0.157, 0.076], [0.153, 0.092], [0.1475, 0.118], [0.1445, 0.118]], 64);
const BucketHat = () => (
  <group rotation-x={0.22} position-y={0.03}>
    <mesh geometry={HAT} castShadow><meshStandardMaterial color="#1d5b38" roughness={0.95} side={DoubleSide} /></mesh>
    <mesh geometry={BAND} material={ribbon} scale={1.012} />
  </group>
);

const steel = new MeshStandardMaterial({ color: "#c4c8c9", metalness: 1, roughness: 0.3 });
const Lighter = () => (
  <group scale={1.5} rotation-y={-0.35}>
    <RoundedBox args={[0.13, 0.12, 0.05]} radius={0.01} position={[0, 0.06, 0]} material={steel} castShadow />
    <RoundedBox args={[0.13, 0.06, 0.05]} radius={0.01} position={[0.105, 0.172, 0]} rotation-z={-1.25} material={steel} castShadow />
    <mesh position={[-0.012, 0.145, 0]} material={gold}><boxGeometry args={[0.06, 0.05, 0.034]} /></mesh>
    <mesh position={[0.042, 0.15, 0]} rotation-x={Math.PI / 2} material={steel}><cylinderGeometry args={[0.016, 0.016, 0.03, 20]} /></mesh>
  </group>
);

const TinBox = () => (
  <>
    <RoundedBox args={[0.42, 0.24, 0.26]} radius={0.05} position={[0, 0.12, 0]} castShadow><meshStandardMaterial color="#12502d" metalness={0.7} roughness={0.35} /></RoundedBox>
    <RoundedBox args={[0.43, 0.07, 0.27]} radius={0.034} position={[0, 0.235, 0]} material={gold} castShadow />
  </>
);

// Categories this list does not know get a gift box.
const GIFTS = { pack: GiftBox, glass: Glasses, pourer: StagPourer, souvenir: BucketHat, zippo: Lighter, tinbox: TinBox };
export const GiftObject = ({ kind }) => {
  const Model = GIFTS[kind] || GiftBox;
  return <Model />;
};
