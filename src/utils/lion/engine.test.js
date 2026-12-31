import { describe, expect, it } from "vitest";
import expected from "./expected-climbs.json";
import {
  CLIMB_TAPS, JUMPS, LEFT, LIVES, MAX_TICKS, NOTHING, RIGHT, STAGES, STRETCH, TAP_TICKS, UP, createClimb, driftAt, envelopeTick, flightTicks, isPressList, packInput, paceOf, reachAt,
  replay, seedOfDay, sinkLeft, step, stageOf, targetOf,
} from "./engine";

// Climbs with a steady hand. `off(jump)` is how far from the middle each jump is aimed.
const climb = (seed, { off = () => 0, bites = true, hard = true, until = () => false } = {}) => {
  const game = createClimb(seed), presses = [], events = [];
  let tapped = 0;
  const touch = (input) => {
    presses.push(packInput(game.tick + 1, input));
    return input;
  };
  while (!game.over && !until(game)) {
    let input = NOTHING;
    if (game.mode === "stand" && game.tick - game.since > 8) {
      const gold = game.course[game.jump].posts.findIndex(({ envelope }) => envelope === 2);
      input = touch(gold < 0 || (gold === 1) !== hard ? LEFT : RIGHT);
    } else if (game.mode === "charge" && game.tick + 1 - game.since >= TAP_TICKS) {
      const post = targetOf(game), reach = reachAt(game, game.tick + 1), wants = bites && post.envelope;
      const at = reach + (wants ? STRETCH : 0) - game.course[game.jump].gap - driftAt(post, game.tick + 1 + flightTicks(reach) + (wants ? 5 : 0));
      if (Math.abs(at - off(game.jump)) <= paceOf(game) / 2 + 2 || (game.on?.sink && sinkLeft(game) < 3)) input = touch(UP);
    } else if (game.mode === "fly" && bites && targetOf(game).envelope && !game.flight.stretched && game.tick + 1 - game.since >= envelopeTick(game)) input = touch(LEFT);
    else if (game.mode === "hang" && game.tick - tapped > 7) {
      input = touch(LEFT);
      tapped = game.tick;
    }
    events.push(...step(game, input));
  }
  return { game, presses, events };
};
const count = (events, type) => events.filter((event) => event.type === type).length;

describe("lion dance rules", () => {
  it("gives the same climbs as the backend copy", () => {
    expected.forEach(({ seed, presses, ...result }) => expect(replay(seed, presses)).toEqual(result));
  });

  it("can be climbed to the top on any day, and replays to the same score", () => {
    for (let i = 1; i <= 200; i += 1) {
      const { game, presses } = climb(i * 7919);
      expect(game).toMatchObject({ ending: "top", jump: JUMPS, lives: LIVES });
      expect(replay(i * 7919, presses)).toEqual({ score: game.score, ticks: game.tick });
      expect(isPressList(presses)).toBe(true);
    }
  });

  it("goes through all four places in about a minute", () => {
    const { game, events } = climb(2027);
    expect(events.filter(({ type }) => type === "stage").map(({ stage }) => stage)).toEqual([1, 2, 3]);
    expect(STAGES.map(stageOf)).toEqual([0, 1, 2, 3]);
    expect(game.tick / 60).toBeGreaterThan(45);
    expect(game.tick / 60).toBeLessThan(90);
  });

  it("pays more for a steady hand, for envelopes and for the hard way", () => {
    const best = climb(11).game;
    const others = [{ off: (i) => (i % 2 ? 260 : 0) }, { bites: false }, { hard: false }].map((how) => climb(11, how).game);
    others.forEach((game) => expect(best.score).toBeGreaterThan(game.score));
    expect(best.perfects).toBeGreaterThan(40);
    expect(best.envelopes).toBeGreaterThan(others[2].envelopes);
  });

  it("starts the party when the drum is full, and every landing in it is perfect", () => {
    const { events } = climb(5);
    const from = events.findIndex(({ type }) => type === "party");
    const landings = events.slice(from, events.findIndex(({ type }) => type === "partyOver")).filter(({ type }) => type === "land");
    expect(landings.length).toBeGreaterThan(4);
    expect(landings.every(({ isPerfect }) => isPerfect)).toBe(true);
  });

  it("lets the lion hang on the rim and climb up, which costs the perfect landings in a row but no life", () => {
    const rim = createClimb(3).course[0].posts[0].radius + 100;
    const { game, events } = climb(3, { off: () => rim, until: ({ jump }) => jump === 1 });
    expect([count(events, "hang"), count(events, "grab")]).toEqual([1, CLIMB_TAPS]);
    expect(game).toMatchObject({ jump: 1, lives: LIVES, combo: 0 });
  });

  it("goes on from the next post after a fall, and ends after the last life", () => {
    const { game, events } = climb(8, { off: () => 1400, bites: false });
    expect([count(events, "fall"), count(events, "back")]).toEqual([LIVES, LIVES - 1]);
    expect(game).toMatchObject({ ending: "fell", lives: 0, jump: LIVES - 1 });
  });

  it("takes a short touch back instead of jumping", () => {
    const game = createClimb(1);
    step(game, LEFT);
    for (let i = 1; i < TAP_TICKS - 1; i += 1) step(game);
    expect(step(game, UP)).toEqual([{ type: "tap" }]);
    expect(game).toMatchObject({ mode: "stand", jump: 0 });
  });

  it("drops the lion from a post that has gone under", () => {
    const { game } = climb(21, { until: ({ on, mode }) => mode === "stand" && on?.sink > 0 });
    const events = Array.from({ length: game.on.sink }, () => step(game)).flat();
    expect(events).toEqual([{ type: "fall", lives: LIVES - 1 }]);
  });

  it("ends by itself when nobody plays", () => {
    expect(replay(31, [])).toEqual({ score: 0, ticks: MAX_TICKS });
  });

  it("gives everybody the same course on one day in Vietnam", () => {
    const morning = Date.parse("2027-02-06T01:00:00Z"); // 08:00
    expect(seedOfDay(morning + 15 * 3600000)).toBe(seedOfDay(morning));
    expect(seedOfDay(morning + 16 * 3600000)).not.toBe(seedOfDay(morning));
    expect(createClimb(seedOfDay(morning)).course).toEqual(createClimb(seedOfDay(morning)).course);
  });

  it("accepts only one real touch in a tick, in order", () => {
    expect(isPressList([])).toBe(true);
    expect(isPressList([packInput(1, LEFT), packInput(9, UP)])).toBe(true);
    const tooMany = Array.from({ length: 2001 }, (_, i) => packInput(i + 1, LEFT));
    for (const bad of [null, [0], [packInput(5, NOTHING)], [packInput(5, LEFT), packInput(5, UP)], [packInput(9, LEFT), packInput(3, UP)], [5.5], ["5"], [packInput(MAX_TICKS + 1, LEFT)], tooMany]) {
      expect(isPressList(bad)).toBe(false);
    }
  });
});
