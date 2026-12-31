import { describe, expect, it } from "vitest";
import expected from "./expected-climbs.json";
import {
  CLIMB_TAPS, FALL_TICKS, JUMPS, LEFT, LIVES, MAX_TICKS, NOTHING, PLUCKS, RIGHT, STAGES, STRETCH, TAP_TICKS, UP, beatAt, createClimb, driftAt, envelopeTick, flightTicks, isBlocked, isPressList,
  packInput, paceOf, reachAt, replay, seedOfDay, sinkLeft, step, stageOf, targetOf, wouldHit,
} from "./engine";

// Climbs with a steady hand. `off(jump)` is how far from the middle each jump is aimed, `waits` whether it
// minds what crosses the way, `late` how many ticks after the beats at the top it taps.
const climb = (seed, { off = () => 0, bites = true, hard = true, waits = true, late = 0, until = () => false } = {}) => {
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
      const now = game.tick + 1;
      const at = reach + (wants ? STRETCH : 0) - game.course[game.jump].gap - driftAt(post, now + flightTicks(reach) + (wants ? 5 : 0));
      const isClear = !waits || !wouldHit(game, now);
      if ((isClear && Math.abs(at - off(game.jump)) <= paceOf(game) / 2 + 2) || (game.on?.sink && sinkLeft(game) < 3)) input = touch(UP);
    } else if (game.mode === "fly" && bites && targetOf(game).envelope && !game.flight.stretched && game.tick + 1 - game.since >= envelopeTick(game)) input = touch(LEFT);
    else if (game.mode === "hang" && game.tick - tapped > 7) {
      input = touch(LEFT);
      tapped = game.tick;
    } else if (game.mode === "pluck") {
      const { beat, off: by } = beatAt(game.tick + 1 - game.since);
      if (beat >= 0 && beat < PLUCKS && by === late) input = touch(LEFT);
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
    // Over several days: on a single one the party can fall on better posts for the weaker hand.
    const sum = (how, key = "score") => Array.from({ length: 12 }, (_, i) => climb(11 + i * 7919, how).game[key]).reduce((a, b) => a + b);
    [{ off: (i) => (i % 2 ? 260 : 0) }, { bites: false }, { hard: false }].forEach((how) => expect(sum()).toBeGreaterThan(sum(how)));
    expect(climb(11).game.perfects).toBeGreaterThan(40);
    expect(sum({}, "envelopes")).toBeGreaterThan(sum({ hard: false }, "envelopes"));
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
    game.guard = false;
    const events = Array.from({ length: game.on.sink }, () => step(game)).flat();
    expect(events).toEqual([{ type: "fall", lives: LIVES - 1 }]);
  });

  it("sends something across the way in every stage but the first, and always lets the lion wait for it", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const game = createClimb(seed * 7919);
      expect(game.course.map(({ hazard, stage }) => (hazard ? stage : 0)).filter(Boolean)).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3]);
      game.course.forEach(({ hazard, gap, posts }, jump) => {
        if (!hazard) return;
        expect(posts).toMatchObject([{ drift: 0, envelope: 0 }]);
        expect(game.course[jump - 1].posts.every(({ sink }) => sink === 0)).toBe(true);
        // However unlucky the start, the way is clear by the third time that the ring is on the post.
        game.jump = jump;
        for (let start = 0; start < hazard.period; start += 5) {
          game.since = start;
          let passes = 0, wasNear = false, isClear = false;
          for (let tick = start + TAP_TICKS; !isClear; tick += 1) {
            const isNear = Math.abs(reachAt(game, tick) - gap) < 250;
            if (isNear && !wasNear) passes += 1;
            wasNear = isNear;
            isClear = isNear && !wouldHit(game, tick);
          }
          expect(passes).toBeLessThanOrEqual(3);
        }
      });
    }
  });

  it("knocks a lion that does not wait onto the rim, which costs no life, and pays the one that does", () => {
    const calm = climb(40), rash = climb(40, { waits: false });
    expect(calm.game).toMatchObject({ dodged: 9, lives: LIVES });
    expect(count(calm.events, "hit")).toBe(0);
    const hits = count(rash.events, "hit");
    expect(hits).toBeGreaterThan(0);
    expect(rash.game).toMatchObject({ dodged: 9 - hits, lives: LIVES });
    expect(count(rash.events, "hang")).toBe(hits);
    expect(calm.game.score).toBeGreaterThan(rash.game.score);
    expect([isBlocked({ period: 100, phase: 10, busy: 30 }, 0), isBlocked({ period: 100, phase: 10, busy: 30 }, 20)]).toEqual([true, false]);
  });

  it("lets the earth god save the lion from one fall after a perfect landing beside him", () => {
    const { game, events } = climb(12, { until: ({ guard }) => guard });
    expect(game.course[game.jump - 1].posts[0].guest).toBe(true);
    expect(count(events, "guest")).toBe(1);
    const missed = climb(12, { off: () => 260, bites: false, until: ({ jump }) => jump === game.jump });
    expect(missed.game).toMatchObject({ jump: 9, guests: 0, guard: false });

    step(game, LEFT); // a jump that is far too short
    const next = game.jump;
    for (let i = 0; i < TAP_TICKS; i += 1) step(game);
    const after = [step(game, UP), ...Array.from({ length: 40 + FALL_TICKS }, () => step(game))].flat().map(({ type }) => type);
    expect(after.filter((type) => type !== "stage")).toEqual(["jump", "saved", "back"]);
    expect(game).toMatchObject({ lives: LIVES, guard: false, jump: next + 1, combo: 0 });
  });

  it("pays at the top for each tap on the beat, and more for all three", () => {
    const pays = [0, 9, 20].map((late) => {
      const { game, events } = climb(9, { late });
      expect(game.ending).toBe("top");
      expect(count(events, "bunch")).toBe(late < 20 ? 1 : 0);
      return [game.plucks, game.score];
    });
    expect(pays.map(([hits]) => hits)).toEqual([PLUCKS, PLUCKS, 0]);
    expect(pays[0][1]).toBeGreaterThan(pays[1][1]);
    expect(pays[1][1]).toBeGreaterThan(pays[2][1]);
  });

  it("counts one tap for each beat, so tapping all the time does not help", () => {
    const { game } = climb(9, { until: ({ mode }) => mode === "pluck" });
    const events = [];
    for (let i = 0; !game.over; i += 1) events.push(...step(game, i % 4 ? NOTHING : LEFT));
    expect(count(events, "pluck")).toBe(PLUCKS);
    expect(game).toMatchObject({ plucks: 0, ending: "top" });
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
