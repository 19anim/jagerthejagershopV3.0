import { describe, expect, it } from "vitest";
import expected from "./expected-shifts.json";
import { CLOSE_TICKS, MAX_TICKS, STRIKES, VISITORS, createShift, isPressList, replay, step } from "./engine";

// Shuts the door `before` ticks ahead of whoever must stay out, for the first `until` visitors.
const playWell = (seed, before = 10, until = VISITORS) => {
  const game = createShift(seed), presses = [], seen = [];
  while (!game.over) {
    const { visitor } = game;
    const due = visitor && (visitor.follow || (visitor.kind === "guest" ? 0 : visitor.arrive));
    const press = Boolean(due) && game.index <= until && !visitor.settledAt && game.tick + 1 === due - CLOSE_TICKS - before;
    if (press) presses.push(game.tick + 1);
    step(game, press).forEach((event) => event.type === "come" && seen.push(event.visitor));
  }
  return { game, presses, seen };
};
const run = (game, press, stop) => {
  for (let i = 0; i < 2000 && !game.over; i += 1) {
    const event = step(game, press(game)).find(({ type }) => type === stop);
    if (event) return event;
  }
  return null;
};

describe("night shift rules", () => {
  it("gives the same shifts as the backend copy", () => {
    expected.forEach(({ seed, presses, ...result }) => expect(replay(seed, presses)).toEqual(result));
  });

  it("can be won, and replays to the same score", () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const { game, presses } = playWell(seed);
      expect(game).toMatchObject({ ending: "won", strikes: 0, index: VISITORS });
      expect(game.served + game.blocked).toBeGreaterThanOrEqual(VISITORS);
      expect(replay(seed, presses)).toEqual({ score: game.score, ticks: game.tick });
      expect(game.tick).toBeLessThan(MAX_TICKS);
      expect(isPressList(presses)).toBe(true);
    }
  });

  it("sends more real customers than anything else, and shows every tell", () => {
    const all = Array.from({ length: 200 }, (_, i) => playWell(i + 1).seen).flat();
    const good = all.filter(({ kind }) => kind === "guest" || kind === "pair").length;
    expect(good / all.length).toBeGreaterThan(0.5);
    expect(new Set(all.map(({ tell }) => tell).filter(Boolean)).size).toBe(6);
  });

  it("ends when something gets in", () => {
    const { game } = playWell(4, 10, 2);
    expect(game).toMatchObject({ ending: "creature", index: 3, served: 2 });
    expect(game.met).toContain("eyes");
    expect(playWell(4, 10, 4).game).toMatchObject({ ending: "minor", index: 5 });
  });

  it("ends after three real customers were sent away, so shutting everybody out does not pay", () => {
    const game = createShift(9);
    run(game, ({ visitor }) => Boolean(visitor) && !visitor.settledAt, "over");
    expect(game).toMatchObject({ ending: "lost", strikes: STRIKES });
    expect(game.score).toBeLessThan(200);
  });

  it("lets a customer in who is quicker than the door, and pays more for a close call", () => {
    const game = createShift(3);
    expect(run(game, ({ visitor, tick }) => visitor?.arrive === tick + 5, "served")).toBeTruthy();
    expect(game.strikes).toBe(0);
    expect(playWell(3, 0).game.score).toBeGreaterThan(playWell(3, 40).game.score);
  });

  it("keeps the thing behind a customer out without losing the customer", () => {
    const { game } = playWell(12, 0, 8);
    expect(game.index).toBeGreaterThanOrEqual(8);
    expect(game.met).toContain("pair");
  });

  it("accepts only rising whole ticks", () => {
    expect(isPressList([])).toBe(true);
    expect(isPressList([1, 5, 9])).toBe(true);
    for (const bad of [null, [0], [3, 2], [2, 2], [1.5], [MAX_TICKS + 1], ["1"], Array.from({ length: 99 }, (_, i) => i + 1)]) {
      expect(isPressList(bad)).toBe(false);
    }
  });
});
