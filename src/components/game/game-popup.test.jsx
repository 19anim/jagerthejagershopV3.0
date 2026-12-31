import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GamePopup, { POPUP_DELAY } from "./game-popup.component";
import Navigator from "../navigator/navigator.component";
import { CartContext } from "../../context/cart.context";
import { CategoriesContext } from "../../context/categories.context";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";

const game = vi.hoisted(() => ({ config: {} }));
vi.mock("../../hooks/useGameConfig.hook", () => ({ useGameConfig: () => game.config }));

const TIERS = [
  { score: 500, type: "SHIPPING", amount: 20000 },
  { score: 2000, type: "BILL", percent: 10, maxDiscount: 100000 },
];
const ON = { isLoading: false, enabled: true, theme: "night", rewardsEnabled: true, voucherDays: 7, tiers: TIERS };

const open = ({ path = "/vi", isAdmin = false } = {}) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <LocaleProvider>
        <UserContext.Provider value={{ isLoggedIn: isAdmin, isAdmin, email: "", userInfor: {} }}>
          <CategoriesContext.Provider value={{ categories: [] }}>
            <CartContext.Provider value={{ cartItems: [], isCartOpen: false, subtotal: 0, toggleIsCartOpen: () => {} }}>
              <Navigator />
              <GamePopup />
            </CartContext.Provider>
          </CategoriesContext.Provider>
        </UserContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
const wait = (ms = POPUP_DELAY) => act(() => vi.advanceTimersByTime(ms));
const popup = () => screen.queryByRole("complementary", { name: /mã giảm giá/ });
const menuItem = () => screen.getByRole("link", { name: /^Chơi game/ });

describe("the way from the shop to the game", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    game.config = ON;
  });
  afterEach(() => vi.useRealTimers());

  it("says on the menu and in a popup that the game gives a code", () => {
    open();
    expect(menuItem()).toHaveTextContent("Mã -10%");
    expect(popup()).toBeNull();
    wait();
    expect(popup()).toHaveTextContent("Chơi game, nhận mã giảm giá");
    expect(popup()).toHaveTextContent("-10%");
    expect(popup()).toHaveTextContent("500 điểm");
    expect(screen.getByRole("link", { name: "Chơi ngay" })).toHaveAttribute("href", "/vi/game");
  });

  it("waits until the question on top of the page is answered", () => {
    const question = document.body.appendChild(document.createElement("div"));
    question.setAttribute("aria-modal", "true");
    open();
    wait(POPUP_DELAY * 3);
    expect(popup()).toBeNull();
    question.remove();
    wait();
    expect(popup()).not.toBeNull();
  });

  it("stays away for a week once closed", () => {
    const first = open();
    wait();
    fireEvent.click(popup().querySelector("button"));
    expect(popup()).toBeNull();
    first.unmount();
    const second = open();
    wait(POPUP_DELAY * 3);
    expect(popup()).toBeNull();
    second.unmount();
    vi.setSystemTime(Date.now() + 8 * 86400000);
    open();
    wait();
    expect(popup()).not.toBeNull();
  });

  it("does not come up while someone pays", () => {
    open({ path: "/vi/cartCheckout" });
    wait(POPUP_DELAY * 3);
    expect(popup()).toBeNull();
  });

  it("promises customers nothing while codes are off, and tells the owner why", () => {
    game.config = { ...ON, rewardsEnabled: false };
    const customer = open();
    wait(POPUP_DELAY * 3);
    expect(menuItem()).toHaveTextContent(/^Chơi game$/);
    expect(popup()).toBeNull();
    customer.unmount();

    open({ isAdmin: true });
    wait();
    expect(menuItem()).toHaveTextContent("Mã đang tắt");
    expect(popup()).toHaveTextContent("Khách chưa thấy mã giảm giá");
    expect(screen.getByRole("link", { name: "Mở cài đặt game" })).toHaveAttribute("href", "/admin/game");
  });

  it("says nothing about codes when the settings could not be read", () => {
    game.config = { ...ON, theme: "", rewardsEnabled: false, tiers: [] };
    open({ isAdmin: true });
    wait(POPUP_DELAY * 3);
    expect(menuItem()).toHaveTextContent(/^Chơi game$/);
    expect(popup()).toBeNull();
  });
});
