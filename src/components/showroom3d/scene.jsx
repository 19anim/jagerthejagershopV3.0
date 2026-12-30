import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor, SoftShadows } from "@react-three/drei";
import { ACESFilmicToneMapping } from "three";
import { CameraRig } from "./camera-rig";
import { Room } from "./room";
import { Drift, Studio } from "./season-props";
import { seasonOf } from "./seasons";
import { ShowroomContext, useShowroom } from "./showroom-context";
import { Station } from "./station";

// look, niche, plinth, trim: what the arch and its plinths are made of. glow: colour of the light.
const STYLES = {
  original: { look: "oak", glow: "#ffc27a" },
  best: { niche: "#a8420c", plinth: "#c25312", glow: "#ff9a4a", trim: true },
  special: { look: "metal", glow: "#ff7a2a" },
  gifts: { look: "wood", glow: "#ffd09a" },
};

// The show starts once shaders are compiled and frames run smoothly, or after 4 seconds on slow devices.
const StartWhenSmooth = ({ onReady }) => {
  const { motion } = useShowroom();
  const seen = useRef({ smooth: 0, total: 0 });
  useFrame(({ clock }, dt) => {
    if (motion.current.born !== null) return;
    seen.current.total += dt;
    seen.current.smooth = dt < 0.06 ? seen.current.smooth + 1 : 0;
    if (seen.current.smooth < 8 && seen.current.total < 4) return;
    motion.current.born = clock.elapsedTime;
    onReady();
  });
  return null;
};

// Judged only once the first-load hitches are over, so a fast desktop is not downgraded for the whole visit.
const WatchSpeed = ({ onSlow }) => {
  const [watching, setWatching] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWatching(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  return watching && <PerformanceMonitor bounds={() => [28, 50]} flipflops={1} onDecline={onSlow} />;
};

// Lets the browser console measure the scene during development.
const Inspect = () => {
  const { gl, scene, camera } = useThree();
  useEffect(() => { window.__showroom = { gl, scene, camera }; }, [gl, scene, camera]);
  return null;
};

const Stage = ({ stations, home, theme, ...view }) => {
  const { quality, reduce } = useShowroom();
  const { Centre, drift, ...season } = useMemo(() => seasonOf(theme), [theme]);
  const styles = useMemo(() => ({ ...STYLES, season }), [theme]);
  const count = stations.length, furthest = Math.max(home, count - 1 - home);
  return (
    <>
      <color attach="background" args={["#080e0b"]} />
      {quality.softShadows && <SoftShadows size={16} samples={12} focus={0.6} />}
      <Studio />
      <ambientLight intensity={quality.fillLights ? 0.22 : 0.4} color="#dfeee4" />
      <CameraRig {...view} count={count} />
      <Room count={count} />
      <Centre />
      {stations.map((station, i) => (
        // Intro: outer arches light up first, the seasonal one last.
        <Station key={station.id} station={station} style={styles[station.id]} i={i} count={count} litAt={0.7 + (furthest - Math.abs(i - home)) * 0.65} {...view} />
      ))}
      {drift && !reduce && <Drift kind={drift} count={Math.round((drift === "petal" ? 60 : 200) * quality.foliage)} box={[13, 4.6, 11]} centre={[0, 2.3, -2.5]} />}
    </>
  );
};

const Scene = ({ quality, reduce, motion, onReady, onSlow, onMiss, ...stage }) => {
  const shared = useMemo(() => ({ quality, reduce, motion }), [quality, reduce, motion]);
  return (
    <Canvas
      shadows dpr={quality.dpr} camera={{ fov: 44, position: [0, 0.7, 8.4], near: 0.1, far: 40 }}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
      onPointerMissed={(e) => e.type === "click" && onMiss()}
    >
      <ShowroomContext.Provider value={shared}>
        <Suspense fallback={null}>
          <Stage {...stage} />
          <StartWhenSmooth onReady={onReady} />
          <WatchSpeed onSlow={onSlow} />
          {import.meta.env.DEV && <Inspect />}
        </Suspense>
      </ShowroomContext.Provider>
    </Canvas>
  );
};

export default Scene;
