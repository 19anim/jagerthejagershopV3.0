import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GamePage from "./game.page";
import { LocaleProvider } from "../context/locale.context";
import { UserContext } from "../context/user.context";
import { forgetGameConfig } from "../hooks/useGameConfig.hook";
import { gameApi } from "../services/game.api";

vi.mock("../services/game.api", async (original) => ({
  ...(await original()),
  gameApi: { config: vi.fn(), start: vi.fn(), finish: vi.fn(), claim: vi.fn() },
}));
// The canvas is checked by eye; here a run ends when the test says so.
const mocks = vi.hoisted(() => ({ canvas: null }));
vi.mock("../components/game/runner-canvas.component", () => ({
  default: (props) => {
    mocks.canvas = props;
    return null;
  },
}));
vi.mock("../utils/game/sound", () => ({ play: vi.fn(), isMuted: () => true, setMuted: vi.fn() }));

const TIERS = [
  { score: 500, type: "SHIPPING", amount: 20000, percent: 0, maxDiscount: 0, minOrder: 0, categories: [] },
  { score: 2000, type: "BILL", amount: 0, percent: 10, maxDiscount: 100000, minOrder: 0, categories: [] },
];

const open = async ({ rewards = true, enabled = true, isLoggedIn = true } = {}) => {
  gameApi.config.mockResolvedValue({ enabled, rewardsEnabled: rewards, voucherDays: 7, tiers: TIERS });
  render(
    <MemoryRouter initialEntries={["/vi/game"]}>
      <LocaleProvider>
        <UserContext.Provider value={{ isLoggedIn, isAuthLoading: false }}>
          <Routes>
            <Route path="/vi/game" element={<GamePage />} />
            <Route path="/vi/authentication/sign-in" element={<p>sign in page</p>} />
          </Routes>
        </UserContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
  await act(async () => {});
};
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const playUntil = async (score) => {
  click("Chơi ngay");
  await waitFor(() => expect(mocks.canvas.run).toBeTruthy());
  await act(async () => mocks.canvas.onOver({ score, presses: [30, 90] }));
};

describe("GamePage", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    forgetGameConfig();
    Object.values(gameApi).forEach((call) => call.mockReset());
    gameApi.start.mockResolvedValue({ seed: 7, run: "run-token" });
    gameApi.finish.mockImplementation(async () => ({ score: 720, result: "result-token" }));
  });

  it("promises nothing while the shop gives no codes", async () => {
    await open({ rewards: false });
    expect(screen.queryByText(/phí ship/)).toBeNull();
    await playUntil(720);
    expect(await screen.findByText("720 điểm")).toBeInTheDocument();
    expect(screen.queryByText(/phí ship|Nhận mã/)).toBeNull();
    expect(gameApi.finish).not.toHaveBeenCalled();
  });

  it("plays the server's run, sends the jumps and trades the result for a code", async () => {
    gameApi.claim.mockResolvedValue({ ...TIERS[0], code: "HUOU-ABC234", expiresAt: "2027-01-20T00:00:00Z" });
    await open();
    await playUntil(720);
    expect(mocks.canvas.run.seed).toBe(7);
    expect(gameApi.finish).toHaveBeenCalledWith("run-token", [30, 90]);
    fireEvent.click(await screen.findByRole("button", { name: "Nhận mã giảm giá" }));
    expect(gameApi.claim).toHaveBeenCalledWith("result-token", 500);
    expect(await screen.findByText("HUOU-ABC234")).toBeInTheDocument();
    expect(sessionStorage.getItem("game_pending")).toBeNull();
  });

  it("says how far the next reward is", async () => {
    await open();
    await playUntil(420);
    expect(await screen.findByText("Thêm 80 điểm nữa là được giảm 20k phí ship.")).toBeInTheDocument();
  });

  it("keeps the run while a guest signs in", async () => {
    await open({ isLoggedIn: false });
    await playUntil(720);
    fireEvent.click(await screen.findByRole("button", { name: "Đăng nhập để nhận mã" }));
    expect(await screen.findByText("sign in page")).toBeInTheDocument();
    expect(gameApi.claim).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("after_sign_in")).toBe("/game");
    expect(JSON.parse(sessionStorage.getItem("game_pending"))).toMatchObject({ score: 720, result: "result-token" });
  });

  it("shows the finished run again after coming back", async () => {
    sessionStorage.setItem("game_pending", JSON.stringify({ score: 720, result: "result-token", at: Date.now() }));
    await open();
    expect(screen.getByRole("button", { name: "Nhận mã giảm giá" })).toBeEnabled();
  });

  it("shows why a code was refused", async () => {
    gameApi.claim.mockImplementation(() => Promise.reject({ response: { data: { errorMessage: "Bạn đã nhận mã của tuần này rồi." } } }));
    await open();
    await playUntil(720);
    fireEvent.click(await screen.findByRole("button", { name: "Nhận mã giảm giá" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Bạn đã nhận mã của tuần này rồi.");
  });

  it("can send the run again when the shop could not be reached", async () => {
    gameApi.finish.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await open();
    await playUntil(720);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("button", { name: "Nhận mã giảm giá" })).toBeEnabled();
  });

  it("can still be played without the server, and says the run does not count", async () => {
    gameApi.start.mockResolvedValue(undefined);
    await open();
    await playUntil(720);
    expect(await screen.findByText(/Ván này chưa đổi được quà/)).toBeInTheDocument();
    expect(gameApi.finish).not.toHaveBeenCalled();
  });

  it("pauses with a button and with Escape", async () => {
    await open();
    click("Chơi ngay");
    await waitFor(() => expect(mocks.canvas.run).toBeTruthy());
    click("Tạm dừng");
    expect(mocks.canvas.paused).toBe(true);
    click("Chơi tiếp");
    expect(mocks.canvas.paused).toBe(false);
    fireEvent.keyDown(window, { code: "Escape" });
    expect(mocks.canvas.paused).toBe(true);
  });

  it("closes when the admin turns it off", async () => {
    await open({ enabled: false });
    expect(screen.getByText(/đang tạm nghỉ/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chơi ngay" })).toBeNull();
  });
});
