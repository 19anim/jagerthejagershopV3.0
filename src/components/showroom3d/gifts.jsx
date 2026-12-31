// The gift cabinet: one object on the shelf stands for each category that is not a drink.
// Shapes come from gift-geometry.js in millimetres; every object is scaled to fill its shelf, about 0.42 wide and 0.6 tall.
import { useMemo } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { BackSide, BoxGeometry, Color, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import flaskUrl from "../../assets/gifts/flask.webp";
import glassUrl from "../../assets/gifts/glass.webp";
import hatUrl from "../../assets/gifts/hat.webp";
import markUrl from "../../assets/gifts/mark.webp";
import packUrl from "../../assets/gifts/pack.webp";
import furUrl from "../../assets/gifts/stag-fur.webp";
import stagUrl from "../../assets/gifts/stag.glb?url";
import tinUrl from "../../assets/gifts/tin.webp";
import woodUrl from "../../assets/shop3d-textures/dark_wood_diff.webp";
import { Bottle } from "./bottle";
import { PACK, flask, giftBox, hat, lighter, pack, stopper, tin, tumbler } from "./gift-geometry";
import { useMap } from "./materials";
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

const metal = (color, roughness, more) => new MeshStandardMaterial({ color, metalness: 1, roughness, ...more });
const paint = (color, roughness, more) => new MeshStandardMaterial({ color, roughness, ...more });
const gold = metal("#d9a441", 0.2, { envMapIntensity: 1.5 });
const steel = metal("#d3d6d8", 0.3, { envMapIntensity: 2 });
const black = new MeshBasicMaterial({ color: "#050303" });
const rubber = paint("#15151a", 0.72);
const charcoal = paint("#141a18", 0.42, { metalness: 0.35 });
const SHADOW = /glass|body|case|cloth|carton|base|lid|rubber|stand|cap|stag|antlers/;

// One mesh per part, drawn with the material of the same name.
const Parts = ({ parts, materials, order = {}, ...props }) => (
  <group {...props}>
    {Object.entries(materials).map(([name, material]) => (
      <mesh key={name} geometry={parts[name]} material={material} renderOrder={order[name] || 0} castShadow={SHADOW.test(name)} receiveShadow={!order[name]} />
    ))}
  </group>
);

// A printed sheet as the map of a new material.
const usePrint = (url, build) => {
  const map = useTexture(url, (t) => {
    t.colorSpace = SRGBColorSpace;
    t.wrapS = RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
  });
  return useMemo(() => build(map), [map, build]);
};

// Lays a print twice round an object, with the point `middle` of its width at the front.
const twice = (map, middle) => {
  map.repeat.x = 2;
  map.offset.x = middle;
};

// Frosted shot glasses: clear with a pour inside, dark green, and orange.
const frosted = (color, tint, opacity, deep, transmission = 0.86) => ({
  real: new MeshPhysicalMaterial({ color, roughness: 0.3, transmission, ior: 1.45, thickness: 2, attenuationColor: new Color(tint), attenuationDistance: deep, envMapIntensity: 1.1 }),
  simple: new MeshStandardMaterial({ color: tint, roughness: 0.42, transparent: true, opacity, depthWrite: false, envMapIntensity: 1.2 }),
});
const lip = (color) => new MeshPhysicalMaterial({ color, roughness: 0.06, transparent: true, opacity: 0.62, envMapIntensity: 1.8 });
const herb = new MeshPhysicalMaterial({ color: "#220603", roughness: 0.2, envMapIntensity: 0.25 });
const amber = new MeshPhysicalMaterial({ color: "#ec7d12", roughness: 0.12, envMapIntensity: 0.5 });
const GLASSES = [
  { at: [-0.106, 0, 0.05], turn: 0.16, glass: frosted("#ffffff", "#f1f7f5", 0.36, 0.5, 0.93), lip: lip("#f4fbf9"), drink: herb, ink: ["#ffffff", 0.55] },
  { at: [0.108, 0, 0.07], turn: 0.5, glass: frosted("#ffb055", "#ff8a1c", 0.6, 0.09), lip: lip("#ffc27a"), drink: amber, ink: ["#ffdca8", 0.6], word: true },
  { at: [0.006, 0.085, -0.115], turn: 0, glass: frosted("#5fae7c", "#0f5a30", 0.68, 0.06), lip: lip("#7fc79a"), drink: herb, ink: ["#d8f0dd", 0.6] },
];
const glassPrint = (map) => {
  const ink = (color, opacity) => new MeshStandardMaterial({ map, color, opacity, transparent: true, depthWrite: false, roughness: 0.5 });
  return { names: GLASSES.map(({ ink: [color, opacity] }) => ink(color, opacity)), word: ink("#ffffff", 1) };
};
const GLASS_ORDER = { glass: 1, lip: 2, name: 3, word: 3 };
const Glasses = () => {
  const { quality } = useShowroom();
  const print = usePrint(glassUrl, glassPrint);
  return (
    <>
      <mesh position={[0.006, 0.0425, -0.115]} material={charcoal} receiveShadow castShadow><boxGeometry args={[0.24, 0.085, 0.2]} /></mesh>
      {GLASSES.map(({ at, turn, glass, word, ...rest }, i) => (
        <Parts
          key={i} parts={tumbler()} position={at} rotation-y={turn} scale={0.0045} order={GLASS_ORDER}
          materials={{ drink: rest.drink, glass: glass[quality.realGlass ? "real" : "simple"], lip: rest.lip, name: print.names[i], ...(word && { word: print.word }) }}
        />
      ))}
    </>
  );
};

// Stag-head pourer standing in a low holder. The head is a sculpted model with its fur in a normal map.
const Pourer = () => {
  const { nodes } = useGLTF(stagUrl);
  const fur = useTexture(furUrl, (t) => { t.flipY = false; t.needsUpdate = true; });
  const materials = useMemo(() => ({
    stag: metal("#dba43f", 0.27, { envMapIntensity: 1.5, normalMap: fur, normalScale: new Vector2(1.1, 1.1) }),
    antlers: gold, rubber, throat: black, tube: steel, stand: charcoal, band: gold,
  }), [fur]);
  const parts = { ...stopper(), stag: nodes.stag.geometry, antlers: nodes.antlers.geometry };
  return <Parts parts={parts} materials={materials} position-y={0.2} rotation-y={0.32} scale={0.0945} />;
};

const orange = paint("#e2570f", 0.4);
const capGreen = paint("#1a4a2c", 0.42);
const flaskLook = (map) => ({ body: new MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 }), trim: orange, cap: capGreen, pin: steel });
const Flask = () => <Parts parts={flask()} materials={usePrint(flaskUrl, flaskLook)} rotation-y={-0.28} scale={0.0047} />;

