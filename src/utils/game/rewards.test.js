import { beforeEach, describe, expect, it, vi } from "vitest";
import { rewardTerms, rewardText, priceWith } from "./rewards";
import { readPending, readRunner, savePending, saveRunner } from "./session";
import { afterSignIn, clearAfterSignIn, returnAfterSignIn } from "../after-sign-in";

const words = {
  rewardShipping: "Giảm {amount} phí ship", rewardBill: "Giảm {percent}% hóa đơn", rewardMax: "tối đa {amount}",
  rewardMinOrder: "Đơn từ {amount}", rewardOnlyFor: "Chỉ áp dụng cho {names}", rewardSomeProducts: "Chỉ áp dụng cho một số sản phẩm",
};
const t = (key) => words[key];

describe("reward words", () => {
  it("names each kind of reward", () => {
    expect(rewardText({ type: "SHIPPING", amount: 20000 }, t)).toBe("Giảm 20k phí ship");
    expect(rewardText({ type: "SHIPPING", amount: 12500 }, t)).toBe("Giảm 12.500đ phí ship");
    expect(rewardText({ type: "BILL", percent: 10, maxDiscount: 100000 }, t)).toBe("Giảm 10% hóa đơn, tối đa 100k");
    expect(rewardText({ type: "BILL", percent: 10, maxDiscount: 0 }, t)).toBe("Giảm 10% hóa đơn");
  });

  it("says what a reward is limited to", () => {
    expect(rewardTerms({ minOrder: 0, categories: [] }, t)).toBe("");
    expect(rewardTerms({ minOrder: 300000, categories: ["a", "b"] }, t, { a: "Ly", b: "Zippo" })).toBe("Đơn từ 300k. Chỉ áp dụng cho Ly, Zippo");
    // A category it cannot name must not be left out silently.
    expect(rewardTerms({ minOrder: 0, categories: ["a", "gone"] }, t, { a: "Ly" })).toBe("Chỉ áp dụng cho một số sản phẩm");
  });
});

describe("what the game remembers", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it("keeps a finished run until the server would refuse it", () => {
    expect(readPending()).toBeNull();
    savePending({ score: 700, result: "token" });
    expect(readPending()).toMatchObject({ score: 700, result: "token" });
    vi.useFakeTimers({ now: Date.now() + 24 * 3600 * 1000 });
    expect(readPending()).toBeNull();
  });

  it("survives broken saved data", () => {
    sessionStorage.setItem("game_pending", "{oops");
    localStorage.setItem("game_runner", "cat");
    expect(readPending()).toBeNull();
    expect(readRunner()).toBe("deer");
    saveRunner("goat");
    expect(readRunner()).toBe("goat");
  });

  it("only returns to pages of this shop after signing in", () => {
    expect(afterSignIn()).toBe("/user/userInformation");
    returnAfterSignIn("/game");
    expect(afterSignIn()).toBe("/game");
    returnAfterSignIn("//evil.example");
    expect(afterSignIn()).toBe("/user/userInformation");
    clearAfterSignIn();
    expect(afterSignIn()).toBe("/user/userInformation");
  });
});

describe("priceWith", () => {
  const product = { priceInInteger: 500000, category: "c1" };
  const bill = { type: "BILL", percent: 10, maxDiscount: 0, minOrder: 0, categories: [] };
  it("takes the voucher off one product, up to its most", () => {
    expect(priceWith(bill, product)).toBe(450000);
    expect(priceWith({ ...bill, maxDiscount: 30000 }, product)).toBe(470000);
    expect(priceWith({ ...bill, categories: ["c1"] }, { ...product, category: { _id: "c1" } })).toBe(450000);
  });
  it("shows nothing when the voucher does not fit the product", () => {
    expect(priceWith(null, product)).toBeNull();
    expect(priceWith({ type: "SHIPPING", amount: 20000 }, product)).toBeNull();
    expect(priceWith({ ...bill, minOrder: 600000 }, product)).toBeNull();
    expect(priceWith({ ...bill, categories: ["c2"] }, product)).toBeNull();
  });
});
