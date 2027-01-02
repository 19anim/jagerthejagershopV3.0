import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LionGame from "./lion-game.component";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { forgetGameConfig } from "../../hooks/useGameConfig.hook";
import { gameApi } from "../../services/game.api";
import { createClimb } from "../../utils/lion/engine";
import climbs from "../../utils/lion/expected-climbs.json";

vi.mock("../../services/game.api", async (original) => ({
  ...(await original()),
  gameApi: { config: vi.fn(), start: vi.fn(), finish: vi.fn(), claim: vi.fn(), board: vi.fn(), saveScore: vi.fn(), challenge: vi.fn(), shareClimb: vi.fn() },
}));
const mocks = vi.hoisted(() => ({ canvas: null, today: 0 }));
vi.mock("./lion-canvas.component", async () => {
  const { useEffect } = await import("react");
  const FakeCanvas = (props) => {
    mocks.canvas = props;
    useEffect(() => props.onReady(), []);
    return null;
  };
  return { default: FakeCanvas };
});
vi.mock("../../utils/lion/engine", async (original) => ({ ...(await original()), seedOfDay: () => mocks.today }));
vi.mock("../../utils/lion/picture", () => ({ drawPicture: vi.fn(async () => new File(["x"], "anh.jpg", { type: "image/jpeg" })) }));
vi.mock("../../utils/webgl.utils", () => ({ isWebGLAvailable: () => true }));
vi.mock("../../utils/lion/sound", () => ({ playLion: vi.fn() }));
vi.mock("../../utils/game/sound", () => ({ play: vi.fn(), isMuted: () => true, setMuted: vi.fn() }));

const TIERS = [{ score: 500, type: "BILL", amount: 0, percent: 10, maxDiscount: 0, minOrder: 0, categories: [] }];
const KEY = "AbCdEfGhIjKlMnOp", THEIRS = climbs.find(({ score }) => score > 1000);
const SENT = { key: KEY, rules: 1, seed: THEIRS.seed, presses: THEIRS.presses, score: THEIRS.score, name: "Tí", skin: "gold" };
const MINE = { score: THEIRS.score + 120, presses: [5, 131], ending: "fell", jump: 14, perfects: 6, bestCombo: 4, envelopes: 3, dodged: 2, guests: 0, plucks: 0, lives: 0 };
const refused = (status) => Object.assign(new Error("no"), { response: { status, data: {} } });

const open = async ({ link = true, rewards = false, isLoggedIn = true } = {}) => {
  gameApi.config.mockResolvedValue({ enabled: true, theme: "lion", rewardsEnabled: rewards, orderBonus: true, voucherDays: 7, tiers: TIERS });
  const page = render(
    <MemoryRouter initialEntries={[link ? `/vi/game?thach=${KEY}` : "/vi/game"]}>
      <LocaleProvider>
        <UserContext.Provider value={{ isLoggedIn, isAuthLoading: false }}><LionGame /></UserContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
  await act(async () => {});
  return page;
};
const begin = async (name) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await waitFor(() => expect(mocks.canvas.run).toBeTruthy());
};
const end = (climb) => {
  const done = { ...MINE, ...climb };
  gameApi.finish.mockResolvedValue({ score: done.score, result: "result-token" }); // the server counts the same
  return act(async () => mocks.canvas.onOver(done));
};
const share = async (name) => {
  fireEvent.change(screen.getByLabelText(/Biệt danh/), { target: { value: name } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Tạo lời thách" })));
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  forgetGameConfig();
  mocks.today = THEIRS.seed;
  Object.values(gameApi).forEach((call) => call.mockReset());
  gameApi.start.mockResolvedValue({ seed: THEIRS.seed, run: "run-token" });
  gameApi.board.mockResolvedValue({ rows: [] });
  gameApi.saveScore.mockResolvedValue({ rows: [] });
  gameApi.challenge.mockResolvedValue(SENT);
  gameApi.shareClimb.mockResolvedValue({ key: "ZyXwVuTsRqPoNmLk", expiresAt: "2027-01-16T00:00:00Z" });
  URL.createObjectURL = vi.fn(() => "blob:anh");
  URL.revokeObjectURL = vi.fn();
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { writeText: vi.fn(async () => {}) } }));
});
afterEach(() => vi.unstubAllGlobals());

