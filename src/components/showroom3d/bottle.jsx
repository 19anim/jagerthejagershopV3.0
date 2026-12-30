// One bottle modelled in Blender, dressed as any product by its colours and label.
// See utils/bottle-art.js for which product gets which model ("goc-700ml").
import { useMemo } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { Color, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace } from "three";
import bottleUrl from "../../assets/bottles/bottle.glb?url";
import scriptUrl from "../../assets/bottles/cap-script.webp";
import { BOTTLE_HEIGHTS } from "../../utils/bottle-art";
import { useShowroom } from "./showroom-context";

const LABELS = import.meta.glob("../../assets/bottles/label-*.webp", { query: "?url", import: "default", eager: true });
const labelUrl = (model) => LABELS[`../../assets/bottles/label-${model}.webp`];

useGLTF.preload(bottleUrl);
const useBottleMeshes = () => {
  const { nodes } = useGLTF(bottleUrl);
  return useMemo(() => Object.values(nodes).filter((node) => node.isMesh), [nodes]);
};
export const useGlassMeshes = () => {
  const meshes = useBottleMeshes();
  return useMemo(() => meshes.filter((mesh) => mesh.material.name === "glass"), [meshes]);
};
export const bottleScale = (model) => BOTTLE_HEIGHTS[model.split("-")[1]];

// `real` bends light but makes the whole scene render twice; `simple` is a plain see-through coat.
const glass = (real, simple) => ({
  real: new MeshPhysicalMaterial({ transmission: 1, roughness: 0.02, ior: 1.5, thickness: 0.1, envMapIntensity: 1.3, ...real }),
  simple: new MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.06, envMapIntensity: 1.5, ...simple }),
});
const GREEN = glass(
  { color: "#9fdcaa", attenuationColor: new Color("#0b6b30"), attenuationDistance: 0.07 },
  { color: "#08240f", opacity: 0.6 }
);
const CLEAR = glass(
  { color: "#ffffff", attenuationColor: new Color("#eef4ee"), attenuationDistance: 1, thickness: 0.04 },
  { color: "#4a4a4a", opacity: 0.12 }
);
// Light passes through the thin edges of the liquid, so it glows a little at grazing angles.
const liquid = (color, edge, power) => {
  const m = new MeshPhysicalMaterial({ color, roughness: 0.12, envMapIntensity: 0.35 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.edge = { value: new Color(edge) };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 edge;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += edge * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), ${power.toFixed(1)});`);
  };
  m.customProgramCacheKey = () => `liquid${power}`;
  return m;
};
const HERB = liquid("#1b0a05", "#7a2c14", 2);
const cap = (base, stripe, script, metal) => ({
  cap: new MeshPhysicalMaterial({ color: base, metalness: 0.45, roughness: 0.28, clearcoat: 0.6 }),
  "cap-stripe": new MeshStandardMaterial({ color: stripe, roughness: 0.4 }),
  "cap-gold": new MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.28 }),
  script,
});
const LOOKS = {
  goc: { glass: GREEN, liquid: HERB, ...cap("#0c3a20", "#e2521c", "#f0e6c8", "#d8ae5a") },
  duc: { glass: GREEN, liquid: HERB, ...cap("#0a2415", "#c8441a", "#e3bd6a", "#d8ae5a") },
  cam: { glass: CLEAR, liquid: liquid("#e07a16", "#ff9a2e", 1.2), ...cap("#e8690f", "#f7c98a", "#fffaf0", "#e9c877") },
  winter: { glass: CLEAR, liquid: liquid("#5c0d0c", "#b3241c", 1.4), ...cap("#4a0d26", "#d8a878", "#e9c3a0", "#d8a878") },
  coldbrew: { glass: GREEN, liquid: liquid("#120907", "#4a2414", 2.1), ...cap("#2b2d31", "#ee6a24", "#d4d6d6", "#8d9092") },
  scharf: { glass: GREEN, liquid: HERB, ...cap("#0b2e2b", "#c22a20", "#eef3f0", "#b9bdbb") },
  manifest: { glass: CLEAR, liquid: liquid("#4d0f05", "#d2441a", 1.1), ...cap("#241012", "#b9bdbb", "#f7f1e8", "#c9ccca") },
};
const ORDER = { glass: 1, label: 2, script: 2 }; // print sits on top of the glass

const asPrint = (maps) => maps.forEach((map) => {
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  map.flipY = false; // glTF UVs start at the top
  map.needsUpdate = true;
});

// Base at y = 0, label faces +z. `scale` 1 is life size.
export const Bottle = ({ model, scale = 1, ...props }) => {
  const { quality } = useShowroom();
  const look = LOOKS[model.split("-")[0]];
  const meshes = useBottleMeshes();
  const [paper, script] = useTexture([labelUrl(model), scriptUrl], asPrint);
  const parts = useMemo(() => ({
    ...look,
    glass: look.glass[quality.realGlass ? "real" : "simple"],
    label: new MeshStandardMaterial({ map: paper, transparent: true, roughness: 0.55, envMapIntensity: 0.7 }),
    script: new MeshStandardMaterial({ map: script, color: look.script, transparent: true, metalness: 0.5, roughness: 0.35 }),
  }), [paper, script, look, quality.realGlass]);
  return (
    <group scale={scale * bottleScale(model)} {...props}>
      {meshes.map(({ name, geometry, material }) => (
        <mesh key={name} geometry={geometry} material={parts[material.name]} renderOrder={ORDER[material.name] || 0} castShadow={/glass|cap/.test(material.name)} />
      ))}
    </group>
  );
};
