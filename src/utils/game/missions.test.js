import { beforeEach, describe, expect, it } from "vitest";
import { finishMissions, hasGold, readMissions } from "./missions";

const NONE = { small: 0, big: 0, party: 0, smash: 0, close: 0, clean: 0 };
const ALL = { small: 99, big: 99, party: 99, smash: 99, close: 99, clean: 99999 };
const day = (n) => new Date(Date.UTC(2027, 0, n, 5));

describe("missions", () => {
  beforeEach(() => localStorage.clear());

  it("gives a star for every goal once a day", () => {
    expect(finishMissions({ score: 0, stats: NONE }, day(5)).stars).toBe(0);
    const first = finishMissions({ score: 5000, stats: ALL }, day(5));
    expect(first).toMatchObject({ stars: 3, openedGold: false });
    expect(first.missions.every(({ isNew, isDone }) => isNew && isDone)).toBe(true);
    expect(finishMissions({ score: 5000, stats: ALL }, day(5)).stars).toBe(3);
  });

  it("has new goals after midnight in Vietnam and keeps the stars", () => {
    finishMissions({ score: 5000, stats: ALL }, day(5));
    expect(readMissions(new Date(Date.UTC(2027, 0, 5, 16, 59))).missions[0].isDone).toBe(true);
    expect(readMissions(new Date(Date.UTC(2027, 0, 5, 17))).missions[0].isDone).toBe(false);
    expect(hasGold()).toBe(false);
    expect(finishMissions({ score: 5000, stats: ALL }, day(6))).toMatchObject({ stars: 6, openedGold: true });
    expect(hasGold()).toBe(true);
    expect(finishMissions({ score: 5000, stats: ALL }, day(7)).openedGold).toBe(false);
  });

  it("starts again from damaged data", () => {
    localStorage.setItem("game_missions", "{oops");
    expect(readMissions().stars).toBe(0);
  });
});
