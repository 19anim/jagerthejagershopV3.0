import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import GameBand from "./game-band.component";
import { LocaleProvider } from "../../context/locale.context";

const game = vi.hoisted(() => ({ config: {} }));
vi.mock("../../hooks/useGameConfig.hook", () => ({ useGameConfig: () => game.config }));

const TIERS = [{ score: 500, type: "SHIPPING", amount: 20000 }];
const open = (config) => {
  game.config = { isLoading: false, enabled: true, rewardsEnabled: false, voucherDays: 7, tiers: TIERS, ...config };
  return render(
    <MemoryRouter initialEntries={["/vi"]}>
      <LocaleProvider><GameBand /></LocaleProvider>
    </MemoryRouter>
  );
};

describe("the game on the home page", () => {
  it.each([["lion", "Lân lên Mai Hoa Thung"], ["night", "Ca đêm ở tiệm"], ["tet", "Hươu chạy hội"]])("shows %s with the way in", (theme, title) => {
    open({ theme });
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Chơi ngay" })).toHaveAttribute("href", "/vi/game");
  });

  it("speaks of codes only while the shop gives them", () => {
    open({ theme: "lion" });
    expect(screen.queryByText(/mã giảm giá/)).toBeNull();
    expect(screen.queryByText("Giảm phí ship")).toBeNull();
    open({ theme: "lion", rewardsEnabled: true });
    expect(screen.getByText(/mã giảm giá/)).toBeInTheDocument();
    expect(screen.getByText("Giảm phí ship")).toBeInTheDocument();
  });

  it("is gone when the game is turned off", () => {
    const { container } = open({ theme: "lion", enabled: false });
    expect(container).toBeEmptyDOMElement();
  });
});
