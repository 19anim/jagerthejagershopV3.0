// Moves the camera and the one shadow-casting light. Both travel in polar coordinates round the
// room centre, so changing station swings along the arc instead of cutting across.
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import { R, angleOf } from "./room";
import { useShowroom } from "./showroom-context";

const { damp, degToRad, smoothstep } = MathUtils;
const polar = (p) => ({ a: Math.atan2(p.x, -p.z), r: Math.hypot(p.x, p.z), y: p.y });
const place = ({ a, r, y }, target) => target.set(Math.sin(a) * r, y, -Math.cos(a) * r);

export const CameraRig = ({ index, count, picked, overview, intro }) => {
  const { quality, reduce, motion } = useShowroom();
  const { camera, size } = useThree();
  const key = useRef(), centre = useRef();
  const cam = useRef(null), look = useRef(null);
  const v = useMemo(() => new Vector3(), []);

  useFrame(({ clock, pointer }, dt) => {
    const { born } = motion.current;
    const aspect = size.width / size.height, portrait = aspect < 0.8;
    const sway = reduce ? { x: 0, y: 0 } : pointer;
    const a = angleOf(index, count);
    let fov = portrait ? 48 : 28, wantCam, wantLook;
    if (overview) {
      fov = portrait ? 62 : 40;
      // Off-axis, so the centrepiece does not hide the arch in the middle.
      wantCam = { a: (portrait ? 0.4 : 0.46) - sway.x * 0.05, r: intro ? -7.9 : -7.4, y: (portrait ? 2.2 : 1.75) + sway.y * 0.12 };
      wantLook = { a: portrait ? 0.2 : 0.06, r: 5, y: portrait ? 1.5 : 1.3 };
    } else {
      const tan = Math.tan(degToRad(fov / 2));
      // Station space to room space.
      const toRoom = (x, y, z) => { const o = R - z; return polar(v.set(Math.sin(a) * o + Math.cos(a) * x, y, -Math.cos(a) * o + Math.sin(a) * x)); };
      if (picked) {
        const [x, y, z] = picked.at;
        const dist = (portrait ? 2.75 : 2.7) * picked.zoom;
        // Leaves room for the panel: beside the bottle on wide screens, below it on phones.
        const shift = portrait ? 0 : dist * tan * aspect * 0.32;
        const drop = portrait ? 0.11 * dist : 0;
        wantLook = toRoom(x + shift, y - drop, z);
        wantCam = toRoom(x + shift, y - drop + 0.045 * dist, z + dist);
      } else {
        const dist = Math.max(portrait ? 5.4 : 6.7, 1.34 / (tan * aspect));
        const y = portrait ? 0.72 : 0.98;
        wantLook = toRoom(0, y, 0);
        wantCam = toRoom(sway.x * 0.28, y + 0.32 + sway.y * 0.1, dist);
      }
    }
    cam.current ??= intro ? { a: 0.75, r: -8.2, y: 0.6 } : { ...wantCam };
    look.current ??= { ...wantLook };
    if (!camera.userData.ready) { camera.fov = fov; camera.userData.ready = true; }
    const speed = reduce ? 1000 : intro ? (born === null ? 0 : 0.7) : 2.7;
    ["a", "r", "y"].forEach((k) => {
      cam.current[k] = damp(cam.current[k], wantCam[k], speed, dt);
      look.current[k] = damp(look.current[k], wantLook[k], speed * 1.1, dt);
    });
    place(cam.current, camera.position);
    // Step aside to pass the centrepiece instead of flying through it.
    const { r, a: t } = cam.current;
    const side = 2.5 * smoothstep(r, -5, -1.2) * (1 - smoothstep(r, 0.1, 1.7));
    camera.position.x += Math.cos(t) * side;
    camera.position.z += Math.sin(t) * side;
    camera.lookAt(place(look.current, v));
    camera.fov = damp(camera.fov, fov, speed, dt);
    camera.updateProjectionMatrix();

    const face = look.current.a, lx = Math.sin(face), lz = -Math.cos(face);
    const out = (o, s) => [lx * o + Math.cos(face) * s, lz * o + Math.sin(face) * s];
    const [px, pz] = overview ? [-2.6, 5] : out(4.2, -2.4), [tx, tz] = overview ? [0, -0.2] : out(R + 0.3, 0);
    key.current.position.set(px, 4.7, pz);
    key.current.target.position.set(tx, overview ? 1.1 : 0.7, tz);
    key.current.target.updateMatrixWorld();
    const on = intro ? smoothstep(clock.elapsedTime - (born ?? clock.elapsedTime), 2.3, 3.4) : 1;
    key.current.intensity = on * (overview ? 95 : 52);
    centre.current.intensity = on * (overview ? 26 : 9);
  });

  return (
    <>
      <spotLight
        ref={key} angle={0.42} penumbra={0.9} decay={2} color="#fff1de" castShadow
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-near={1} shadow-camera-far={14}
      />
      <pointLight ref={centre} position={[0, 3.7, 0]} distance={9} decay={2} color="#ffdcb0" />
    </>
  );
};
