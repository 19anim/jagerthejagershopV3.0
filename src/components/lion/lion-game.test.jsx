import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LionGame from "./lion-game.component";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { forgetGameConfig } from "../../hooks/useGameConfig.hook";
import { gameApi } from "../../services/game.api";
import { BEAT, JUMPS, LEFT, RIGHT, createClimb, seedOfDay } from "../../utils/lion/engine";

vi.mock("../../services/game.api", async (original) => ({
  ...(await original()),
  gameApi: { config: vi.fn(), start: vi.fn(), finish: vi.fn(), claim: vi.fn(), board: vi.fn(), saveScore: vi.fn() },
}));
// The picture is checked by eye; here a climb ends when the test says so.
const mocks = vi.hoisted(() => ({ canvas: null, down: vi.fn(), up: vi.fn() }));
vi.mock("./lion-canvas.component", async () => {
  const { useEffect } = await import("react");
  const FakeCanvas = (props) => {
    mocks.canvas = props;
    useEffect(() => {
      props.handRef.current = { down: mocks.down, up: mocks.up };
      props.onReady();
    }, []);
    return null;
  };
  return { default: FakeCanvas };
});
vi.mock("../../utils/webgl.utils", () => ({ isWebGLAvailable: () => true }));
vi.mock("../../utils/lion/sound", () => ({ playLion: vi.fn() }));
vi.mock("../../utils/game/sound", () => ({ play: vi.fn(), isMuted: () => true, setMuted: vi.fn() }));

const TIERS = [{ score: 500, type: "BILL", amount: 0, percent: 10, maxDiscount: 0, minOrder: 0, categories: [] }];
const CLIMB = { score: 720, presses: [5, 131], ending: "fell", jump: 14, perfects: 6, bestCombo: 4, envelopes: 3, dodged: 2, guests: 0, plucks: 0, lives: 0 };
const FRIEND = { name: "an***h", score: 900, isMe: false };

const open = async ({ rewards = false, isLoggedIn = true, enabled = true, onBusy } = {}) => {
  gameApi.config.mockResolvedValue({ enabled, theme: "lion", rewardsEnabled: rewards, orderBonus: true, voucherDays: 7, tiers: TIERS });
  render(
    <MemoryRouter initialEntries={["/vi/game"]}>
      <LocaleProvider>
        <UserContext.Provider value={{ isLoggedIn, isAuthLoading: false }}><LionGame onBusy={onBusy} /></UserContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
  await act(async () => {});
};
const begin = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Nổi trống" }));
  await waitFor(() => expect(mocks.canvas.run).toBeTruthy());
};
const end = (climb) => act(async () => mocks.canvas.onOver({ ...CLIMB, ...climb }));

