// Where the posts of a climb stand in the world, in metres. The rules only know distances.
import { JUMPS } from "./engine";

const APART = 1.2; // how far the posts of a fork stand from the middle of the way
const bend = (i) => 0.24 * Math.sin(i * 0.21);
const heightOf = (i) => 3 + i * 0.075 + 0.22 * Math.sin(i * 1.7) + (i === JUMPS - 1 ? 0.7 : 0);
const START_HEIGHT = 2.7;

// Going along `turn`, right is this way.
export const forward = (turn) => ({ x: Math.sin(turn), z: Math.cos(turn) });
export const rightOf = (turn) => ({ x: -Math.cos(turn), z: Math.sin(turn) });

export const layCourse = (course) => {
  const start = { x: 0, y: START_HEIGHT, z: 0, turn: bend(0), far: 0 };
  const steps = [];
  let middle = start, turn = bend(0), wasFork = false;
  course.forEach(({ gap, posts }, i) => {
    const long = gap / 1000, isFork = posts.length > 1;
    if (!wasFork) turn = bend(i); // both ways lead to the same post, so the way goes straight on
    const ahead = isFork || wasFork ? Math.sqrt(long * long - APART * APART) : long;
    const go = forward(turn), right = rightOf(turn);
    const next = { x: middle.x + go.x * ahead, y: heightOf(i), z: middle.z + go.z * ahead, turn, far: middle.far + ahead };
    steps.push({
      middle: next,
      posts: posts.map((post, k) => {
        const side = isFork ? (k ? 1 : -1) * APART : 0;
        return { ...post, x: next.x + right.x * side, y: next.y, z: next.z + right.z * side };
      }),
    });
    middle = next;
    wasFork = isFork;
  });
  return { start, steps };
};

// A place beside the way: `far` metres along it and `side` metres to the right.
export const besideWay = ({ start, steps }, far, side) => {
  const line = [start, ...steps.map((step) => step.middle)];
  let k = line.findIndex((at) => at.far > far);
  if (k === -1) k = line.length - 1;
  k = Math.max(1, k);
  const [a, b] = [line[k - 1], line[k]];
  const t = (far - a.far) / (b.far - a.far), go = { x: b.x - a.x, z: b.z - a.z };
  const turn = Math.atan2(go.x, go.z), right = rightOf(turn);
  return { x: a.x + go.x * t + right.x * side, z: a.z + go.z * t + right.z * side, turn };
};
