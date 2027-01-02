import { beforeEach, describe, expect, it } from "vitest";
import { GOLD_JUMP, TEAL_ENVELOPES, addClimb, daysToTet, keepClimb, readAlbum, readClimb, saveAlbum } from "./album";

describe("what the browser remembers about the climbs", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the best score and adds the envelopes up", () => {
    expect(addClimb({ score: 700, jump: 12, envelopes: 5, day: 9 })).toMatchObject({ isBest: true, opened: [], album: { best: 700, far: 12, envelopes: 5, today: 12 } });
    expect(addClimb({ score: 300, jump: 6, envelopes: 2, day: 9 })).toMatchObject({ isBest: false, album: { best: 700, far: 12, envelopes: 7, today: 12 } });
    expect(addClimb({ score: 300, jump: 6, envelopes: 0, day: 10 }).album.today).toBe(6); // another day, another course
  });

  it("counts what was dodged and who came along, also in an album from before those were there", () => {
    localStorage.setItem("lion_album", JSON.stringify({ best: 700, far: 12 }));
    addClimb({ score: 1, jump: 14, envelopes: 0, dodged: 2, guests: 1, day: 9 });
    expect(addClimb({ score: 1, jump: 14, envelopes: 0, dodged: 1, day: 9 }).album).toMatchObject({ best: 700, dodges: 3, guests: 1 });
  });

  it("opens the gold lion at New Year's Eve and the jade one with enough envelopes, once", () => {
    expect(addClimb({ score: 1, jump: GOLD_JUMP, envelopes: 0, day: 1 }).opened).toEqual(["gold"]);
    expect(addClimb({ score: 1, jump: GOLD_JUMP, envelopes: TEAL_ENVELOPES, day: 1 }).opened).toEqual(["teal"]);
    expect(addClimb({ score: 1, jump: GOLD_JUMP, envelopes: 9, day: 1 }).opened).toEqual([]);
  });

  it("keeps the best climb of today whole, and forgets it tomorrow or when it is broken", () => {
    const climb = { seed: 7, presses: [5, 131], score: 900, jump: 14, ending: "fell", skin: "red" };
    expect(readClimb()).toBeNull();
    keepClimb({ ...climb, score: 0 });
    expect(readClimb()).toBeNull();
    keepClimb(climb);
    keepClimb({ ...climb, score: 500 });
    expect(readClimb()).toEqual(climb);
    const saved = JSON.parse(localStorage.getItem("lion_climb"));
    [{ day: saved.day - 1 }, { presses: [9, 5] }, { seed: "7" }, { skin: "pink" }].forEach((change) => {
      localStorage.setItem("lion_climb", JSON.stringify({ ...saved, ...change }));
      expect(readClimb()).toBeNull();
    });
  });

  it("does not trust what is stored", () => {
    localStorage.setItem("lion_album", JSON.stringify({ best: "x", far: -3, skin: "gold", calm: 1 }));
    expect(readAlbum()).toMatchObject({ best: 0, far: 0, skin: "red", calm: null });
    localStorage.setItem("lion_album", "{");
    expect(readAlbum().skin).toBe("red");
    saveAlbum({ far: GOLD_JUMP, skin: "gold" });
    expect(readAlbum().skin).toBe("gold");
  });

  it("counts the days to Tết in Vietnamese time, and only when it is near", () => {
    expect(daysToTet(Date.parse("2027-02-04T10:00:00Z"))).toBe(2);
    expect(daysToTet(Date.parse("2027-02-05T17:30:00Z"))).toBe(0);
    expect(daysToTet(Date.parse("2027-06-01T00:00:00Z"))).toBeNull();
    expect(daysToTet(Date.parse("2040-01-01T00:00:00Z"))).toBeNull();
  });
});
