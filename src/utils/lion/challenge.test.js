import { describe, expect, it } from "vitest";
import { createRace, nameProblem, openChallenge, readName, saveName, tidyName, verdictOf, withName } from "./challenge";
import { createReplay, replay } from "./engine";
import climbs from "./expected-climbs.json";

const sent = (i) => ({ key: "k".repeat(16), name: "An", skin: "gold", ...climbs[i] });

describe("a friend's climb", () => {
  it("is played again to the very same score, tick by tick", () => {
    climbs.filter(({ score }) => score > 0).forEach((_, i) => {
      const { seed, score, ticks } = climbs[i];
      const opened = openChallenge(sent(i));
      expect(opened).toMatchObject({ seed, score, name: "An", skin: "gold" });
      const { game, advance } = createReplay(opened.seed, opened.presses);
      while (!game.over) advance();
      expect({ score: game.score, ticks: game.tick }).toEqual({ score, ticks });
      expect(game).toMatchObject({ jump: opened.jump, perfects: opened.perfects, envelopes: opened.envelopes });
    });
  });

  it("is not opened when the rules give it another score, or when it is no climb at all", () => {
    const one = sent(0);
    expect(openChallenge({ ...one, score: one.score + 1 })).toBeNull();
    expect(openChallenge({ ...one, seed: one.seed + 1 })).toBeNull();
    expect(openChallenge({ ...one, presses: [3, 2, 1] })).toBeNull();
    expect(openChallenge({ ...one, seed: "1" })).toBeNull();
    expect(openChallenge(undefined)).toBeNull();
    expect(openChallenge({ ...one, skin: "pink", name: undefined })).toMatchObject({ skin: "red", name: "" });
  });

  it("does not touch the climb of whoever plays along", () => {
    const { seed, presses, score } = climbs[1], ghost = createReplay(seed, climbs[0].presses), mine = createReplay(seed, presses);
    while (!mine.game.over) {
      mine.advance();
      if (!ghost.game.over) ghost.advance();
    }
    expect(mine.game.score).toBe(score);
    expect(replay(seed, presses).score).toBe(score);
  });
});

describe("the race", () => {
  const at = (jump, score = 0, tick = 0) => ({ jump, score, tick });
  const types = (events) => events.map(({ type }) => type);

  it("tells of passing only after having been behind, and not again and again", () => {
    const race = createRace(1000);
    expect(types(race(at(1), at(0)))).toEqual([]);
    expect(types(race(at(1), at(2)))).toEqual([]);
    expect(types(race(at(2), at(2)))).toEqual([]);
    expect(types(race(at(3, 0, 300), at(2)))).toEqual(["pass"]);
    race(at(3, 0, 310), at(4));
    expect(types(race(at(5, 0, 330), at(4)))).toEqual([]);
    expect(types(race(at(5, 0, 900), at(4)))).toEqual(["pass"]);
  });

  it("tells once of being higher than the friend ever got, and of more points", () => {
    const race = createRace(1000), rest = { ...at(14), over: true };
    expect(types(race(at(14, 1000), rest))).toEqual([]);
    expect(types(race(at(15, 1001), rest))).toEqual(["above", "beaten"]);
    expect(types(race(at(16, 1100), rest))).toEqual([]);
  });

  it("is won by points", () => {
    expect([verdictOf({ score: 2 }, { score: 1 }), verdictOf({ score: 1 }, { score: 2 }), verdictOf({ score: 2 }, { score: 2 })]).toEqual(["won", "lost", "even"]);
  });
});

describe("the nickname", () => {
  it("is short plain text without a phone number", () => {
    expect(tidyName("  Bảo   Ngọc 99 ")).toBe("Bảo Ngọc 99");
    ["", "Bảo Ngọc 99", "Lê-Văn_A'"].forEach((name) => expect(nameProblem(name)).toBe(""));
    ["<b>An</b>", "shop.vn", "x".repeat(17), "🦁"].forEach((name) => expect(nameProblem(name)).toBe("lionNameBad"));
    ["0901234567", "09 01 23 45"].forEach((name) => expect(nameProblem(name)).toBe("lionNamePhone"));
  });
  it("stands in a sentence with or without its capital", () => {
    expect([withName("{name} dẫn 2 cột", "bạn ấy"), withName("Vượt lên trước {name}!", "bạn ấy"), withName("{name} thách", "An")]).toEqual(["Bạn ấy dẫn 2 cột", "Vượt lên trước bạn ấy!", "An thách"]);
  });
  it("is remembered", () => {
    localStorage.clear();
    expect(readName()).toBe("");
    saveName("An");
    expect(readName()).toBe("An");
    localStorage.setItem("lion_name", "http://x.vn");
    expect(readName()).toBe("");
  });
});
