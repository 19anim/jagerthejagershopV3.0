import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CardPage from "./card.page";
import AgeGate from "../components/age-gate/age-gate.component";
import { LocaleProvider } from "../context/locale.context";
import { cardApi } from "../services/card.api";
import { startMusic, stopMusic } from "../utils/card/sound";

vi.mock("../services/card.api", () => ({ cardApi: { open: vi.fn(), report: vi.fn() } }));
vi.mock("../utils/card/sound", () => ({ startMusic: vi.fn(), stopMusic: vi.fn() }));
vi.mock("../utils/lion/sound", () => ({ playLion: vi.fn() }));

const KEY = "abcdefghij_-1234";
const card = { to: "Dì Bảy", from: "Tuấn <b>&</b> Ngọc", wish: "Mạnh giỏi nghen dì.\n<img src=x onerror=alert(1)>", design: "song", year: 2027 };
const open = (locale = "vi") => render(
  <MemoryRouter initialEntries={[`/${locale}/thiep/${KEY}`]}>
    <LocaleProvider><AgeGate /><Routes><Route path="/:locale/thiep/:key" element={<CardPage />} /><Route path="/:locale" element={<p>the shop</p>} /></Routes></LocaleProvider>
  </MemoryRouter>
);
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

describe("CardPage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    cardApi.open.mockReset().mockResolvedValue(card);
  });

  it("is a closed envelope first, and shows the wish after a touch", async () => {
    open();
    const envelope = await screen.findByRole("button", { name: "Mở thiệp gửi Dì Bảy" });
    expect(cardApi.open).toHaveBeenCalledWith(KEY);
    expect(screen.queryByRole("article")).toBeNull();
    expect(startMusic).not.toHaveBeenCalled();
    fireEvent.click(envelope);
    const sheet = screen.getByRole("article", { name: "Thiệp Tết" });
    expect(text(sheet)).toContain("Gửi Dì Bảy");
    expect(text(sheet)).toContain("Xuân Đinh Mùi 2027");
    expect(startMusic).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(sheet);
  });

  it("shows what people wrote as plain text", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: /Mở thiệp/ }));
    const sheet = screen.getByRole("article");
    expect(text(sheet)).toContain("Tuấn <b>&</b> Ngọc");
    expect(text(sheet)).toContain("<img src=x onerror=alert(1)>");
    expect(sheet.querySelector("b")).toBeNull();
    expect([...sheet.querySelectorAll("img")].map((image) => image.className)).toEqual(["card-paper"]);
  });

  it("can be closed and opened again, and made silent", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: /Mở thiệp/ }));
    fireEvent.click(screen.getByRole("button", { name: "Xem lại" }));
    expect(screen.queryByRole("article")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tắt âm thanh" }));
    expect(localStorage.getItem("game_muted")).toBe("1");
    expect(stopMusic).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Bật âm thanh" })).toBeInTheDocument();
  });

  it("is kept from search engines and asks nobody's age, until its reader goes to the shop", async () => {
    open("en");
    fireEvent.click(await screen.findByRole("button", { name: "Open the card for Dì Bảy" }));
    await waitFor(() => expect(document.querySelector("meta[name=robots]")?.content).toContain("noindex"));
    expect(document.title).toContain("You have a Tết card");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText(/aged 18/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Visit JagerTheJager Shop" }));
    expect(screen.getByText("the shop")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("opens with a design that this site does not know", async () => {
    cardApi.open.mockResolvedValue({ ...card, design: "later" });
    open();
    expect(await screen.findByRole("button", { name: /Mở thiệp/ })).toBeInTheDocument();
  });

  it("says so when there is no such card, and offers another try when the server does not answer", async () => {
    cardApi.open.mockRejectedValueOnce({ response: { status: 404 } });
    const { unmount } = open();
    expect(await screen.findByText("Không tìm thấy tấm thiệp này")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Thử lại" })).toBeNull();
    unmount();
    cardApi.open.mockRejectedValueOnce(new Error("offline"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Mở thiệp/ })).toBeInTheDocument());
    await act(async () => {});
  });

  it("can be reported when it came without an order", async () => {
    const { unmount } = open();
    fireEvent.click(await screen.findByRole("button", { name: /Mở thiệp/ }));
    expect(screen.queryByRole("button", { name: "Báo thiệp xấu" })).toBeNull();
    unmount();
    cardApi.open.mockResolvedValue({ ...card, isFree: true });
    cardApi.report.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ ok: true });
    open();
    fireEvent.click(await screen.findByRole("button", { name: /Mở thiệp/ }));
    fireEvent.click(screen.getByRole("button", { name: "Báo thiệp xấu" }));
    expect(cardApi.report).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Báo cho shop" }));
    expect(await screen.findByText(/Chưa báo được/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Báo cho shop" }));
    expect(await screen.findByText("Shop đã nhận, cảm ơn bạn.")).toBeInTheDocument();
    expect(cardApi.report).toHaveBeenLastCalledWith(KEY);
  });
});
