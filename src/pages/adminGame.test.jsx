import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminGamePage from "./adminGame.page";
import { CategoriesContext } from "../context/categories.context";
import { LocaleProvider } from "../context/locale.context";
import { gameApi } from "../services/game.api";

vi.mock("../services/game.api", async (original) => ({ ...(await original()), gameApi: { adminConfig: vi.fn(), saveConfig: vi.fn() } }));

const tier = (score) => ({ score, type: "SHIPPING", amount: 20000, percent: 0, maxDiscount: 0, minOrder: 0, categories: [] });

const open = async () => {
  render(
    <MemoryRouter initialEntries={["/vi"]}>
      <LocaleProvider>
        <CategoriesContext.Provider value={{ categories: [{ _id: "c1", name: "Ly" }] }}><AdminGamePage /></CategoriesContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText("Các mốc quà");
};
const save = () => fireEvent.submit(document.querySelector("form"));

describe("AdminGamePage", () => {
  beforeEach(() => {
    gameApi.adminConfig.mockReset().mockResolvedValue({ enabled: true, theme: "tet", rewardsEnabled: false, weeklyLimit: 30, voucherDays: 7, orderBonus: true, tiers: [tier(500), tier(1000)], givenThisWeek: 4 });
    gameApi.saveConfig.mockReset().mockImplementation(async (config) => config);
  });

  it("warns about the law next to the switch, which starts off", async () => {
    await open();
    expect(screen.getByRole("switch", { name: /Phát mã giảm giá/ })).not.toBeChecked();
    expect(screen.getByText(/luật cấm khuyến mại rượu/)).toBeInTheDocument();
    expect(screen.getByText(/Tuần này đã phát 4 mã/)).toBeInTheDocument();
  });

  it("saves changed milestones without the weekly count", async () => {
    await open();
    const [first, second] = screen.getAllByRole("listitem");
    fireEvent.change(within(first).getByLabelText("Điểm"), { target: { value: "300" } });
    fireEvent.click(within(first).getByLabelText("Ly"));
    fireEvent.change(within(second).getByLabelText("Loại quà"), { target: { value: "BILL" } });
    fireEvent.change(within(second).getByLabelText("Phần trăm giảm"), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("switch", { name: /Phát mã giảm giá/ }));
    fireEvent.click(screen.getByRole("switch", { name: /Thêm mã khi mua hàng/ }));
    save();
    expect(gameApi.saveConfig).toHaveBeenCalledWith({
      enabled: true, theme: "tet", rewardsEnabled: true, weeklyLimit: 30, voucherDays: 7, orderBonus: false,
      tiers: [{ ...tier(300), categories: ["c1"] }, { ...tier(1000), type: "BILL", amount: 0, percent: 12 }],
    });
    expect(await screen.findByText("Đã lưu.")).toBeInTheDocument();
  });

  it("changes the season and the switch at once, without the milestones being edited", async () => {
    await open();
    const firstScore = () => within(screen.getAllByRole("listitem")[0]).getByLabelText("Điểm");
    fireEvent.change(firstScore(), { target: { value: "300" } });
    fireEvent.click(screen.getByRole("radio", { name: "Hươu đón Noel" }));
    const sent = gameApi.saveConfig.mock.calls[0][0];
    expect(sent.theme).toBe("christmas");
    expect(sent.tiers[0].score).toBe(500);
    expect(await screen.findByText("Đã lưu.")).toBeInTheDocument();
    expect(firstScore()).toHaveValue(300);
    fireEvent.click(screen.getAllByRole("switch")[0]);
    expect(gameApi.saveConfig.mock.calls[1][0]).toMatchObject({ enabled: false, theme: "christmas" });
    await waitFor(() => expect(screen.queryByRole("link", { name: "Chơi thử" })).toBeNull());
  });

  it("offers the lion dance and the night shift next to every season of the running game", async () => {
    await open();
    expect(within(screen.getByRole("group", { name: "Game đang chạy" })).getAllByRole("radio")).toHaveLength(7);
    fireEvent.click(screen.getByRole("radio", { name: "Ca đêm ở tiệm" }));
    expect(gameApi.saveConfig.mock.calls[0][0].theme).toBe("night");
    expect(await screen.findByRole("link", { name: "Chơi thử" })).toHaveAttribute("href", "/vi/game?theme=night");
    fireEvent.click(screen.getByRole("radio", { name: "Lân lên Mai Hoa Thung" }));
    expect(gameApi.saveConfig.mock.calls[1][0].theme).toBe("lion");
  });

  it("goes back to the old season when saving fails", async () => {
    gameApi.saveConfig.mockImplementation(() => Promise.reject(new Error("offline")));
    await open();
    fireEvent.click(screen.getByRole("radio", { name: "Hươu đón Noel" }));
    expect(await screen.findByRole("radio", { name: "Hươu chạy hội", checked: true })).toBeInTheDocument();
  });

  it("adds and removes milestones", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Thêm mốc" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    fireEvent.click(screen.getAllByRole("button", { name: "Xóa mốc" })[0]);
    save();
    expect(gameApi.saveConfig.mock.calls[0][0].tiers.map(({ score }) => score)).toEqual([1000, 2000]);
  });

  it("shows the server's reason when saving is refused", async () => {
    gameApi.saveConfig.mockImplementation(() => Promise.reject({ response: { data: { errorMessage: "Các mốc điểm phải tăng dần." } } }));
    await open();
    save();
    expect(await screen.findByText("Các mốc điểm phải tăng dần.")).toBeInTheDocument();
  });
});
