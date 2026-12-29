import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry, CatmullRomCurve3, Color, Euler, Float32BufferAttribute, Matrix4, MeshBasicMaterial,
  MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glowMaterial } from "./theme-kit";

// A theme can hang dozens of small static things. Collected here and merged, they
// cost five draw calls in all (shadow pass included) instead of one or more each.

const PAINTED = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const BULB = new SphereGeometry(1, 8, 6);
const BULB_MATERIAL = new MeshBasicMaterial({ toneMapped: false });

export const place = (position, { rotation = [0, 0, 0], scale = 1 } = {}) =>
  new Matrix4().compose(
    new Vector3(...position),
    new Quaternion().setFromEuler(new Euler(...rotation)),
    Array.isArray(scale) ? new Vector3(...scale) : new Vector3(scale, scale, scale)
  );

// Copy of `geometry`, moved by `matrix` and painted one colour, ready to merge.
const painted = (geometry, colour, matrix) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  g.applyMatrix4(matrix);
  g.deleteAttribute("uv");
  const c = new Color(colour);
  const n = g.attributes.position.count;
  g.setAttribute("color", new Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return g;
};

export const createDecor = () => {
  const decor = { solids: [], trims: [], stars: [], bulbs: [] };
  const box = new BoxGeometry();
  const bow = new TorusGeometry(0.04, 0.012, 6, 16);

  // Solids cast a shadow, trims (wires, ropes, ribbons) are too thin for a clean one.
  const solid = (geometry, colour, matrix) => decor.solids.push(painted(geometry, colour, matrix));
  const trim = (geometry, colour, matrix) => decor.trims.push(painted(geometry, colour, matrix));
  const star = (geometry, matrix) => decor.stars.push(painted(geometry, "#ffffff", matrix));
  const bulbs = (points, colours, size, matrix = new Matrix4()) => {
    const s = size * matrix.getMaxScaleOnAxis();
    points.forEach((p, i) => decor.bulbs.push({ at: p.clone().applyMatrix4(matrix), size: s, colour: colours[i % colours.length] }));
  };
  // Rope or wire hung from evenly spaced hooks in `swags` loops, with `count` or so bulbs under it.
  const swag = ({ from, to, sag, swags = 1, count, colours, size, radius = 0.004, rope = "#111111" }) => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const steps = Math.round((count - 1) / swags) * swags;
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const p = a.clone().lerp(b, i / steps);
      p.y -= Math.abs(Math.sin((Math.PI * swags * i) / steps)) * sag;
      return p;
    });
    trim(new TubeGeometry(new CatmullRomCurve3(points), steps * 2, radius, radius > 0.01 ? 6 : 4), rope, new Matrix4());
    bulbs(points, colours, size, new Matrix4().makeTranslation(0, -Math.max(0.03, radius * 0.9), 0));
  };
  // Gift box with a ribbon cross and a bow, standing on the origin of `matrix`.
  const gift = (matrix, { size: [w, h, d] = [0.3, 0.22, 0.3], colour = "#c8102e", ribbon = "#f2c14e" } = {}) => {
    const part = (position, options) => matrix.clone().multiply(place(position, options));
    solid(box, colour, part([0, h / 2, 0], { scale: [w, h, d] }));
    trim(box, ribbon, part([0, h / 2, 0], { scale: [w + 0.008, h + 0.008, 0.04] }));
    trim(box, ribbon, part([0, h / 2, 0], { scale: [0.04, h + 0.01, d + 0.008] }));
    trim(bow, ribbon, part([0, h + 0.035, 0], { rotation: [0, 0, Math.PI / 4] }));
  };
  return { decor, solid, trim, star, bulbs, swag, gift };
};

const BulbCloud = ({ bulbs }) => {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new Matrix4();
    const c = new Color();
    bulbs.forEach(({ at, size, colour }, i) => {
      ref.current.setMatrixAt(i, m.makeScale(size, size, size).setPosition(at));
      ref.current.setColorAt(i, c.set(colour).multiplyScalar(2.2)); // over 1, so it blooms
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [bulbs]);
  return <instancedMesh ref={ref} args={[BULB, BULB_MATERIAL, bulbs.length]} />;
};

export const MergedDecor = ({ decor }) => {
  const [solids, trims, stars] = useMemo(() => [decor.solids, decor.trims, decor.stars].map((list) => mergeGeometries(list)), [decor]);
  return (
    <group>
      <mesh geometry={solids} material={PAINTED} castShadow />
      <mesh geometry={trims} material={PAINTED} />
      <mesh geometry={stars} material={glowMaterial("#ffd23f", 2)} />
      <BulbCloud bulbs={decor.bulbs} />
    </group>
  );
};
