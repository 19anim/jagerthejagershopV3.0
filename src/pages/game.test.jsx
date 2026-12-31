import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
vi.mock("../components/night/night-game.component", () => ({ default: () => <p>the night shift</p> }));
vi.mock("../components/lion/lion-game.component", () => ({ default: () => <p>the lion dance</p> }));
vi.mock("../utils/game/music", () => ({ startMusic: vi.fn(), stopMusic: vi.fn(), setMusicParty: vi.fn() }));
vi.mock("../utils/game/sound", () => ({ play: vi.fn(), isMuted: () => true, setMuted: vi.fn() }));

const shop = { theme: null, isLoading: false };
vi.mock("../hooks/useShop3dTheme.hook", () => ({ useShop3dSettings: () => shop }));

const TIERS = [
  { score: 500, type: "SHIPPING", amount: 20000, percent: 0, maxDiscount: 0, minOrder: 0, categories: [] },
  { score: 2000, type: "BILL", amount: 0, percent: 10, maxDiscount: 100000, minOrder: 0, categories: [] },
];

const open = async ({ rewards = true, enabled = true, isLoggedIn = true, theme = "tet", search = "" } = {}) => {
  gameApi.config.mockResolvedValue({ enabled, theme, rewardsEnabled: rewards, voucherDays: 7, tiers: TIERS });
  render(
    <MemoryRouter initialEntries={[`/vi/game${search}`]}>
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
const STATS = { small: 0, big: 0, party: 0, smash: 0, close: 0, clean: 0 };
const playUntil = async (score, stats) => {
  click("Chơi ngay");
  await waitFor(() => expect(mocks.canvas.run).toBeTruthy());
  await act(async () => mocks.canvas.onOver({ score, presses: [30, 90], stats: { ...STATS, ...stats } }));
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
    expect(await screen.findByRole("heading", { name: "720 điểm" })).toBeInTheDocument();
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
    expect(await screen.findByText("Còn thiếu 80 điểm")).toBeInTheDocument();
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

  it("wears the season the admin chose, or the one in the address", async () => {
    await open({ theme: "halloween" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hươu đêm Halloween");
    expect(mocks.canvas.theme).toBe("halloween");
    cleanup();
    await open({ theme: "halloween", search: "?theme=christmas" });
    expect(mocks.canvas.theme).toBe("christmas");
    expect(localStorage.getItem("game_theme")).toBe("halloween");
  });

  it("follows the shop's decorations, and stays with Tết when there are none", async () => {
    shop.theme = "midautumn";
    await open({ theme: "season" });
    expect(mocks.canvas.theme).toBe("midautumn");
    cleanup();
    shop.theme = null;
    forgetGameConfig();
    await open({ theme: "season" });
    expect(mocks.canvas.theme).toBe("tet");
  });

  it("opens the golden deer with six stars", async () => {
    await open();
    expect(screen.getByRole("radio", { name: /Hươu vàng/ })).toBeDisabled();
    cleanup();
    localStorage.setItem("game_missions", JSON.stringify({ day: 1, done: [], stars: 5 }));
    await open();
    await playUntil(1200, { small: 90, big: 9, party: 5, smash: 9, close: 9, clean: 9999 });
    expect(await screen.findByText("Bạn đã mở được Hươu vàng!")).toBeInTheDocument();
    cleanup();
    sessionStorage.clear();
    await open();
    expect(screen.getByRole("radio", { name: "Hươu vàng" })).toBeEnabled();
  });

  it("shows the night shift when the admin chose it or the address asks for it, and only then", async () => {
    await open({ theme: "night" });
    expect(await screen.findByText("the night shift")).toBeInTheDocument();
    cleanup();
    forgetGameConfig();
    await open({ theme: "tet", search: "?theme=night" });
    expect(await screen.findByText("the night shift")).toBeInTheDocument();
    cleanup();
    forgetGameConfig();
    localStorage.clear();
    await open({ theme: "tet" });
    expect(screen.queryByText("the night shift")).toBeNull();
    expect(screen.getByRole("heading", { name: "Hươu chạy hội" })).toBeInTheDocument();
  });

  it("shows the lion dance when the admin chose it or the address asks for it", async () => {
    await open({ theme: "lion" });
    expect(await screen.findByText("the lion dance")).toBeInTheDocument();
    cleanup();
    forgetGameConfig();
    await open({ theme: "night", search: "?theme=lion" });
    expect(await screen.findByText("the lion dance")).toBeInTheDocument();
    expect(localStorage.getItem("game_theme")).toBe("lion"); // what the shop showed last, not what was tried
  });

  it("closes when the admin turns it off", async () => {
    await open({ enabled: false });
    expect(screen.getByText(/đang tạm nghỉ/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chơi ngay" })).toBeNull();
  });
});
