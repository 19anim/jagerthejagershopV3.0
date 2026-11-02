// Walkers follow a polyline back and forth. Plain functions so the routine logic
// is testable; the people component calls stepWalker once per frame, so the hot
// path writes into reused objects instead of allocating.

const seg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const pathLength = (points) => {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += seg(points[i - 1], points[i]);
  return total;
};

// Writes into `out` when given one, so per-frame callers can reuse it.
export const pointAt = (points, s, out = { position: [0, 0], heading: 0 }) => {
  let left = Math.max(0, s);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = seg(a, b);
    if (left <= len || i === points.length - 1) {
      const t = len ? Math.min(1, left / len) : 0;
      out.position[0] = a[0] + (b[0] - a[0]) * t;
      out.position[1] = a[1] + (b[1] - a[1]) * t;
      out.heading = Math.atan2(b[0] - a[0], b[1] - a[1]);
      return out;
    }
    left -= len;
  }
  out.position[0] = points[0][0];
  out.position[1] = points[0][1];
  out.heading = 0;
  return out;
};

export const createWalker = ({ points, speed, endPause = 0 }) => ({
  points, speed, endPause, length: pathLength(points), s: 0, dir: 1, wait: 0,
});

const HERE = { position: [0, 0], heading: 0 };
const AHEAD = { position: [0, 0], heading: 0 };
const PROBE = { position: [0, 0], heading: 0 };

const distToSegment = (p, a, b) => {
  const abx = b[0] - a[0];
  const abz = b[1] - a[1];
  const len2 = abx * abx + abz * abz;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / len2)) : 0;
  return Math.hypot(p[0] - (a[0] + abx * t), p[1] - (a[1] + abz * t));
};

export const shouldYield = (walker, player, { lookAhead = 1.2, radius = 0.7 } = {}) => {
  if (!player) return false;
  const here = pointAt(walker.points, walker.s, HERE).position;
  const ahead = pointAt(walker.points, Math.max(0, Math.min(walker.length, walker.s + walker.dir * lookAhead)), AHEAD).position;
  // Only what is ahead counts: ignore a player behind the walker's current spot.
  const along = (player[0] - here[0]) * (ahead[0] - here[0]) + (player[1] - here[1]) * (ahead[1] - here[1]);
  if (along <= 0) return false;
  return distToSegment(player, here, ahead) < radius;
};

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const headingFor = (walker) => {
  const probe = walker.dir > 0 ? Math.min(walker.s, walker.length - 0.001) : Math.max(walker.s - 0.001, 0);
  const { heading } = pointAt(walker.points, probe, PROBE);
  return wrap(walker.dir > 0 ? heading : heading + Math.PI);
};

const report = (walker, moving, arrived) => {
  // A spread copy of a walker must not share its parent's result.
  if (walker.result?.walker !== walker) walker.result = { walker, moving: false, arrived: false, position: [0, 0], heading: 0 };
  const r = walker.result;
  r.moving = moving;
  r.arrived = arrived;
  pointAt(walker.points, walker.s, r);
  r.heading = headingFor(walker);
  return r;
};

// Advances the walker in place; the returned result object is reused every call.
export const stepWalker = (walker, dt, player) => {
  if (walker.wait > 0) {
    walker.wait = Math.max(0, walker.wait - dt);
    return report(walker, false, false);
  }
  if (shouldYield(walker, player)) return report(walker, false, false);
  const s = walker.s + walker.dir * walker.speed * dt;
  if (s >= walker.length || s <= 0) {
    walker.s = s > 0 ? walker.length : 0;
    walker.dir = s > 0 ? -1 : 1;
    walker.wait = walker.endPause;
    return report(walker, true, true);
  }
  walker.s = s;
  return report(walker, true, false);
};