// The sheet shows the front and one side of the tin.
const tinLook = (map) => {
  twice(map, 430 / 1500);
  return { body: new MeshStandardMaterial({ map, metalness: 0.45, roughness: 0.4 }), rim: gold };
};
const Tin = () => <Parts parts={tin()} materials={usePrint(tinUrl, tinLook)} rotation-y={-0.52} scale={0.00245} />;

const chrome = metal("#d9dcde", 0.26, { envMapIntensity: 2.2 });
const wick = paint("#cbbd9c", 0.95);
const lighterLook = (map) => ({ case: chrome, insert: steel, wheel: metal("#83878a", 0.4, { envMapIntensity: 2 }), wick, dark: black, mark: new MeshStandardMaterial({ map, color: "#3a3c3b", metalness: 0.6, roughness: 0.7, transparent: true }) });
const Lighter = () => <Parts parts={lighter()} materials={usePrint(markUrl, lighterLook)} order={{ mark: 1 }} position-x={0.06} rotation-y={0.26} scale={0.0067} />;

const hatLook = (map) => {
  twice(map, 0.5);
  return { cloth: new MeshStandardMaterial({ map, roughness: 0.92 }), lining: paint("#10130f", 0.95, { side: BackSide }) };
};
const Hat = () => (
  <>
    <mesh position-y={0.1} material={charcoal} castShadow><cylinderGeometry args={[0.07, 0.115, 0.2, 48]} /></mesh>
    <Parts parts={hat()} materials={usePrint(hatUrl, hatLook)} position={[0, 0.14, 0]} rotation={[0.2, -0.2, 0]} scale={0.00142} />
  </>
);

const PACK_SCALE = 0.00166;
const packLook = (map) => ({ carton: new MeshStandardMaterial({ map, roughness: 0.62 }), tray: paint("#17241d", 0.8), shots: metal("#b98a5c", 0.24, { side: DoubleSide }) });
const Pack = () => (
  <group rotation-y={-0.2}>
    <Parts parts={pack()} materials={usePrint(packUrl, packLook)} scale={PACK_SCALE} />
    {/* The real 1 litre bottle, at the same scale, behind the left window. */}
    <Bottle model="goc-1000ml" scale={PACK_SCALE * 1000} position={[(-0.232 * PACK.w) * PACK_SCALE, 0.03, 0.002]} />
  </group>
);

const silk = paint("#d8560f", 0.34, { side: DoubleSide });
const GIFT_BOX = { base: paint("#0d3420", 0.55), lid: paint("#124229", 0.5), ribbon: silk, bow: silk };
const GiftBox = () => <Parts parts={giftBox()} materials={GIFT_BOX} rotation-y={-0.35} scale={0.0019} />;

// Categories this list does not know get a gift box.
const GIFTS = { pack: Pack, glass: Glasses, pourer: Pourer, flask: Flask, souvenir: Hat, zippo: Lighter, tinbox: Tin };
export const GiftObject = ({ kind }) => {
  const Model = GIFTS[kind] || GiftBox;
  return <Model />;
};
