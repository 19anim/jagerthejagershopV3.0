// Everything a season changes in the 3D shop. The room itself never changes.
// To add a season: one entry here plus its texts (season_<id>_tab, _title, _body).
// Without a Centre the giant bottle stands in the middle.
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Vector3 } from "three";
import goatUrl from "../../assets/season/goat.glb?url";
import { tetAnimal } from "../../utils/shop3d/themes";
import { Bottle } from "./bottle";
import { archPoint } from "./room";
import { Mooncakes, Moon, Pumpkin, StarLantern } from "./season-night";
import { Bauble, FirGarland, Lantern, MaiBranch } from "./season-props";
import { useShowroom } from "./showroom-context";

// The animal of the year. Add next year's here (2028 is a monkey); a year without a model
// shows the tree and lanterns only, never last year's animal.
const MASCOTS = { goat: goatUrl };
const MascotModel = ({ url, ...props }) => {
  const { nodes } = useGLTF(url);
  const meshes = useMemo(() => Object.values(nodes).filter((node) => node.isMesh), [nodes]);
  return <group {...props}>{meshes.map((n) => <mesh key={n.name} geometry={n.geometry} material={n.material} castShadow receiveShadow />)}</group>;
};
const Mascot = (props) => {
  const url = MASCOTS[tetAnimal()];
  return url ? <MascotModel url={url} {...props} /> : null;
};

// Floor pieces stand beside the arch on wide screens, in front of it on phones.
const usePortrait = () => useThree((s) => s.size.width / s.size.height < 0.8);
const ArchMascot = () => usePortrait()
  ? <Mascot position={[0.74, 0, 1.15]} rotation-y={Math.PI + 0.5} scale={0.3} />
  : <Mascot position={[1.55, 0, 0.5]} rotation-y={Math.PI + 0.5} scale={0.62} />;

const MaiTree = () => (
  <>
    <Mascot position={[-0.28, 0.24, 0.52]} rotation-y={-0.25} scale={0.78} />
    <MaiBranch position={[0.2, 0.2, -0.3]} rotation={[0, 0.3, 0.02]} seed={21} length={2.5} density={0.55} />
    <MaiBranch position={[0.28, 0.2, -0.26]} rotation={[0, 2.6, -0.3]} seed={8} length={2.1} density={0.55} />
    <Lantern position={[0.95, 1.7, 0.1]} scale={0.32} cord={0.5} />
    <Lantern position={[-0.8, 1.85, 0.42]} scale={0.27} cord={0.4} phase={2} color="#ffcf4a" />
    <Lantern position={[0.3, 2.05, -0.7]} scale={0.3} cord={0.4} phase={5} color="#ffcf4a" />
  </>
);
const TetDecor = () => (
  <>
    <MaiBranch position={[-1.42, 0, 0.28]} rotation={[0, 0.15, -0.02]} seed={21} length={1.9} density={0.7} />
    <ArchMascot />
    <Lantern position={[0.52, 2.12, -0.35]} scale={0.46} cord={1.4} />
    <Lantern position={[0.02, 2.4, -0.6]} scale={0.3} cord={1.2} phase={2} color="#ffcf4a" />
    <Lantern position={[0.92, 1.78, -0.62]} scale={0.27} cord={1.6} phase={4} color="#ffcf4a" />
  </>
);

const FIR_SPIRAL = Array.from({ length: 150 }, (_, i) => {
  const t = i / 149, a = t * Math.PI * 2 * 11, r = 0.92 * (1 - t) ** 0.9 + 0.02;
  return new Vector3(Math.cos(a) * r, 0.42 + t * 2.35, Math.sin(a) * r);
});
const BALL_COLORS = ["#dd5a12", "#e2b04a", "#a3271e", "#e9eee8"];
const FIR_BALLS = Array.from({ length: 34 }, (_, i) => {
  const t = ((i + 0.5) / 34) * 0.9, a = i * 2.4, r = 0.92 * (1 - t) ** 0.9 + 0.1;
  return { position: [Math.cos(a) * r, 0.36 + t * 2.35, Math.sin(a) * r], color: BALL_COLORS[i % 4], scale: 0.17 - t * 0.07 };
});
const FirTree = () => (
  <>
    <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.1, 0.13, 0.5, 16]} /><meshStandardMaterial color="#3b281d" /></mesh>
    <FirGarland points={FIR_SPIRAL} count={12000} thickness={1.7} />
    {FIR_BALLS.map((ball, i) => <Bauble key={i} {...ball} cord={0.08} />)}
    <mesh position={[0, 2.9, 0]} scale={[1, 1, 0.35]}><octahedronGeometry args={[0.16]} /><meshStandardMaterial color="#ffcf6a" emissive="#ffb43a" emissiveIntensity={2.2} metalness={0.6} roughness={0.3} /></mesh>
  </>
);
const ARCH_GARLAND = Array.from({ length: 34 }, (_, i) => new Vector3(...archPoint(i / 33, 0.03), 0.05));
const ChristmasDecor = () => (
  <>
    <FirGarland points={ARCH_GARLAND} />
    <Bauble position={[0.5, 2.15, -0.3]} scale={0.34} />
    <Bauble position={[0.1, 2.4, -0.5]} scale={0.22} color="#e2b04a" />
    <Bauble position={[0.86, 1.85, -0.5]} scale={0.2} color="#e9eee8" metal={0.3} />
    <Bauble position={[-0.55, 2.2, -0.45]} scale={0.26} color="#a3271e" />
  </>
);

