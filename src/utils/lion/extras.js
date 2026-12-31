// What crosses the way (a big lantern, a snakehead fish, rockets), the earth god on his cloud, and the
// bunch of luck that hangs over the last post. Where a thing is follows from the clock of the rules, so
// it is in the way in the picture exactly when it is in the rules.
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { forward, rightOf } from "./course";
import { STAGES } from "./engine";

const { clamp, damp, lerp, smoothstep } = MathUtils;
const WATER = -0.42;
const DIA_SIZE = 0.8, HEAD_AT = 1.13, HEAD_SIZE = 1.62, SHOULDER = new Vector3(-0.19, 1.065, 0.004), CLOUD_AT = 0.17;
const CORD = 3.1; // the big lantern swings on this
const SWING = 0.6; // radians to each side: out of the way when the rules say so
const LEAP = 44; // ticks from the water to the top of a leap
const HUNG = 0.8; // from the cane down to the middle of the bunch
const ROCKETS = 4, FAR = 0.34; // rockets in one go, and metres a tick

const meshOf = (part) => {
  let found;
  part.updateMatrixWorld(true);
  part.traverse((one) => { if (one.isMesh) found = one; });
  return found;
};

export const createExtras = ({ parts, kind }, effects, { low, play }) => {
  const root = new Group(), own = [];
  const mine = (one) => { own.push(one); return one; };
  const piece = (name) => {
    const { geometry, material, matrixWorld } = meshOf(parts(`extras/${name}`));
    const one = new Mesh(geometry, kind(material));
    one.applyMatrix4(matrixWorld);
    one.castShadow = one.receiveShadow = !low;
    return one;
  };
  const cloth = mine(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.8 }));
  const cordKind = mine(new MeshStandardMaterial({ color: "#8d1b16", roughness: 0.8 })), bamboo = mine(new MeshStandardMaterial({ color: "#b99b4e", roughness: 0.55 }));
  const cordShape = mine(new CylinderGeometry(0.016, 0.016, 1, 6).translate(0, -0.5, 0));

  // ---- a rope across the street with little flags on it
  const bunting = (() => {
    const at = [], colours = [], WIDE = 8.5, FLAGS = low ? 26 : 38, dyes = ["#d3161c", "#ffc531", "#f2efe6", "#1f8a55", "#e8641b"].map((one) => new Color(one));
    const sag = (x) => 0.75 * (x / WIDE) ** 2;
    const corner = (x, y, z, { r, g, b }) => { at.push(x, y, z); colours.push(r, g, b); };
    const rope = new Color("#6d2a1c");
    for (let i = 0; i < 24; i += 1) {
      const a = lerp(-WIDE, WIDE, i / 24), b = lerp(-WIDE, WIDE, (i + 1) / 24);
      [[a, 0], [b, 0], [b, 0.035], [a, 0], [b, 0.035], [a, 0.035]].forEach(([x, up]) => corner(x, sag(x) + up, 0, rope));
    }
    for (let i = 0; i < FLAGS; i += 1) {
      const x = lerp(-WIDE, WIDE, (i + 0.5) / FLAGS), dye = dyes[i % dyes.length], turn = 0.05 * Math.sin(i * 2.3);
      if (Math.abs(x) > 0.12) [[-0.15, 0], [0.15, 0], [0, -0.36]].forEach(([by, down]) => corner(x + by, sag(x) + down, down ? turn * 3 : 0, dye));
    }
    const geometry = mine(new BufferGeometry());
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(colours), 3));
    geometry.computeVertexNormals();
    return geometry;
  })();

  // ---- the fish bends as it flies: its points are worked out again for every picture
  const fishShape = meshOf(parts("extras/ca_loc"));
  const still = (() => {
    const { position } = fishShape.geometry.attributes, at = new Float32Array(position.count * 3), one = new Vector3();
    for (let i = 0; i < position.count; i += 1) one.fromBufferAttribute(position, i).applyMatrix4(fishShape.matrixWorld).toArray(at, i * 3);
    return at;
  })();
  const createFish = () => {
    const geometry = new BufferGeometry(), now = new BufferAttribute(new Float32Array(still), 3);
    geometry.setAttribute("position", now);
    ["normal", "uv", "_sway"].forEach((key) => fishShape.geometry.attributes[key] && geometry.setAttribute(key, fishShape.geometry.attributes[key]));
    geometry.setIndex(fishShape.geometry.index);
    const fish = new Mesh(geometry, kind(fishShape.material));
    fish.frustumCulled = false;
    fish.castShadow = !low;
    return { root: fish, bend: (beat, arch) => {
      for (let i = 0; i < now.count; i += 1) {
        const z = still[i * 3 + 2], back = Math.max(0, 0.35 - z), wave = 0.16 * back * back * Math.sin(beat - z * 3.2);
        now.array[i * 3] = still[i * 3] + wave;
        now.array[i * 3 + 1] = still[i * 3 + 1] - arch * z * z;
      }
      now.needsUpdate = true;
    } };
  };

  // ---- one thing for every jump that is crossed
  let crossings = [];
  const build = ({ hazard, stage, gap }, jump, plan) => {
    const a = plan.steps[jump - 1].middle, b = plan.steps[jump].middle, turn = Math.atan2(b.x - a.x, b.z - a.z);
    // The middle of the lion as it goes by, half way.
    const middle = new Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.75 + gap * 0.00017 + 0.62, (a.z + b.z) / 2), right = rightOf(turn);
    const one = { hazard, jump, stage, middle, turn, right: new Vector3(right.x, 0, right.z), root: new Group(), before: 0, gone: 0, knock: 0 };
    one.root.position.copy(middle);
    one.root.rotation.y = turn;
    if (stage === 1) {
      const arm = new Group(), lantern = piece("den_lon"), cord = new Mesh(cordShape, cordKind);
      cord.scale.y = CORD - 0.66;
      lantern.position.y = -CORD;
      arm.add(cord, lantern);
      arm.position.y = CORD;
      const line = new Mesh(bunting, cloth);
      line.position.y = CORD;
      one.root.add(arm, line);
      one.arm = arm;
    } else if (stage === 2) {
      one.fish = createFish();
      root.add(one.fish.root);
    } else {
      const raft = piece("be_phao");
      raft.scale.multiplyScalar(1.15);
      raft.position.set(-3.3, WATER + 0.06 - middle.y, 0.2);
      raft.rotation.y = 0.5;
      one.root.add(raft);
      one.raft = new Vector3(-3.3, WATER + 0.5 - middle.y, 0.2).applyAxisAngle(new Vector3(0, 1, 0), turn).add(middle);
      one.rockets = Array.from({ length: ROCKETS }, () => {
        const rocket = piece("phao_tien");
        root.add(rocket);
        return { rocket, isOut: false, burst: true };
      });
    }
    root.add(one.root);
    return one;
  };

  const spot = new Vector3(), other = new Vector3(), up = new Vector3(0, 1, 0), way = new Vector3();
  // Ticks from the middle of the time it is in the way: 0 when it is right in front of the lion.
  const beside = ({ period, phase, busy }, tick) => ((((tick + phase - busy / 2 + period / 2) % period) + period) % period) - period / 2;

  const swing = (one, tick, dt) => {
    const { hazard: { period, phase, busy }, arm, knock } = one;
    // It is in the middle once in every period, going the other way each time.
    arm.rotation.z = SWING * Math.sin((Math.PI * (tick + phase - busy / 2)) / period) + knock * 0.35 * Math.sin(tick * 0.5);
    arm.rotation.x = knock * -0.5;
    arm.children[1].rotation.y = tick * 0.012;
    one.knock = damp(knock, 0, 2.5, dt);
    // Pulled up out of the way once the lion is past.
    one.root.position.y = one.middle.y + 9 * one.gone ** 2;
  };
  const leap = (one, now, isNext) => {
    const { fish, middle, right } = one, side = Math.floor(one.turns) % 2 ? 1 : -1, deep = WATER - 0.5 - middle.y, t = now / LEAP;
    const isOut = Math.abs(t) < 1.06 && !(one.gone > 0 && t < -0.6);
    fish.root.visible = isOut;
    if (isOut) {
      fish.root.position.copy(middle).addScaledVector(right, side * 2.3 * t);
      fish.root.position.y += deep * t * t;
      way.copy(right).multiplyScalar((side * 2.3) / LEAP).setY((2 * deep * t) / LEAP);
      fish.root.up.copy(up);
      fish.root.lookAt(other.copy(fish.root.position).add(way));
      fish.root.scale.setScalar(1.6);
      fish.bend(now * 0.42, 0.16 * (1 - Math.min(1, Math.abs(t))));
    }
    const surface = LEAP * Math.sqrt(clamp((WATER - middle.y) / deep, 0, 1));
    const splashAt = (when, n) => {
      if (one.before < when && now >= when && one.gone === 0) {
        effects.splash(spot.copy(middle).addScaledVector(right, side * 2.3 * (when / LEAP)).setY(WATER), n);
        if (isNext) play("splash", n > 20 ? 1 : 0.5);
      }
    };
    splashAt(-surface, 34);
    splashAt(surface, 26);
    // the water stirs a moment before
    if (now < -surface && now > -surface - 22 && Math.random() < 0.3) effects.splash(spot.copy(middle).addScaledVector(right, (-side * 2.3 * surface) / LEAP).setY(WATER), 3);
  };
  const shoot = (one, now, isNext) => {
    const { rockets, raft, middle, hazard: { busy }, gone } = one;
    way.subVectors(middle, raft).normalize();
    const before = middle.distanceTo(raft) / FAR;
    const isLit = now > -busy / 2 - before - 16 && now < -busy / 2;
    if (isLit && gone === 0 && Math.random() < 0.6) effects.sparkle(spot.copy(raft).setY(raft.y + 0.1), 3, 1.6);
    rockets.forEach((shot, i) => {
      const passed = now - (((i + 0.5) / ROCKETS) * busy - busy / 2), { rocket } = shot; // ticks since it crossed the way
      const isOut = passed > -before && passed < 24 && !(gone > 0 && passed < -4);
      rocket.visible = isOut;
      if (isOut && !shot.isOut && isNext) play("rocket", i);
      shot.isOut = isOut;
      if (isOut) {
        shot.burst = false;
        rocket.position.copy(middle).addScaledVector(way, passed * FAR);
        rocket.position.x += 0.1 * Math.sin(i * 5);
        rocket.position.z += 0.16 * Math.cos(i * 3);
        rocket.quaternion.setFromUnitVectors(up, way);
        effects.tail(spot.copy(rocket.position).addScaledVector(way, -0.35), way);
      } else if (passed >= 24 && passed < 40 && !shot.burst) {
        shot.burst = true;
        if (gone === 0) {
          effects.sparkle(spot.copy(middle).addScaledVector(way, 25 * FAR), low ? 16 : 34, 4.6);
          if (isNext) play("cracker");
        }
      }
    });
  };
  const drawCrossings = (jump, tick, dt) => crossings.forEach((one) => {
    const isNear = one.jump >= jump - 1 && one.jump < jump + 4, isPast = one.jump < jump;
    one.gone = isPast ? Math.min(1, one.gone + dt * 1.2) : 0;
    one.root.visible = isNear && one.gone < 1;
    const now = beside(one.hazard, tick);
    one.turns = (tick + one.hazard.phase - one.hazard.busy / 2 + one.hazard.period / 2) / one.hazard.period;
    if (one.root.visible) {
      if (one.arm) swing(one, tick, dt);
      else if (one.fish) leap(one, now, one.jump === jump);
      else shoot(one, now, one.jump === jump);
    } else [one.fish?.root, ...(one.rockets || []).map(({ rocket }) => rocket)].forEach((part) => { if (part) part.visible = false; });
    one.before = now;
  });

  // ---- the earth god
  const dia = new Group(), body = new Group(), head = piece("dia_head"), arm = new Group(), fan = piece("dia_fan"), cloud = piece("dia_cloud");
  const headSize = head.scale.x * HEAD_SIZE;
  head.scale.setScalar(headSize);
  head.position.y = HEAD_AT;
  fan.position.sub(SHOULDER);
  arm.position.copy(SHOULDER);
  arm.add(fan);
  body.add(piece("dia_body"), head, arm);
  cloud.position.y = CLOUD_AT;
  dia.add(body, cloud);
  dia.visible = false;
  root.add(dia);
  let guests = [];
  const his = { mode: "away", at: new Vector3(), goal: new Vector3(), beat: 0, turn: 0, size: 0, fanning: 1, left: 0 };

  // `lion` is where the lion is, `turn` which way it goes, `eye` the camera, `narrow` a phone held upright.
  const drawGuest = (game, lion, turn, eye, narrow, dt, time) => {
    const jump = game?.jump ?? 0;
    const waiting = guests.find((one) => one.jump >= jump && one.jump < jump + 5);
    let isHere = false, quick = 5, fast = 4.5;
    if (game?.mode === "lift") {
      // at the side of the lion, fanning it up
      his.mode = "saving";
      isHere = true;
      quick = 12;
      fast = 17;
      const go = forward(turn), right = rightOf(turn);
      his.goal.set(lion.x + right.x * 1.35 + go.x * 0.5, lion.y - 0.15, lion.z + right.z * 1.35 + go.z * 0.5);
    } else if (his.mode === "saving") {
      his.mode = "leaving";
      his.left = 1.5;
    }
    if (his.mode === "leaving") {
      his.left -= dt;
      const go = rightOf(turn);
      his.goal.set(his.goal.x + go.x * dt * 2.2, his.goal.y + dt * 3.4, his.goal.z + go.z * dt * 2.2);
      isHere = his.left > 0.3;
      quick = 3;
      if (his.left <= 0) his.mode = "away";
    } else if (game?.guard && !game.over) {
      his.mode = "along";
      isHere = true;
      const go = forward(turn), right = rightOf(turn);
      const [aside, on, above] = narrow ? [1.1, 0.7, 1.05] : [1.95, -0.1, 0.45];
      his.goal.set(lion.x + right.x * aside + go.x * on, lion.y + above + 0.1 * Math.sin(time * 2.1), lion.z + right.z * aside + go.z * on);
    } else if (his.mode === "along") his.mode = "away";
    else if (his.mode === "away" && waiting) {
      isHere = true;
      his.goal.copy(waiting.at);
      his.goal.y += 0.07 * Math.sin(time * 1.9);
      if (his.size < 0.02) his.at.copy(his.goal);
    }
    his.size = damp(his.size, isHere ? 1 : 0, 7, dt);
    dia.visible = his.size > 0.02;
    if (!dia.visible) return;
    if (his.mode === "away" && !isHere) his.goal.y += dt * 2;
    his.at.x = damp(his.at.x, his.goal.x, quick, dt);
    his.at.y = damp(his.at.y, his.goal.y, quick, dt);
    his.at.z = damp(his.at.z, his.goal.z, quick, dt);
    dia.position.copy(his.at);
    dia.scale.setScalar(DIA_SIZE * his.size * (narrow && his.mode === "along" ? 0.8 : 1));
    // he looks between the lion and whoever plays
    const toEye = Math.atan2(eye.x - his.at.x, eye.z - his.at.z), toLion = Math.atan2(lion.x - his.at.x, lion.z - his.at.z);
    const aim = toEye + 0.45 * Math.atan2(Math.sin(toLion - toEye), Math.cos(toLion - toEye));
    his.turn += Math.atan2(Math.sin(aim - his.turn), Math.cos(aim - his.turn)) * (1 - Math.exp(-dt * 7));
    dia.rotation.y = his.turn;
    his.fanning = damp(his.fanning, fast, 6, dt);
    his.beat += dt * his.fanning;
    arm.rotation.set(0.2 * Math.sin(his.beat), 0.34 * Math.sin(his.beat), 0.1 * Math.sin(his.beat));
    head.rotation.set(0.05 * Math.sin(time * 2.3), 0.1 * Math.sin(time * 1.1), 0.07 * Math.sin(time * 1.7));
    body.position.y = 0.02 * Math.sin(time * 3.1);
    body.rotation.z = 0.035 * Math.sin(time * 1.7);
    cloud.rotation.z = 0.03 * Math.sin(time * 1.3);
    if (his.mode === "saving" && Math.random() < 0.7) effects.gust(spot.copy(lion).lerp(his.at, 0.35).setY(lion.y - 0.6));
  };

  // ---- the bunch of luck
  const luck = new Group(), bunch = piece("chum_loc");
  bunch.position.y = -HUNG;
  luck.add(bunch);
  luck.visible = false;
  root.add(luck);
  const its = { shake: 0, taken: 0, bitten: false, base: new Vector3() };
  const drawLuck = (game, mouth, dt, time) => {
    luck.visible = Boolean(game) && game.jump >= STAGES[3] + 6 && its.taken < 1;
    if (!luck.visible) return;
    its.shake = damp(its.shake, 0, 3.2, dt);
    if (its.bitten) its.taken = Math.min(1, its.taken + dt * 2.2);
    luck.position.copy(its.base);
    luck.rotation.set(0.05 * Math.sin(time * 1.4) + its.shake * 0.42 * Math.sin(time * 17), 0, 0.06 * Math.sin(time * 1.1) + its.shake * 0.3 * Math.sin(time * 13 + 1));
    bunch.rotation.y = time * 0.25;
    if (its.bitten) {
      luck.position.lerp(spot.copy(mouth).setY(mouth.y + HUNG), smoothstep(its.taken, 0, 0.7));
      luck.scale.setScalar(1.15 * (1 - smoothstep(its.taken, 0.35, 1)));
    } else luck.scale.setScalar(1.15);
  };

  const clear = () => {
    crossings.forEach((one) => [one.root, one.fish?.root, ...(one.rockets || []).map(({ rocket }) => rocket)].forEach((part) => part?.removeFromParent()));
    crossings.forEach(({ fish }) => fish?.root.geometry.dispose());
    crossings = [];
    guests = [];
  };

  return {
    root,
    lay: (plan, course) => {
      clear();
      course.forEach((one, jump) => {
        if (one.hazard) crossings.push(build(one, jump, plan));
        const { posts, middle } = plan.steps[jump];
        if (!posts[0].guest) return;
        const right = rightOf(middle.turn), go = forward(middle.turn);
        guests.push({ jump, at: new Vector3(middle.x + right.x * 1.75 + go.x * 0.35, middle.y + 0.1, middle.z + right.z * 1.75 + go.z * 0.35) });
      });
    },
    // The bunch hangs from a cane that reaches over the last post.
    hang: ({ x, y, z }) => { its.base.set(x, y, z); },
    luckAt: (to) => to.copy(luck.position).setY(luck.position.y - HUNG * 1.15),
    guestAt: (to) => to.copy(his.at).setY(his.at.y + 0.7),
    restart: () => {
      Object.assign(its, { shake: 0, taken: 0, bitten: false });
      Object.assign(his, { mode: "away", size: 0, left: 0 });
      crossings.forEach((one) => { Object.assign(one, { gone: 0, knock: 0, before: 0 }); });
    },
    hear: ({ type, isHit }, game) => {
      if (type === "hit") {
        const one = crossings.find(({ jump }) => jump === game.jump);
        if (one) one.knock = 1;
      } else if (type === "pluck") its.shake = isHit ? 1 : 0.25;
      else if (type === "bunch") its.bitten = true;
    },
    draw: (game, tick, dt, time, { lion, turn, eye, mouth, narrow }) => {
      drawCrossings(game ? game.jump : 0, tick, dt);
      drawGuest(game, lion, turn, eye, narrow, dt, time);
      drawLuck(game, mouth, dt, time);
    },
    bamboo,
    dispose: () => {
      clear();
      own.forEach((one) => one.dispose());
    },
  };
};
