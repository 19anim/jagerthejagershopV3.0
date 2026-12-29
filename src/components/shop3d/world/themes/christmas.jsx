import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Banner, starGeometry } from "./theme-kit";
import { MergedDecor, createDecor, place } from "./merged-decor";
import { ANCHORS, COUNTER, GONDOLAS, GONDOLA_TOP } from "../../../../utils/shop3d/layout";

const COLOURS = ["#ff4d4d", "#ffd27a", "#6fd3ff", "#8dff7a"];
const WARM = ["#ffd27a"];
const PINE = "#1f5a32";
const ROPE = "#2a7a44";
const RED = "#c8102e";
const GOLD = "#f2c14e";
const CREAM = "#f3efe3";

const TRUNK = new CylinderGeometry(0.06, 0.08, 0.36, 10).translate(0, 0.18, 0);
const TIERS = mergeGeometries([
  new ConeGeometry(0.55, 0.8, 18).translate(0, 0.7, 0),
  new ConeGeometry(0.45, 0.7, 18).translate(0, 1.2, 0),
  new ConeGeometry(0.32, 0.6, 18).translate(0, 1.7, 0),
]);
const STAR = starGeometry(0.16, 0.07, 0.04);
const RING = new TorusGeometry(0.3, 0.085, 10, 36);
const BOX = new BoxGeometry();
// Bulbs wind up the outside of the tiers.
const SPIRAL = Array.from({ length: 71 }, (_, i) => {
  const t = i / 70;
  const a = t * Math.PI * 11;
  const r = 0.57 * (1 - t) + 0.07;
  return new Vector3(Math.cos(a) * r, 0.36 + t * 1.55, Math.sin(a) * r);
});
const WREATH = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return new Vector3(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.09);
});

const { awning, christmasTree, counterTop, doorSides, facadeBand, shelfCrowns, windowInside } = ANCHORS;
const { decor, solid, trim, star, bulbs, swag, gift } = createDecor();

// 2.2 m tall at scale 1.
const tree = (position, scale = 1, bulb = 0.03) => {
  const m = place(position, { scale });
  solid(TRUNK, "#5a3a22", m);
  solid(TIERS, PINE, m);
  star(STAR, m.clone().multiply(place([0, 2.08, 0])));
  bulbs(SPIRAL, COLOURS, bulb, m);
};
const wreath = (position) => {
  const m = place(position);
  trim(RING, ROPE, m);
  trim(BOX, RED, m.clone().multiply(place([-0.09, -0.3, 0.1], { rotation: [0, 0, 0.35], scale: [0.17, 0.11, 0.04] })));
  trim(BOX, RED, m.clone().multiply(place([0.09, -0.3, 0.102], { rotation: [0, 0, -0.35], scale: [0.17, 0.11, 0.04] })));
  bulbs(WREATH, COLOURS, 0.024, m);
};
const giftPair = ([x, y, z], scale = 1) => {
  gift(place([x + 0.42 * scale, y, z + 0.3 * scale], { rotation: [0, 0.3, 0], scale }), { colour: RED, ribbon: GOLD });
  gift(place([x - 0.32 * scale, y, z + 0.36 * scale], { rotation: [0, -0.4, 0], scale }), { size: [0.26, 0.3, 0.26], colour: CREAM, ribbon: RED });
};

// Street side. The awning string hangs in front of the valance (outer face z ≈ 6.86):
// anything behind it cannot be seen from the street.
const facadeZ = facadeBand.z + 0.08;
swag({ from: [facadeBand.x0, facadeBand.y, facadeZ], to: [facadeBand.x1, facadeBand.y, facadeZ], swags: 5, sag: 0.22, count: 81, colours: COLOURS, size: 0.045, radius: 0.055, rope: ROPE });
swag({ from: [awning.x0, 2.7, 6.93], to: [awning.x1, 2.7, 6.93], swags: 6, sag: 0.16, count: 79, colours: COLOURS, size: 0.045 });
wreath([0.5, 1.75, 5.7]);
tree(christmasTree, 1.12, 0.04);
tree(doorSides[0], 0.52, 0.05);

// Shop side. The ceiling strings stay clear of the fan.
tree(windowInside);
giftPair(windowInside);
[0.9, -1.6, -4.0].forEach((z) => swag({ from: [-4.6, 3.5, z], to: [4.6, 3.5, z], swags: 3, sag: 0.25, count: 61, colours: WARM, size: 0.03 }));
shelfCrowns.forEach((c) => swag({ ...c, swags: 5, sag: 0.1, count: 61, colours: COLOURS, size: 0.028, radius: 0.035, rope: ROPE }));
GONDOLAS.forEach((g) => {
  const [x, y, z] = [g.x, GONDOLA_TOP + 0.06, g.z1 - 0.4];
  tree([x, y, z], 0.42, 0.045);
  giftPair([x, y, z - 0.1], 0.7);
});
const edge = [COUNTER.x0 - 0.15, COUNTER.top - 0.04];
swag({ from: [...edge, COUNTER.z0], to: [...edge, COUNTER.z1], swags: 3, sag: 0.14, count: 37, colours: COLOURS, size: 0.024, radius: 0.03, rope: ROPE });
gift(place(counterTop), { size: [0.22, 0.18, 0.22] });

const Christmas = () => (
  <group>
    <Banner position={[0, facadeBand.y + 0.42, facadeBand.bannerZ]} text="MERRY CHRISTMAS" width={5.2} height={0.56} bg="#8f1020" fg="#f6e7c1" font="700 78px Georgia, serif" />
    <MergedDecor decor={decor} />
  </group>
);

export default Christmas;