describe("a friend's link", () => {
  it("says who asks and how many points, and climbs the friend's own posts beside them", async () => {
    await open();
    expect(gameApi.challenge).toHaveBeenCalledWith(KEY);
    expect(screen.getByRole("heading", { name: "Tí thách bạn!" })).toBeInTheDocument();
    expect(screen.getByText(THEIRS.score.toLocaleString("vi-VN"))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nổi trống" })).toBeNull();
    await begin("Nhận lời thách");
    expect(mocks.canvas.run).toEqual({ seed: THEIRS.seed, token: "run-token" });
    expect(mocks.canvas.rival).toMatchObject({ presses: THEIRS.presses, name: "Tí", skin: "gold" });
  });

  it("writes who is ahead, and what happens between the two", async () => {
    await open();
    await begin("Nhận lời thách");
    const game = createClimb(THEIRS.seed);
    const show = (mine, theirs) => act(() => mocks.canvas.onFrame({ game: { ...game, jump: mine }, ghost: { jump: theirs }, head: { x: 10, y: 10 }, count: 0 }));
    show(3, 3);
    expect(screen.getByText("Ngang nhau")).toBeInTheDocument();
    show(5, 3);
    expect(screen.getByText("Bạn dẫn 2 cột")).toHaveAttribute("data-who", "me");
    show(5, 6);
    expect(screen.getByText("Tí dẫn 1 cột")).toHaveAttribute("data-who", "them");
    act(() => mocks.canvas.onEvent({ type: "pass" }));
    expect(screen.getByText("Vượt lên trước Tí!")).toBeInTheDocument();
    act(() => mocks.canvas.onEvent({ type: "beaten" }));
    expect(screen.getByText("Qua mặt Tí!")).toBeInTheDocument();
  });

  it("compares the two climbs at the end and answers with a challenge of one's own", async () => {
    await open();
    await begin("Nhận lời thách");
    await end();
    expect(screen.getByRole("heading", { name: "Bạn thắng Tí!" })).toBeInTheDocument();
    expect(screen.getByText(/^Hơn 120 điểm/)).toBeInTheDocument();
    expect(within(screen.getByRole("row", { name: /^Cột đã qua/ })).getAllByRole("cell")[0]).toHaveTextContent("14/48");
    fireEvent.click(screen.getByRole("button", { name: "Thách lại Tí" }));
    await share("  Bảo   Ngọc ");
    expect(gameApi.shareClimb).toHaveBeenCalledWith({ seed: THEIRS.seed, presses: MINE.presses, skin: "red", name: "Bảo Ngọc", run: "run-token", from: KEY });
    expect(screen.getByLabelText("Link lời thách")).toHaveValue(`${window.location.origin}/vi/game?thach=ZyXwVuTsRqPoNmLk`);
  });

  it.each([[-50, "Tí vẫn dẫn", /^Còn thiếu 50 điểm/], [0, "Ngang điểm Tí!", /^Không ai chịu ai/]])("is kind when the climb ends %i points away", async (more, title, help) => {
    await open();
    await begin("Nhận lời thách");
    await end({ score: THEIRS.score + more });
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByText(help)).toBeInTheDocument();
  });

  it("on the posts of another day is for fun: no run of the server, no codes, no board, no flag for today", async () => {
    mocks.today = THEIRS.seed + 1;
    gameApi.start.mockResolvedValue({ seed: THEIRS.seed + 1, run: "run-token" });
    await open({ rewards: true });
    expect(screen.getByText(/không tính bảng tuần và mã giảm giá/)).toBeInTheDocument();
    await begin("Nhận lời thách");
    expect(mocks.canvas.run).toEqual({ seed: THEIRS.seed, token: undefined });
    await end();
    expect(gameApi.finish).not.toHaveBeenCalled();
    expect(gameApi.saveScore).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Nhận mã giảm giá" })).toBeNull();
    expect(mocks.canvas.flag).toBe(0);
  });

  it("that has ended leads to today's posts", async () => {
    gameApi.challenge.mockRejectedValue(refused(404));
    await open();
    expect(screen.getByText(/^Lời thách này đã hết hạn/)).toBeInTheDocument();
    await begin("Nổi trống");
    expect(mocks.canvas.rival).toBeFalsy();
  });

  it("from older rules says so and shows no ghost", async () => {
    gameApi.challenge.mockResolvedValue({ ...SENT, score: SENT.score + 5 });
    await open();
    expect(screen.getByText(/^Luật chơi đã đổi/)).toBeInTheDocument();
    expect(mocks.canvas.rival).toBeFalsy();
    expect(screen.getByRole("button", { name: "Nổi trống" })).toBeInTheDocument();
  });

  it("can be tried again when the shop did not answer, or left for today's posts", async () => {
    gameApi.challenge.mockRejectedValueOnce(new Error("offline"));
    await open();
    expect(screen.getByText(/^Chưa mở được lời thách/)).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Thử lại" })));
    expect(screen.getByRole("heading", { name: "Tí thách bạn!" })).toBeInTheDocument();
  });
});

