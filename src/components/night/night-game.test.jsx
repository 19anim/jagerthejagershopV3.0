import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NightGame from "./night-game.component";
import { CategoriesContext } from "../../context/categories.context";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { forgetGameConfig } from "../../hooks/useGameConfig.hook";
import { gameApi } from "../../services/game.api";

vi.mock("../../services/game.api", async (original) => ({
  ...(await original()),
  gameApi: { config: vi.fn(), start: vi.fn(), finish: vi.fn(), claim: vi.fn(), board: vi.fn(), saveScore: vi.fn() },
}));
// The picture is checked by eye; here a shift ends when the test says so.
const mocks = vi.hoisted(() => ({ canvas: null, press: vi.fn() }));
vi.mock("./night-canvas.component", async () => {
  const { useEffect } = await import("react");
  const FakeCanvas = (props) => {
    mocks.canvas = props;
    useEffect(() => {
      props.pressRef.current = mocks.press;
      props.onReady();
    }, []);
    return null;
  };
  return { default: FakeCanvas };
});
vi.mock("../../utils/webgl.utils", () => ({ isWebGLAvailable: () => true }));
vi.mock("../../utils/night/sound", () => ({ playNight: vi.fn(), startRain: vi.fn(), stopRain: vi.fn() }));
vi.mock("../../utils/game/sound", () => ({ play: vi.fn(), isMuted: () => true, setMuted: vi.fn() }));
const shelf = vi.hoisted(() => [{ _id: "p1", name: "Gừng", vol: "700ml", price: "500.000 VNĐ", priceInInteger: 500000, category: { _id: "c1", slug: "gung" }, stock: 5 }]);
vi.mock("../../hooks/useProducts.hook", () => ({ useProducts: () => ({ products: shelf }) }));
vi.mock("../add-button/add-button.component", () => ({ default: () => <button type="button">Thêm</button> }));

const BILL = { score: 500, type: "BILL", amount: 0, percent: 10, maxDiscount: 0, minOrder: 0, categories: [] };
const SHIFT = { score: 720, presses: [300, 900], ending: "creature", missed: "eyes", served: 4, blocked: 3, met: ["eyes", "minor"], index: 9 };
const FRIEND = { name: "an***h", score: 900, isMe: false };

const open = async ({ rewards = false, isLoggedIn = true, onBusy } = {}) => {
  gameApi.config.mockResolvedValue({ enabled: true, theme: "night", rewardsEnabled: rewards, orderBonus: true, voucherDays: 7, tiers: [BILL] });
  render(
    <MemoryRouter initialEntries={["/vi/game"]}>
      <LocaleProvider>
        <CategoriesContext.Provider value={{ categories: [] }}>
          <UserContext.Provider value={{ isLoggedIn, isAuthLoading: false }}><NightGame onBusy={onBusy} /></UserContext.Provider>
        </CategoriesContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
  await act(async () => {});
};
const begin = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Vào ca" }));
  await waitFor(() => expect(mocks.canvas.run).toBeTruthy());
};
const end = (shift) => act(async () => mocks.canvas.onOver({ ...SHIFT, ...shift }));

describe("NightGame", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    forgetGameConfig();
    mocks.press.mockReset();
    Object.values(gameApi).forEach((call) => call.mockReset());
    gameApi.start.mockResolvedValue({ seed: 7, run: "run-token" });
    gameApi.finish.mockResolvedValue({ score: 720, result: "result-token" });
    gameApi.board.mockResolvedValue({ rows: [FRIEND] });
    gameApi.saveScore.mockResolvedValue({ rows: [FRIEND, { name: "kh***h", score: 720, isMe: true }], rank: 2, best: 720 });
  });

  it("asks the server for a shift by the night rules and puts the score on the board", async () => {
    await open();
    expect(gameApi.start).toHaveBeenCalledWith("night");
    expect(gameApi.board).toHaveBeenCalledWith("night");
    expect(screen.getByText("an***h")).toBeInTheDocument();
    await begin();
    expect(mocks.canvas.run.seed).toBe(7);
    await end();
    expect(gameApi.finish).toHaveBeenCalledWith("run-token", [300, 900]);
    await waitFor(() => expect(gameApi.saveScore).toHaveBeenCalledWith("result-token"));
    expect(await screen.findByText("Bạn")).toBeInTheDocument();
  });

  it("promises no codes while the shop gives none, and leaves guests off the board", async () => {
    await open({ isLoggedIn: false });
    expect(screen.queryByText(/hóa đơn/)).toBeNull();
    await begin();
    await end();
    expect(gameApi.finish).not.toHaveBeenCalled();
    expect(gameApi.saveScore).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /mã/ })).toBeNull();
  });

  it("says which sign was missed, writes the new ones down and keeps the best score", async () => {
    await open();
    expect(screen.getByRole("heading", { name: "Sổ ca đêm 0/8" })).toBeInTheDocument();
    await begin();
    await end();
    expect(screen.getByRole("heading", { name: "Nó vào được rồi" })).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Mới ghi vào sổ" })).getAllByRole("listitem")).toHaveLength(2);
    expect(JSON.parse(localStorage.getItem("night_book"))).toEqual(["eyes", "minor"]);
    fireEvent.click(screen.getByRole("button", { name: "Chơi lại" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Nó vào được rồi" })).toBeNull());
    await end({ score: 300 });
    expect(screen.queryByRole("region", { name: "Mới ghi vào sổ" })).toBeNull();
    expect(localStorage.getItem("night_best")).toBe("720");
  });

  it("offers what the customers asked for, at the price with the code just won", async () => {
    gameApi.claim.mockResolvedValue({ ...BILL, code: "HUOU-ABC234", expiresAt: "2027-01-20T00:00:00Z" });
    await open({ rewards: true });
    await begin();
    act(() => mocks.canvas.onEvent({ type: "enter", visitor: { kind: "guest", ask: 3 } }, { index: 1, strikes: 0 }));
    await end();
    const asked = screen.getByRole("region", { name: "Khách đêm nay đã hỏi" });
    expect(within(asked).getByRole("link")).toHaveTextContent("700ml");
    expect(within(asked).queryByText(/450/)).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Nhận mã giảm giá" }));
    expect(await screen.findByText("HUOU-ABC234")).toBeInTheDocument();
    expect(within(asked).getByText(/450\.000/)).toBeInTheDocument();
  });

  it("shuts the door once for one press, by touch or by key, and not while paused", async () => {
    const onBusy = vi.fn();
    await open({ onBusy });
    await begin();
    expect(onBusy).toHaveBeenLastCalledWith(true);
    const door = screen.getByRole("button", { name: /Sập cửa/ });
    fireEvent.pointerDown(door);
    fireEvent.click(door);
    expect(mocks.press).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(door, { code: "Space" });
    fireEvent.keyDown(door, { code: "Space", repeat: true });
    expect(mocks.press).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(window, { code: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { code: "Space" });
    expect(mocks.press).toHaveBeenCalledTimes(2);
  });

  it("remembers who wants no frights", async () => {
    await open();
    fireEvent.click(screen.getByRole("switch", { name: /Bớt hù/ }));
    expect(mocks.canvas.calm).toBe(true);
    expect(localStorage.getItem("night_calm")).toBe("1");
  });
});
