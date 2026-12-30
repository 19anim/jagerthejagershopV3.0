// Materials, textures and shapes shared by the room, the plinths and the decorations.
import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { LatheGeometry, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2 } from "three";

export const brass = new MeshStandardMaterial({ color: "#c99a45", metalness: 1, roughness: 0.28 });
export const dark = new MeshStandardMaterial({ color: "#16211b", roughness: 0.6, metalness: 0.25 });

// A repeating copy of a texture.
export const useMap = (url, x, y) => {
  const base = useTexture(url);
  return useMemo(() => {
    const t = base.clone();
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(x, y);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [base, x, y]);
};

// Points [radius, y] spun round the vertical axis.
export const lathe = (points, segments = 48) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments);

// A drum with a softly rounded top edge.
export const plinthGeometry = (radius, height, bevel = 0.025) => {
  const points = [[0, 0], [radius, 0]];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    points.push([radius - bevel + Math.cos(a) * bevel, height - bevel + Math.sin(a) * bevel]);
  }
  return lathe([...points, [0, height]], 72);
};