describe("daring a friend", () => {
  const climbed = async () => {
    await open({ link: false });
    await begin("Nổi trống");
    await end();
    fireEvent.click(screen.getByRole("button", { name: "Thách bạn bè" }));
  };

  it("copies the link with a teasing line, and remembers the nickname", async () => {
    await climbed();
    await share("Tèo");
    expect(gameApi.shareClimb).toHaveBeenCalledWith(expect.objectContaining({ name: "Tèo", from: undefined }));
    const [[text]] = navigator.clipboard.writeText.mock.calls;
    expect(text).toMatch(/^Mình leo Mai Hoa Thung được [\d.]+ điểm\. Bạn leo nổi không\? http.*\/vi\/game\?thach=ZyXwVuTsRqPoNmLk$/);
    expect(screen.getByText(/^Đã chép\. Dán/)).toBeInTheDocument();
    expect(localStorage.getItem("lion_name")).toBe("Tèo");
    expect(await screen.findByRole("link", { name: "Lưu ảnh" })).toHaveAttribute("download", "anh.jpg");
  });

  it("opens the phone's own sheet for sending where there is one", async () => {
    navigator.share = vi.fn(async () => {});
    vi.stubGlobal("matchMedia", (query) => ({ matches: query === "(pointer: coarse)", addEventListener() {}, removeEventListener() {} }));
    await climbed();
    await share("");
    expect(navigator.share).toHaveBeenCalledWith({ text: expect.stringContaining("Bạn leo nổi không?"), url: expect.stringContaining("?thach=ZyXwVuTsRqPoNmLk") });
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("sends no phone number along", async () => {
    await climbed();
    await share("An 0901234567");
    expect(screen.getByRole("alert")).toHaveTextContent("Đừng ghi số điện thoại");
    expect(gameApi.shareClimb).not.toHaveBeenCalled();
  });

  it("says why when the server makes no link, and lets one try again", async () => {
    gameApi.shareClimb.mockRejectedValueOnce(new Error("offline"));
    await climbed();
    await share("An");
    expect(screen.getByRole("alert")).not.toBeEmptyDOMElement();
    await share("An");
    expect(screen.getByText("Lời thách đã sẵn sàng")).toBeInTheDocument();
  });

  it("is there on the start screen too: first how it works, then with the best climb of today", async () => {
    const first = await open({ link: false });
    expect(screen.getByText(/^Thách bạn bè: leo xong một lượt/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Thách bạn bè" })).toBeNull();
    await begin("Nổi trống");
    await end({ score: 900 });
    first.unmount();
    await open({ link: false });
    expect(screen.getByText("Gửi lượt hay nhất hôm nay: 900 điểm.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thách bạn bè" }));
    await share("An");
    expect(gameApi.shareClimb).toHaveBeenCalledWith(expect.objectContaining({ seed: THEIRS.seed, presses: MINE.presses, name: "An" }));
  });

  it("is not offered for a climb without points", async () => {
    await open({ link: false });
    await begin("Nổi trống");
    await end({ score: 0 });
    expect(screen.queryByRole("button", { name: "Thách bạn bè" })).toBeNull();
  });
});
