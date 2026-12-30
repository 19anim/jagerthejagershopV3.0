import { describe, expect, it } from "vitest";
import { HEARTS, MAX_TICKS, OBSTACLES, PARTY_FULL, PARTY_TICKS, RUNNER, SAFE_TICKS, createGame, isPressList, replay, step } from "./engine";
import longRun from "./expected-long-run.json";
import expectedRuns from "./expected-runs.json";

const every = (n) => Array.from({ length: 200 }, (_, i) => (i + 1) * n);

describe("the running game's rules", () => {
  it("gives the same runs as the backend copy", () => {
    // The same file is checked in src/services/game.service.test.js of the backend repository.
    expect([replay(1, []), replay(2027, every(47)), replay(99, every(61)), replay(5, every(33))]).toEqual(expectedRuns);
    // A good player: parties, the magnet, a new heart and every obstacle.
    const { seed, presses, ...result } = longRun;
    expect(replay(seed, presses)).toEqual(result);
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

  // A game with nothing in the way except what the test puts there.
  const empty = (change) => Object.assign(createGame(1), { nextObstacleAt: 1e9, tick: 1000 }, change);
  const until = (game, type, most = 200) => {
    for (let i = 0; i < most; i += 1) {
      const event = step(game, false).find((one) => one.type === type);
      if (event) return event;
    }
    return null;
  };
  const ahead = RUNNER.x + 150;

  it("starts the party when the bar is full: obstacles break and prizes count double", () => {
    const game = empty({ party: PARTY_FULL - 1 });
    game.prizes.push({ id: 1, kind: "small", x: ahead, y: 36 }, { id: 2, kind: "small", x: ahead + 300, y: 36 });
    game.obstacles.push({ id: 3, kind: "tall", x: ahead + 500 });
    expect(until(game, "party")).toBeTruthy();
    expect(until(game, "prize").points).toBe(20);
    expect(until(game, "smash")).toBeTruthy();
    expect(game.hearts).toBe(HEARTS);
    expect(until(game, "partyOver", PARTY_TICKS)).toBeTruthy();
    expect(game.stats).toMatchObject({ small: 2, party: 1, smash: 1 });
  });

  it("pulls prizes in with the magnet, and gives a lost heart back", () => {
    const game = empty({ hearts: 1 });
    game.prizes.push({ id: 1, kind: "magnet", x: ahead, y: 36 }, { id: 2, kind: "small", x: ahead + 200, y: 240 }, { id: 3, kind: "heart", x: ahead + 400, y: 36 });
    expect(until(game, "prize").prize.kind).toBe("magnet");
    expect(until(game, "prize").prize.kind).toBe("small"); // out of reach without the magnet
    expect(until(game, "prize").prize.kind).toBe("heart");
    expect(game.hearts).toBe(2);
  });

  it("lets the runner pass under a hanging thing but not jump into it", () => {
    const under = empty(), into = empty();
    [under, into].forEach((game) => game.obstacles.push({ id: 1, kind: "hang", x: ahead }));
    expect(until(under, "hit")).toBeNull();
    step(into, true);
    expect(until(into, "hit")).toBeTruthy();
  });

  it("pays a little for a jump that only just clears", () => {
    const game = empty();
    game.obstacles.push({ id: 1, kind: "low", x: ahead });
    let points = 0;
    for (let wait = 1; wait < 40 && !points; wait += 1) {
      const attempt = structuredClone(game);
      for (let i = 0; i < wait; i += 1) step(attempt, false);
      step(attempt, true);
      const close = until(attempt, "close", 80);
      if (close) {
        points = close.points;
        expect(attempt.hearts).toBe(HEARTS);
        expect(attempt.obstacles[0].room).toBeLessThan(OBSTACLES.low.h);
      }
    }
    expect(points).toBe(5);
  });

  it("accepts only rising whole ticks", () => {
    expect(isPressList([])).toBe(true);
    expect(isPressList([1, 5, 9])).toBe(true);
    for (const bad of [null, [0], [3, 2], [2, 2], [1.5], [MAX_TICKS + 1], ["1"]]) expect(isPressList(bad)).toBe(false);
  });
});
