import { fireEvent, render, screen, within } from "@testing-library/react";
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
    gameApi.adminConfig.mockReset().mockResolvedValue({ enabled: true, rewardsEnabled: false, weeklyLimit: 30, voucherDays: 7, tiers: [tier(500), tier(1000)], givenThisWeek: 4 });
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
    save();
    expect(gameApi.saveConfig).toHaveBeenCalledWith({
      enabled: true, rewardsEnabled: true, weeklyLimit: 30, voucherDays: 7,
      tiers: [{ ...tier(300), categories: ["c1"] }, { ...tier(1000), type: "BILL", amount: 0, percent: 12 }],
    });
    expect(await screen.findByText("Đã lưu.")).toBeInTheDocument();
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
