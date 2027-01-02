import { describe, expect, it } from "vitest";
import { DESIGNS, LIMITS, MAX_LINES, WISHES, cardPath, cardProblem, cardYear, isCardPage, isCardSeason, isNight, toGift, wishLines, wishSize, yearName } from "./card";
import { codeOf } from "./qr-card";

const draft = { isOn: true, to: " Dì  Bảy ", from: "Tuấn", wish: "Mạnh giỏi nghen.\n\n  Con thương dì ", design: "mai", phone: "" };
const at = (day) => Date.parse(`${day}T12:00:00+07:00`);

describe("the gift of an order", () => {
  it("is sent only when the box is ticked, without spare spaces and empty lines", () => {
    expect(toGift(undefined)).toBeUndefined();
    expect(toGift({ ...draft, isOn: false })).toBeUndefined();
    expect(toGift(draft)).toEqual({ to: "Dì Bảy", from: "Tuấn", wish: "Mạnh giỏi nghen.\nCon thương dì", design: "mai" });
    expect(toGift({ ...draft, phone: " 0912 345 678 " }).phone).toBe("0912 345 678");
  });
  it("names the first thing that is missing or wrong", () => {
    const problem = (fields) => cardProblem({ ...toGift(draft), ...fields });
    expect(problem()).toBeNull();
    expect([problem({ to: " " }), problem({ from: "" }), problem({ wish: "\n" }), problem({ design: "x" }), problem({ phone: "12" })]).toEqual(["cardNeedsTo", "cardNeedsFrom", "cardNeedsWish", "cardNeedsDesign", "cardPhoneWrong"]);
    expect(problem({ to: "a".repeat(LIMITS.to + 1) })).toBe("cardTooLong");
    expect(problem({ wish: "a".repeat(LIMITS.wish + 1) })).toBe("cardTooLong");
    expect(problem({ wish: Array(MAX_LINES + 1).fill("a").join("\n") })).toBe("cardTooLong");
  });
  it("has designs and wishes to choose from", () => {
    expect(DESIGNS).toHaveLength(3);
    expect(WISHES.length).toBeGreaterThan(3);
  });
});

describe("the card", () => {
  it("has an address of its own in both languages", () => {
    expect(cardPath("en", "abc")).toBe("/en/thiep/abc");
    expect(["/vi/thiep/abc", "/en/thiep/abc", "/vi/thiep", "/vi", "/vi/thiepx", "/vi/order/thiep"].map(isCardPage)).toEqual([true, true, false, false, false, false]);
  });
  it("writes a long wish, long names and capitals smaller", () => {
    const size = (wish, name = "An") => wishSize({ to: name, from: name, wish });
    const long = "Chúc cả nhà mạnh giỏi quanh năm. ".repeat(7).trim();
    expect(size("Mạnh giỏi!")).toBeGreaterThan(size(long));
    expect(size(long)).toBeGreaterThanOrEqual(size(long, "Gia đình bác Nguyễn Hoàng Phương Uyên"));
    expect(size(long)).toBeGreaterThan(size(long.toUpperCase()));
    expect(wishLines(" a \n\n b ")).toEqual(["a", "b"]);
  });
  it("belongs to the coming Tết", () => {
    expect([cardYear(at("2026-12-20")), cardYear(at("2027-02-10")), yearName(2027), yearName(2028)]).toEqual([2027, 2027, "Đinh Mùi", "Mậu Thân"]);
  });
  it("is offered from two months before Tết to the full moon after it", () => {
    // mùng Một is 2027-02-06
    expect(["2026-12-07", "2026-12-08", "2027-02-06", "2027-02-21", "2027-02-22", "2027-07-01"].map((day) => isCardSeason(at(day)))).toEqual([false, true, true, true, false, false]);
  });
  it("is opened at night from six to six", () => {
    expect([5, 6, 17, 18].map((hour) => isNight(new Date(2027, 1, 6, hour)))).toEqual([true, false, false, true]);
  });
  it("gets a square code with its three corners", () => {
    const rows = codeOf("https://jagerthejagershop.netlify.app/vi/thiep/abcdefghij_-1234"), n = rows.length;
    expect(rows.every((row) => row.length === n)).toBe(true);
    [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([y, x]) => expect(rows[y].slice(x, x + 7).every(Boolean)).toBe(true));
  });
});
