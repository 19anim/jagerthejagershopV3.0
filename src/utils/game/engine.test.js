import { describe, expect, it } from "vitest";
import { HEARTS, MAX_TICKS, SAFE_TICKS, createGame, isPressList, replay, step } from "./engine";
import expectedRuns from "./expected-runs.json";

const every = (n) => Array.from({ length: 200 }, (_, i) => (i + 1) * n);

describe("the running game's rules", () => {
  it("gives the same runs as the backend copy", () => {
    // The same file is checked in src/services/game.service.test.js of the backend repository.
    expect([replay(1, []), replay(2027, every(47)), replay(99, every(61))]).toEqual(expectedRuns);
  });

  it("jumps, jumps once more in the air, and lands", () => {
    const game = createGame(1);
    step(game, true);
    expect(game.y).toBeGreaterThan(0);
    for (let i = 0; i < 10; i += 1) step(game, false);
    expect(step(game, true)).toEqual([{ type: "jump" }]);
    step(game, false);
    expect(step(game, true)).toEqual([]); // no third jump
    while (game.y > 0) step(game, false);
    expect(game.vy).toBe(0);
  });

  it("counts a press just before landing", () => {
    const game = createGame(1);
    step(game, true);
    step(game, true);
    while (game.y + 4 * game.vy > 0 || game.vy > 0) step(game, false);
    step(game, true);
    expect(game.vy).toBeLessThan(0);
    for (let i = 0; i < 7 && game.vy <= 0; i += 1) step(game, false);
    expect(game.vy).toBeGreaterThan(0);
  });

  it("ends after three hits, with a safe moment after each", () => {
    const game = createGame(5);
    const hits = [];
    while (!game.over) if (step(game, false).some((event) => event.type === "hit")) hits.push(game.tick);
    expect(hits).toHaveLength(HEARTS);
    expect(hits[1] - hits[0]).toBeGreaterThanOrEqual(SAFE_TICKS);
    expect(step(game, true)).toEqual([]);
  });

  it("accepts only rising whole ticks", () => {
    expect(isPressList([])).toBe(true);
    expect(isPressList([1, 5, 9])).toBe(true);
    for (const bad of [null, [0], [3, 2], [2, 2], [1.5], [MAX_TICKS + 1], ["1"]]) expect(isPressList(bad)).toBe(false);
  });
});
