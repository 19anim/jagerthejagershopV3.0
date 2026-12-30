// What the bottles stand on: a different plinth for each station.
import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import oakUrl from "../../assets/shop3d-textures/oak_diff.webp";
import { brass, lathe, plinthGeometry, useMap } from "./materials";

const hoopMat = new MeshStandardMaterial({ color: "#5b5e60", metalness: 0.9, roughness: 0.42 });
const barrel = (r, h) => {
  const bulge = (t) => r * (0.86 + 0.14 * Math.sin(t * Math.PI));
  const body = [[0, h - 0.025], [r * 0.8, h - 0.025], [r * 0.8, h]];
  for (let i = 0; i <= 20; i++) body.push([bulge(1 - i / 20), h * (1 - i / 20)]);
  const hoop = (t) => {
    const a = bulge(t) + 0.004, b = bulge(t + 0.07) + 0.004;
    return lathe([[a, h * t], [a + 0.008, h * t], [b + 0.008, h * (t + 0.07)], [b, h * (t + 0.07)]]);
  };
  return { body: lathe(body.reverse()), hoops: mergeGeometries([0.04, 0.24, 0.69, 0.89].map(hoop)) };
};

const Barrel = ({ r, h }) => {
  const oak = useMap(oakUrl, 3, 1);
  const { body, hoops } = useMemo(() => barrel(r, h), [r, h]);
  return (
    <>
      <mesh geometry={body} castShadow receiveShadow><meshStandardMaterial map={oak} color="#b98f62" roughness={0.75} side={DoubleSide} /></mesh>
      <mesh geometry={hoops} material={hoopMat} castShadow />
      <mesh position-y={h - 0.012} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[r * 0.82, 48]} /><meshStandardMaterial map={oak} color="#a47d54" roughness={0.8} /></mesh>
    </>
  );
};

export const Plinth = ({ style, r, h, led }) => {
  const drum = useMemo(() => plinthGeometry(r, h), [r, h]);
  if (style.look === "oak") return <Barrel r={r} h={h} />;
  const metal = style.look === "metal";
  return (
    <>
      <mesh geometry={drum} castShadow receiveShadow>
        <meshStandardMaterial color={metal ? "#17191b" : style.plinth} roughness={metal ? 0.3 : 0.75} metalness={metal ? 0.8 : 0} envMapIntensity={metal ? 1 : 0.6} />
      </mesh>
      {metal && <mesh position-y={h - 0.05} rotation-x={Math.PI / 2} material={led}><torusGeometry args={[r + 0.001, 0.006, 8, 96]} /></mesh>}
      {style.trim && <mesh position-y={h - 0.055} rotation-x={Math.PI / 2} material={brass}><torusGeometry args={[r, 0.012, 10, 96]} /></mesh>}
    </>
  );
};
