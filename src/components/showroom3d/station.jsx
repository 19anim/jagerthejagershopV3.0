// One lit arch with its goods. Lights follow the visitor: bright where they stand, dim elsewhere.
import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useCursor } from "@react-three/drei";
import { Color, MathUtils } from "three";
import { Bottle } from "./bottle";
import { Frost, Mist } from "./frost";
import { Cabinet, GiftObject } from "./gifts";
import { Plinth } from "./plinth";
import { ARCH_SHAPE, Arch, angleOf, haloMaterial, ledMaterial, onWall } from "./room";
import { useShowroom } from "./showroom-context";
import { BOTTLE_SCALE } from "../../utils/shop3d/stations";

const { damp } = MathUtils;

// Hover and click for one piece of goods; a drag that ends on it is not a click.
const usePick = (live, active, pick) => {
  const [hover, setHover] = useState(false);
  useCursor(hover && live);
  const handlers = {
    onPointerOver: (e) => {
      if (!live) return;
      e.stopPropagation();
      setHover(true);
    },
    onPointerOut: () => setHover(false),
    onClick: (e) => {
      if (!live || e.delta > 8) return;
      e.stopPropagation();
      if (!active) pick();
    },
  };
  return [hover && live, handlers];
};

// The picked item sways gently until the visitor takes hold of it, then follows the drag.
const useTurn = (active, sway) => {
  const { motion, reduce } = useShowroom();
  return (clock, current, rest, dt) => {
    const held = motion.current.dragged || reduce;
    const want = !active ? rest : held ? motion.current.yaw : Math.sin(clock.elapsedTime * 0.7) * sway;
    return damp(current, want, active && motion.current.dragged ? 12 : 4, dt);
  };
};

const BottleOnPlinth = ({ slot, style, led, picked, onPick, live }) => {
  const { quality, reduce } = useShowroom();
  const bottle = useRef(), root = useRef();
  const active = picked?.id === slot.id;
  const [hover, handlers] = usePick(live, active, () => onPick(slot));
  const turn = useTurn(active, 0.42);
  useFrame(({ clock }, dt) => {
    bottle.current.position.y = damp(bottle.current.position.y, slot.h + (active ? 0.05 : hover ? 0.035 : 0), 7, dt);
    bottle.current.rotation.y = turn(clock, bottle.current.rotation.y, 0, dt);
    // The other plinths sink away while one bottle is in close-up. A new page rises from the floor.
    root.current.position.y = damp(root.current.position.y, picked && !active ? -2.2 : 0, reduce ? 1000 : 4, dt);
  });
  return (
    <group ref={root} position={[slot.x, -1.6, slot.z]}>
      <Plinth style={style} r={slot.r} h={slot.h} led={led} />
      {active && !reduce && quality.frost && <group position-y={slot.h}><Mist radius={slot.r} /></group>}
      <group ref={bottle} position-y={slot.h} {...handlers}>
        <Bottle model={slot.model} scale={BOTTLE_SCALE} />
        {live && quality.frost && <Frost model={slot.model} scale={BOTTLE_SCALE} active={active} />}
      </group>
    </group>
  );
};

const Gift = ({ slot, picked, onPick, live }) => {
  const ref = useRef();
  const active = picked?.id === slot.id;
  const [hover, handlers] = usePick(live, active, () => onPick(slot));
  const turn = useTurn(active, 0.5);
  useFrame(({ clock }, dt) => { ref.current.rotation.y = turn(clock, ref.current.rotation.y, hover ? 0.35 : 0, dt); });
  return (
    <group ref={ref} position={[slot.x, slot.y, slot.z]} scale={slot.scale} {...handlers}>
      <GiftObject kind={slot.group.kind} />
      <mesh position-y={0.3} visible={false}><boxGeometry args={[0.7, 0.62, 0.4]} /></mesh>
    </group>
  );
};

export const Station = ({ station, style, i, count, litAt, index, overview, intro, picked, onPick, onGo }) => {
  const { quality, motion } = useShowroom();
  const [led, halo, tint] = useMemo(() => [ledMaterial(style.glow), haloMaterial(), new Color(style.glow)], [style]);
  const top = useRef(), front = useRef();
  const level = useRef(0);
  const [hover, setHover] = useState(false);
  const active = i === index && !overview;
  useCursor(hover && !active);
  useFrame(({ clock }, dt) => {
    const { born } = motion.current;
    const lit = !intro || (born !== null && clock.elapsedTime - born > litAt);
    const want = !lit ? 0 : intro || overview ? (hover ? 1.15 : 0.9) : active ? 1 : hover ? 0.75 : 0.34;
    level.current = damp(level.current, want, intro ? 5 : 3, dt);
    const k = level.current;
    led.emissiveIntensity = k * 3.4;
    halo.color.copy(tint).multiplyScalar(k * 0.5);
    top.current.intensity = k * (quality.fillLights ? 6.5 : 8.5);
    if (front.current) front.current.intensity = k * 2.6;
  });
  const goods = { picked: active ? picked : null, onPick, live: active };
  return (
    <group {...onWall(angleOf(i, count))}>
      <Arch style={style} led={led} halo={halo} />
      <pointLight ref={top} position={[0, 2.35, quality.fillLights ? -0.3 : 0.2]} distance={4} decay={2} color="#ffe9cc" />
      {quality.fillLights && <pointLight ref={front} position={[0, 1.5, 1.7]} distance={3.6} decay={2} color="#fff3e2" />}
      {station.groups ? (
        <>
          <Cabinet count={station.slots.length} led={led} />
          {station.slots.map((slot) => <Gift key={slot.id} slot={slot} {...goods} />)}
        </>
      ) : (
        station.slots.map((slot) => <BottleOnPlinth key={slot.id} slot={slot} style={style} led={led} {...goods} />)
      )}
      {style.Decor && <style.Decor />}
      {!active && !intro && (
        <mesh
          geometry={ARCH_SHAPE} position-z={0.35}
          onClick={(e) => { if (e.delta > 8) return; e.stopPropagation(); onGo(i); }}
          onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}
        >
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