const FullMoon = () => (
  <>
    <Moon position={[0, 1.42, 0]} radius={0.88} />
    <StarLantern position={[1.02, 1.95, 0.35]} scale={0.62} cord={0.9} turn={0.35} />
    <StarLantern position={[-0.98, 1.25, 0.6]} scale={0.5} cord={1.6} phase={2} turn={-0.2} color="#1f8f4a" />
  </>
);
const CakeStand = () => (
  <group {...(usePortrait() ? { position: [0.78, 0, 1.15], scale: 0.55 } : { position: [1.55, 0, 0.5] })}>
    <mesh position-y={0.21} castShadow receiveShadow><cylinderGeometry args={[0.36, 0.36, 0.42, 64]} /><meshStandardMaterial color="#24386a" roughness={0.75} /></mesh>
    <Mooncakes position-y={0.42} scale={0.3} rotation-y={-0.3} />
  </group>
);
const MidautumnDecor = () => (
  <>
    <StarLantern position={[0.6, 2.05, -0.3]} scale={0.56} cord={1.2} turn={-0.15} />
    <StarLantern position={[-0.52, 1.95, -0.5]} scale={0.34} cord={1.4} phase={2} color="#1f8f4a" />
    <StarLantern position={[-1.5, 1.35, 0.35]} scale={0.6} cord={2.6} phase={4} turn={0.35} />
    <CakeStand />
  </>
);

const PumpkinPatch = () => (
  <>
    <MaiBranch bare position={[0.15, 0.2, -0.35]} rotation={[0, 0.3, 0.05]} seed={21} length={2.7} />
    <MaiBranch bare position={[0.1, 0.2, -0.3]} rotation={[0, 2.6, -0.35]} seed={8} length={2.2} />
    <Pumpkin position={[-0.3, 0.6, 0.3]} scale={0.92} rotation-y={-0.3} />
    <Pumpkin position={[0.5, 0.47, 0.42]} scale={0.6} rotation-y={0.15} phase={1} />
    <Pumpkin position={[0.12, 0.38, 0.8]} scale={0.38} rotation-y={-0.5} phase={2} />
    <pointLight position={[0, 0.7, 1.15]} intensity={2.4} distance={3} decay={2} color="#ff8a2e" />
  </>
);
const ArchPumpkins = () => usePortrait() ? (
  <>
    <Pumpkin position={[0.8, 0.13, 1.1]} scale={0.34} rotation-y={-0.35} />
    <Pumpkin position={[0.5, 0.08, 1.3]} scale={0.2} rotation-y={-0.1} phase={1} />
  </>
) : (
  <>
    <Pumpkin position={[1.6, 0.27, 0.45]} scale={0.68} rotation-y={-0.35} />
    <Pumpkin position={[1.16, 0.15, 0.85]} scale={0.38} rotation-y={-0.1} phase={1} />
    <Pumpkin position={[-1.5, 0.19, 0.75]} scale={0.48} rotation-y={0.4} phase={2} />
  </>
);
const HalloweenDecor = () => (
  <>
    <MaiBranch bare position={[-1.42, 0, 0.28]} rotation={[0, 0.15, -0.02]} seed={21} length={2.1} />
    <ArchPumpkins />
  </>
);

// Turns slowly from side to side, so the label always faces the room.
const GiantBottle = () => {
  const { reduce } = useShowroom();
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!reduce) ref.current.rotation.y = -0.4 + Math.sin(clock.elapsedTime * 0.3) * 0.7;
  });
  return <group ref={ref} position-y={0.24} rotation-y={-0.4}><Bottle model="goc-1000ml" scale={8.5} /></group>;
};

// niche, plinth, glow: colours of the seasonal arch. drift: what falls through the air.
const SEASONS = {
  tet: { niche: "#8f1613", plinth: "#a5201a", glow: "#ff8a4a", drift: "petal", Centre: MaiTree, Decor: TetDecor },
  christmas: { niche: "#143d2a", plinth: "#1f5139", glow: "#ffd9a0", drift: "snow", Centre: FirTree, Decor: ChristmasDecor },
  midautumn: { niche: "#1b2b52", plinth: "#24386a", glow: "#ffd27a", Centre: FullMoon, Decor: MidautumnDecor },
  halloween: { niche: "#2c1f33", plinth: "#3a2a44", glow: "#ff8a2e", Centre: PumpkinPatch, Decor: HalloweenDecor },
};
export const seasonOf = (theme) => ({ Centre: GiantBottle, ...SEASONS[theme] });
