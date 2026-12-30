// Three small goals a day, each to be reached within one run. Every goal gives a star, and enough
// stars open the golden deer. Kept in the browser: nothing here is worth money.
import { TICKS_PER_SECOND } from "./engine";

const KEY = "game_missions";
export const STARS_FOR_GOLD = 6;

// One is taken from each row every day.
const POOL = [
  [["small", 25], ["big", 3], ["small", 40], ["big", 5]],
  [["party", 1], ["close", 3], ["smash", 4], ["party", 2], ["close", 5]],
  [["score", 400], ["clean", 25], ["score", 700], ["clean", 40], ["score", 1000]],
];

const today = (now) => Math.floor((now.getTime() + 7 * 3600 * 1000) / 86400000); // days, Vietnam time

const read = () => {
  try {
    const { day = 0, done = [], stars = 0 } = JSON.parse(localStorage.getItem(KEY)) || {};
    return { day, done: Array.isArray(done) ? done : [], stars: Number(stars) || 0 };
  } catch (_error) {
    return { day: 0, done: [], stars: 0 };
  }
};

export const readMissions = (now = new Date()) => {
  const day = today(now), saved = read();
  const done = saved.day === day ? saved.done : [];
  return {
    stars: saved.stars,
    missions: POOL.map((row, i) => {
      const [goal, target] = row[day % row.length];
      return { goal, target, isDone: done.includes(i) };
    }),
  };
};

export const hasGold = () => read().stars >= STARS_FOR_GOLD;

// After a run: marks what it reached. `isNew` is true for goals reached just now.
export const finishMissions = ({ score, stats }, now = new Date()) => {
  const { stars, missions } = readMissions(now);
  const reached = { ...stats, score, clean: Math.floor(stats.clean / TICKS_PER_SECOND) };
  const after = missions.map((mission) => {
    const isNew = !mission.isDone && reached[mission.goal] >= mission.target;
    return { ...mission, isNew, isDone: mission.isDone || isNew };
  });
  const total = stars + after.filter(({ isNew }) => isNew).length;
  localStorage.setItem(KEY, JSON.stringify({ day: today(now), done: after.flatMap(({ isDone }, i) => (isDone ? [i] : [])), stars: total }));
  return { missions: after, stars: total, openedGold: stars < STARS_FOR_GOLD && total >= STARS_FOR_GOLD };
};
