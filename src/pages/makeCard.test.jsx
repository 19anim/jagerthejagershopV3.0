import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminCardsPage from "./adminCards.page";
import MakeCardPage from "./makeCard.page";
import CardBand from "../components/home/card-band.component";
import GiftHint from "../components/card/gift-hint.component";
import { LocaleProvider } from "../context/locale.context";
import { clearGiftDraft } from "../hooks/useGiftDraft.hook";
import { cardApi } from "../services/card.api";
import { myCards } from "../utils/card/mine";

vi.mock("../services/card.api", () => ({ cardApi: { create: vi.fn(), list: vi.fn(), find: vi.fn(), moderate: vi.fn() } }));
vi.mock("../utils/card/sound", () => ({ startMusic: vi.fn(), stopMusic: vi.fn() }));

const KEY = "abcdefghij_-1234";
const open = (children, at = "/vi/thiep") => render(
  <MemoryRouter initialEntries={[at]}>
    <LocaleProvider><Routes><Route path="/:locale/products" element={<p>the products</p>} /><Route path="*" element={children} /></Routes></LocaleProvider>
  </MemoryRouter>
);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2027-01-10T05:00:00Z") });
  vi.clearAllMocks();
  localStorage.clear();
  clearGiftDraft();
  window.scrollTo = vi.fn();
  cardApi.create.mockResolvedValue({ key: KEY, to: "Dì Bảy", design: "lan", expiresAt: "2027-04-06T17:00:00.000Z" });
});
afterEach(() => vi.useRealTimers());

describe("a card without an order", () => {
  const write = () => {
    type("Thiệp gửi", "Dì Bảy");
    type("Người gửi", "Tuấn");
    press("Bạn bè");
    fireEvent.click(screen.getByRole("radio", { name: "Lân mừng xuân" }));
  };

  it("is made from what was written, and its link is kept on this device", async () => {
    open(<MakeCardPage />);
    expect(screen.queryByLabelText(/Số điện thoại/)).toBeNull();
    press("Tạo thiệp");
    expect(screen.getByRole("alert")).toHaveTextContent("Thiệp chưa có tên người nhận.");
    write();
    expect(screen.queryByRole("alert")).toBeNull();
    press("Tạo thiệp");
    expect(await screen.findByLabelText("Link thiệp")).toHaveValue(`${window.location.origin}/vi/thiep/${KEY}`);
    expect(cardApi.create).toHaveBeenCalledWith({ to: "Dì Bảy", from: "Tuấn", wish: expect.stringContaining("Cửu Long"), design: "lan" });
    expect(screen.queryByText(/đơn hàng của bạn/)).toBeNull();
    expect(myCards().map(({ key }) => key)).toEqual([KEY]);
    expect(myCards(Date.parse("2027-05-01"))).toEqual([]);
    press("Viết tấm khác");
    expect(screen.getByLabelText("Thiệp gửi")).toHaveValue("");
    expect(screen.getByLabelText("Người gửi")).toHaveValue("Tuấn");
    expect(screen.getByRole("link", { name: "Gửi Dì Bảy" })).toHaveAttribute("href", `/vi/thiep/${KEY}`);
  });

  it("goes along when its writer then buys a gift", async () => {
    open(<MakeCardPage />);
    write();
    press("Tạo thiệp");
    fireEvent.click(await screen.findByRole("button", { name: "Chọn quà" }));
    expect(screen.getByText("the products")).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem("gift_draft"))).toMatchObject({ isOn: true, to: "Dì Bảy", from: "Tuấn", design: "lan" });
  });

  it("says why the shop refused it, and keeps the words", async () => {
    cardApi.create.mockRejectedValueOnce({ response: { data: { errorMessage: "Thiệp không ghi được link" } } }).mockRejectedValueOnce(new Error("offline"));
    open(<MakeCardPage />);
    write();
    press("Tạo thiệp");
    expect(await screen.findByText("Thiệp không ghi được link")).toBeInTheDocument();
    expect(screen.getByLabelText("Thiệp gửi")).toHaveValue("Dì Bảy");
    press("Tạo thiệp");
    expect(await screen.findByText("Chưa tạo được thiệp, bạn thử lại nhé.")).toBeInTheDocument();
  });

  it("is offered on the home page and next to products only around Tết", () => {
    const { unmount } = open(<><CardBand /><GiftHint /></>, "/vi");
    expect(screen.getByRole("link", { name: "Viết thiệp" })).toHaveAttribute("href", "/vi/thiep");
    expect(screen.getByText(/Lúc đặt hàng bạn cũng viết được thiệp gửi kèm/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem thiệp" })).toHaveAttribute("href", "/vi/thiep");
    unmount();
    vi.setSystemTime(Date.parse("2027-07-01T05:00:00Z"));
    open(<><CardBand /><GiftHint /><MakeCardPage /></>);
    expect(screen.queryByRole("link", { name: /thiệp/ })).toBeNull();
    expect(screen.getByText(/mở từ hai tháng trước Tết/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tạo thiệp" })).toBeNull();
  });
});

describe("AdminCardsPage", () => {
  const card = { key: KEY, to: "Dì Bảy", from: "Tuấn", wish: "<b>xấu</b>", status: "LIVE", reports: 2, createdAt: "2027-01-09T05:00:00Z" };
  beforeEach(() => {
    cardApi.list.mockResolvedValue({ cards: [card], total: 7, pages: 1, counts: { REPORTED: 1, HIDDEN: 0, KEPT: 0 } });
    cardApi.moderate.mockResolvedValue({ ...card, status: "HIDDEN" });
  });

  it("shows reported cards as plain text and takes one down", async () => {
    open(<AdminCardsPage />, "/admin/cards");
    expect(await screen.findByText("<b>xấu</b>")).toBeInTheDocument();
    expect(screen.getByText(/2 lượt báo xấu/)).toBeInTheDocument();
    cardApi.list.mockResolvedValue({ cards: [], total: 7, pages: 1, counts: { REPORTED: 0, HIDDEN: 1, KEPT: 0 } });
    press("Gỡ thiệp");
    expect(await screen.findByText("Không có thiệp nào.")).toBeInTheDocument();
    expect(cardApi.moderate).toHaveBeenCalledWith(KEY, "HIDDEN");
  });

  it("finds a card by its link", async () => {
    cardApi.list.mockResolvedValue({ cards: [], total: 7, pages: 1, counts: { REPORTED: 0, HIDDEN: 0, KEPT: 0 } });
    cardApi.find.mockResolvedValue({ ...card, reports: 0 });
    open(<AdminCardsPage />, "/admin/cards");
    type("Tìm một tấm thiệp bằng link của nó", "https://shop.test/vi");
    press("Tìm");
    expect(await screen.findByRole("alert")).toHaveTextContent("Link thiệp chưa đúng.");
    type("Tìm một tấm thiệp bằng link của nó", ` https://shop.test/vi/thiep/${KEY}?a=1 `);
    press("Tìm");
    await waitFor(() => expect(cardApi.find).toHaveBeenCalledWith(KEY));
    const row = (await screen.findByText("<b>xấu</b>")).closest("li");
    fireEvent.click(within(row).getByRole("button", { name: "Gỡ thiệp" }));
    expect(await within(row).findByRole("button", { name: "Mở lại thiệp" })).toBeInTheDocument();
  });
});
