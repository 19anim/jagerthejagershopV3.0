// The visitors, put together from the loose parts in people.glb and moved by code.
import { Group } from "three";

const HEAD = 1.3; // big heads: the face is what the player has to read
const MINOR = 0.7;
const STEPS = [1, 0.5, 0.5, 0.38, 1, 1, 1]; // short in a long coat, or the knees come through
// Everybody has the same head, so the colour of the skin and the lips makes them different people.
const SKIN = ["#cf9468", "#e6b48b", "#c9976f", "#eec3a2", "#d9a479", "#bd8258", "#dda77c"];
const LIPS = ["#a5614c", "#c4685c", "#9c5f4c", "#b52e37", "#b06a55", "#9c5243", "#c07560"];

const pivot = (x, y, z, ...children) => {
  const group = new Group();
  group.position.set(x, y, z);
  children.filter(Boolean).forEach((child) => {
    child.position.set(0, 0, 0);
    group.add(child);
  });
  return group;
};

const limbs = (part, name) => {
  const make = (side) => {
    const mesh = part(name);
    const { x, y, z } = mesh.position;
    const joint = pivot(x * side, y, z, mesh);
    joint.scale.x = side;
    return joint;
  };
  return [make(1), make(-1)];
};

// How far an elbow or a knee is bent, 0 to 1.
const bend = (joint, amount) => joint.traverse(({ morphTargetInfluences: m }) => { if (m) m[0] = amount; });

// One customer who can wear any of the six looks, or be the schoolchild, with any of the faces.
export const createPerson = (part) => {
  const root = new Group();
  const skull = part("skull");
  const neck = skull.position.clone();
  const faces = Object.fromEntries(["eyes", "lids", "mouth", "hollow", "grin"].map((name) => [name, part(`face_${name}`)]));
  const names = ["look0", "look1", "look2", "look3", "look4", "look5", "minor"];
  const hats = names.map((name) => part(`${name}_hat`));
  const head = pivot(neck.x, neck.y, neck.z, skull, ...Object.values(faces), ...hats);
  head.scale.setScalar(HEAD);
  const outfits = names.map((name) => {
    const group = new Group();
    const [arms, legs] = [limbs(part, `${name}_arm`), limbs(part, `${name}_leg`)];
    group.add(part(`${name}_body`), ...arms, ...legs);
    root.add(group);
    return { group, arms, legs };
  });
  root.add(head);
  const own = {};
  root.traverse((one) => {
    const { name } = one.material || {};
    if (name === "skin" || name === "lip") {
      const { onBeforeCompile } = one.material;
      one.material = own[name] ||= Object.assign(one.material.clone(), { onBeforeCompile }); // clone() leaves it out
    }
  });
  let worn = outfits[0], tell = "", reach = 1;

  return {
    root,
    dress: ({ kind, look, tell: next }) => {
      const index = kind === "minor" ? 6 : look;
      tell = next;
      worn = outfits[index];
      reach = STEPS[index];
      own.skin.color.set(SKIN[index]);
      own.lip.color.set(LIPS[index]);
      outfits.forEach(({ group }, i) => { group.visible = i === index; });
      hats.forEach((hat, i) => { hat.visible = i === index; });
      faces.hollow.visible = tell === "eyes";
      faces.mouth.visible = tell !== "grin";
      faces.grin.visible = tell === "grin";
      root.scale.setScalar(kind === "minor" ? MINOR : 1);
      head.scale.setScalar(kind === "minor" ? HEAD * 1.18 : HEAD);
    },
    // `stride` grows with the way walked; `pace` 0 stands still, 1 walks, more hurries.
    pose: (stride, pace, time) => {
      const still = tell === "glide";
      const shut = !still && tell !== "eyes" && (time + SKIN.indexOf(`#${own.skin.color.getHexString()}`)) % 3.4 < 0.11;
      faces.lids.visible = shut;
      faces.eyes.visible = !shut && tell !== "eyes";
      const swing = still ? 0 : Math.sin(stride) * Math.min(0.34 + pace * 0.14, 0.75) * Math.min(1, pace * 3) * reach;
      worn.legs[0].rotation.x = swing;
      worn.legs[1].rotation.x = -swing;
      const step = still ? 0 : Math.cos(stride) * Math.min(1, pace);
      bend(worn.legs[0], Math.max(0, -step) * 0.55 * (0.4 + 0.6 * reach));
      bend(worn.legs[1], Math.max(0, step) * 0.55 * (0.4 + 0.6 * reach));
      const long = tell === "arms";
      worn.arms.forEach((arm, i) => {
        const side = i ? -1 : 1;
        arm.scale.y = long ? 1.72 : 1;
        arm.rotation.x = long ? 0.05 * Math.sin(stride + i) : (-swing / reach) * side * 0.85;
        arm.rotation.z = side * (long ? 0.05 : 0.09);
        bend(arm, long || still ? 0 : 0.22 + 0.5 * Math.max(0, -arm.rotation.x));
      });
      root.position.y = still ? 0.07 : Math.abs(Math.cos(stride)) * 0.035 * Math.min(1, pace);
      root.rotation.z = still ? 0 : 0.018 * Math.sin(stride);
      head.rotation.set(still ? 0.12 : 0.04 * Math.sin(stride * 2), 0, still ? 0 : 0.025 * Math.sin(time * 1.3));
    },
  };
};

// The horned thing.
export const createThing = (part) => {
  const root = new Group();
  const skull = part("thing_head");
  const { x, y, z } = skull.position;
  const head = pivot(x, y, z, skull);
  const [arms, legs] = [limbs(part, "thing_arm"), limbs(part, "thing_leg")];
  root.add(part("thing_body"), head, ...arms, ...legs);
  return {
    root,
    // `reach` 0 hangs its arms, 1 has them out in front.
    pose: (stride, pace, time, reach = 0) => {
      const swing = Math.sin(stride) * 0.5 * Math.min(1, pace);
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      const step = Math.cos(stride) * Math.min(1, pace);
      bend(legs[0], Math.max(0, -step) * 0.6);
      bend(legs[1], Math.max(0, step) * 0.6);
      arms.forEach((arm, i) => {
        const side = i ? -1 : 1;
        arm.rotation.x = -swing * side * 0.5 * (1 - reach) - reach * (1.32 + 0.1 * Math.sin(time * 31 + i * 2));
        arm.rotation.z = side * (0.08 - reach * 0.12);
        bend(arm, 0.25 + 0.2 * reach * (1 + Math.sin(time * 23 + i)));
      });
      // A small twitch now and then, like a badly cut film.
      const twitch = Math.sin(time * 2.1) > 0.93 ? Math.sin(time * 70) * 0.16 : 0;
      head.rotation.set(0.1 + reach * 0.04, 0, 0.16 * Math.sin(time * 0.8) + twitch);
    },
  };
};