describe("LionGame", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    forgetGameConfig();
    [mocks.down, mocks.up, ...Object.values(gameApi)].forEach((call) => call.mockReset());
    gameApi.start.mockResolvedValue({ seed: 7, run: "run-token" });
    gameApi.finish.mockResolvedValue({ score: 720, result: "result-token" });
    gameApi.board.mockResolvedValue({ rows: [FRIEND] });
    gameApi.saveScore.mockResolvedValue({ rows: [FRIEND, { name: "kh***h", score: 720, isMe: true }], rank: 2, best: 720 });
  });

  it("plays the server's course by the lion's rules and puts the score on the lion's board", async () => {
    await open();
    expect(gameApi.start).toHaveBeenCalledWith("lion");
    expect(gameApi.board).toHaveBeenCalledWith("lion");
    expect(screen.getByText("an***h")).toBeInTheDocument();
    await begin();
    expect(mocks.canvas.run.seed).toBe(7);
    await end();
    expect(gameApi.finish).toHaveBeenCalledWith("run-token", [5, 131]);
    await waitFor(() => expect(gameApi.saveScore).toHaveBeenCalledWith("result-token"));
    expect(await screen.findByText("Bạn")).toBeInTheDocument();
  });

  it("gives the code for the points reached", async () => {
    gameApi.claim.mockResolvedValue({ ...TIERS[0], code: "HUOU-ABC234", expiresAt: "2027-01-20T00:00:00Z" });
    await open({ rewards: true });
    await begin();
    await end();
    fireEvent.click(await screen.findByRole("button", { name: "Nhận mã giảm giá" }));
    expect(await screen.findByText("HUOU-ABC234")).toBeInTheDocument();
    expect(gameApi.claim).toHaveBeenCalledWith("result-token", 500);
  });

  it("promises no codes while the shop gives none, and tells guests how to get on the board", async () => {
    await open({ isLoggedIn: false });
    expect(screen.queryByText(/hóa đơn/)).toBeNull();
    await begin();
    await end();
    expect(gameApi.finish).not.toHaveBeenCalled();
    expect(gameApi.saveScore).not.toHaveBeenCalled();
    expect(screen.getByText(/Đăng nhập trước lần leo sau/)).toBeInTheDocument();
  });

  it("still gives everybody today's course when the server does not answer", async () => {
    gameApi.start.mockResolvedValue(undefined);
    await open();
    await begin();
    expect(mocks.canvas.run.seed).toBe(seedOfDay());
  });

  it("says how far the climb went, remembers it and opens the gold lion", async () => {
    await open();
    expect(screen.getByRole("radio", { name: /Lân vàng/ })).toBeDisabled();
    await begin();
    await end();
    expect(screen.getByRole("heading", { name: "Dừng chân ở Chợ hoa xuân" })).toBeInTheDocument();
    expect(screen.getByText(`Còn ${JUMPS - 14} cột nữa là tới đỉnh.`)).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Lân gửi bạn lời chúc" })).getByRole("paragraph")).not.toBeEmptyDOMElement();
    expect(mocks.canvas.flag).toBe(14);
    fireEvent.click(screen.getByRole("button", { name: "Chơi lại" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: /Dừng chân/ })).toBeNull());
    await end({ ending: "top", jump: JUMPS, score: 3100 });
    expect(screen.getByRole("heading", { name: "Lên tới đỉnh rồi!" })).toBeInTheDocument();
    expect(screen.getByText("Bạn đã mở được Lân vàng!")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("lion_album"))).toMatchObject({ best: 3100, far: JUMPS, envelopes: 6 });
  });

  it("dresses the lion as the player chose", async () => {
    localStorage.setItem("lion_album", JSON.stringify({ far: JUMPS }));
    await open();
    fireEvent.click(screen.getByRole("radio", { name: "Lân vàng" }));
    expect(mocks.canvas.skin).toBe("gold");
    fireEvent.click(screen.getByRole("switch", { name: /Giảm hiệu ứng/ }));
    expect(mocks.canvas.calm).toBe(true);
    expect(JSON.parse(localStorage.getItem("lion_album"))).toMatchObject({ skin: "gold", calm: true });
  });

  it("holds and lets go with the keys, and not while paused", async () => {
    const onBusy = vi.fn();
    await open({ onBusy });
    await begin();
    expect(onBusy).toHaveBeenLastCalledWith(true);
    fireEvent.keyDown(window, { code: "Space" });
    fireEvent.keyDown(window, { code: "Space", repeat: true });
    fireEvent.keyUp(window, { code: "Space" });
    expect(mocks.down.mock.calls).toEqual([[LEFT]]);
    expect(mocks.up).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { code: "ArrowRight" });
    expect(mocks.down).toHaveBeenLastCalledWith(RIGHT);
    fireEvent.keyDown(window, { code: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { code: "Space" });
    expect(mocks.down).toHaveBeenCalledTimes(2);
  });

  it("teaches the first jumps and writes the score and the place", async () => {
    await open({ rewards: true });
    await begin();
    const game = createClimb(7);
    act(() => mocks.canvas.onFrame({ game, head: { x: 10, y: 10 }, count: 0 }));
    expect(screen.getByText("Giữ màn hình hoặc phím Space để lấy đà")).toBeInTheDocument();
    act(() => mocks.canvas.onFrame({ game: { ...game, mode: "charge", score: 620, jump: 2 }, head: { x: 10, y: 10 }, count: 0 }));
    expect(screen.getByLabelText("Điểm")).toHaveTextContent("620");
    expect(screen.getByText("Sân đình")).toBeInTheDocument();
    act(() => mocks.canvas.onEvent({ type: "stage", stage: 2 }));
    expect(screen.getByText("Chợ nổi: cột trôi qua lại, canh rồi hãy thả")).toBeInTheDocument();
  });

  it("says when the way is blocked, until a few things have been dodged", async () => {
    await open();
    await begin();
    const game = createClimb(7), jump = game.course.findIndex(({ hazard }) => hazard), { hazard } = game.course[jump];
    const show = (change) => act(() => mocks.canvas.onFrame({ game: { ...game, jump, ...change }, head: { x: 10, y: 10 }, count: 0 }));
    show({});
    expect(screen.getByText(/^Đèn lồng đưa ngang/)).toBeInTheDocument();
    // hold for a moment and look at it a whole period long: both must come up
    const seen = new Set();
    for (let tick = 0; tick < hazard.period; tick += 1) {
      show({ mode: "charge", since: tick, tick });
      seen.add(screen.getAllByRole("status")[0].textContent);
    }
    expect(seen).toEqual(new Set(["Đang bị chắn, giữ thêm chút!", "Thả khi vòng sáng xanh nằm trên cột"]));
    show({ dodged: 3 });
    expect(screen.queryByText(/^Đèn lồng đưa ngang/)).toBeNull();
  });

  it("tells of the earth god and shows him while he comes along", async () => {
    await open();
    await begin();
    const game = createClimb(7), jump = game.course.findIndex(({ posts }) => posts[0].guest);
    const show = (change) => act(() => mocks.canvas.onFrame({ game: { ...game, jump, ...change }, head: { x: 10, y: 10 }, count: 0 }));
    show({});
    expect(screen.getByText(/^Ông Địa đứng chờ kìa/)).toBeInTheDocument();
    expect(screen.getByTitle(/^Ông Địa đang đi theo/)).toHaveAttribute("data-on", "false");
    act(() => mocks.canvas.onEvent({ type: "guest", isNew: true }));
    expect(screen.getByText("Ông Địa đi theo, đỡ cho một lần ngã")).toBeInTheDocument();
    show({ guard: true, guests: 1 });
    expect(screen.queryByText(/^Ông Địa đứng chờ kìa/)).toBeNull();
    expect(screen.getByTitle(/^Ông Địa đang đi theo/)).toHaveAttribute("data-on", "true");
    act(() => mocks.canvas.onEvent({ type: "saved" }));
    expect(screen.getByText("Ông Địa quạt lân lên rồi!")).toBeInTheDocument();
  });

  it("asks for the beat at the top and tells how much luck was plucked", async () => {
    await open();
    await begin();
    act(() => mocks.canvas.onFrame({ game: { ...createClimb(7), mode: "pluck", jump: JUMPS, tick: BEAT }, head: { x: 10, y: 10 }, count: 0 }));
    expect(screen.getByText(/^Hái lộc nào!/)).toBeInTheDocument();
    act(() => mocks.canvas.onEvent({ type: "pluck", beat: 0, isHit: true, isGood: true }));
    expect(screen.getByText("Đúng nhịp!")).toBeInTheDocument();
    act(() => mocks.canvas.onEvent({ type: "pluck", beat: 1, isHit: false, isGood: false }));
    expect(screen.getByText("Lệch nhịp")).toBeInTheDocument();
    await end({ ending: "top", jump: JUMPS, dodged: 9, plucks: 2 });
    expect(screen.getByText("Lộc trên đỉnh").nextSibling).toHaveTextContent("2/3");
    expect(screen.getByText("Né vật cản").nextSibling).toHaveTextContent("9");
  });

  it("closes when the admin turns it off", async () => {
    await open({ enabled: false });
    expect(screen.queryByRole("button", { name: "Nổi trống" })).toBeNull();
  });
});
