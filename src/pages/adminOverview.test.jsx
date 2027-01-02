import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminProtectedRoutes from "../components/adminProtectedRoutes/adminProtectedRoutes.component";
import { LocaleProvider } from "../context/locale.context";
import { UserContext } from "../context/user.context";
import { overviewApi } from "../services/overview.api";
import { money, monthsBetween, niceTop } from "../utils/overview/format";

vi.mock("../services/overview.api", () => ({ overviewApi: { get: vi.fn() } }));

const NOW = "2027-01-02T07:05:00.000Z"; // 14:05 in Vietnam
const none = { orders: 0, money: 0 };
const nothing = { orders: 0, money: 0, average: null, cancelled: none, completed: none };
const gameRow = { given: 0, used: 0, money: 0, discount: 0 };
const empty = {
  now: NOW, period: { key: "7d", isOpen: true }, thisMonth: "2027-01", firstMonth: "2026-11",
  todo: { count: 0, urgent: 0, orders: [], old: { count: 0, orders: [] }, stock: [] },
  sales: {
    ...nothing, shipping: 0, before: nothing, days: [{ day: "2027-01-01", ...none }, { day: "2027-01-02", ...none }],
    products: { top: [], rest: { products: 0, quantity: 0 } }, areas: [], methods: [], missing: { total: 0, fee: 0, method: 0 },
  },
  game: { all: gameRow, games: ["lion", "night", "runner"].map((game) => ({ game, ...gameRow, players: game === "runner" ? null : 0 })), rewards: [], waiting: 0 },
};
const order = (id, more) => ({
  id, code: id.toUpperCase(), status: "CREATED", createdAt: "2027-01-02T04:05:00.000Z", since: "2027-01-02T04:05:00.000Z", dueAt: null, reasons: ["CALL"], isUrgent: false,
  money: 430000, isFeeMissing: false, pieces: 2, area: { kind: "PLACE", name: "Quận 1" }, method: "GRAB", ...more,
});
const rich = {
  ...empty,
  todo: {
    count: 4, urgent: 2,
    orders: [
      order("aaa111", { reasons: ["SLOW", "CALL"], dueAt: "2027-01-02T07:30:00.000Z", isUrgent: true }),
      order("bbb222", { reasons: ["STUCK"], status: "SHIPPING", since: null, money: null, area: { kind: "TELEGRAM" } }),
      order("ccc333", { reasons: ["FEE"], status: "CONFIRMED" }),
      order("ddd444", { reasons: ["SLOW"], status: "SHIPPING", dueAt: "2027-01-02T05:05:00.000Z" }),
    ],
    old: { count: 2, orders: [order("eee555", { createdAt: "2024-04-01T02:00:00.000Z" })] },
    stock: [{ id: "p1", name: "Chai 1 lít", stock: 0 }, { id: "p2", name: "Chai 200ml", stock: 8 }],
  },
  sales: {
    orders: 3, money: 1290000, average: 430000, cancelled: { orders: 1, money: 500000 }, completed: { orders: 2, money: 860000 }, shipping: 96000,
    before: { orders: 5, money: 2000000, average: 400000, cancelled: none, completed: none },
    days: [{ day: "2027-01-01", orders: 1, money: 430000 }, { day: "2027-01-02", orders: 2, money: 860000 }],
    products: { top: [{ id: "p1", name: "Chai 1 lít", quantity: 4 }, { id: "p9", name: null, quantity: 1 }], rest: { products: 3, quantity: 5 } },
    areas: [{ kind: "PLACE", name: "Quận 1", orders: 2, money: 860000 }, { kind: "TELEGRAM", orders: 1, money: 430000 }],
    methods: [{ method: "GRAB", orders: 2, money: 860000 }, { method: "UNKNOWN", orders: 1, money: 430000 }],
    missing: { total: 0, fee: 1, method: 2 },
  },
  game: {
    all: { given: 5, used: 2, money: 900000, discount: 70000 }, waiting: 3,
    games: [{ game: "lion", given: 4, used: 2, money: 900000, discount: 70000, players: 6 }, { game: "night", ...gameRow, players: 0 }, { game: "runner", ...gameRow, players: null }, { game: null, ...gameRow, given: 1, players: null }],
    rewards: [{ type: "SHIPPING", amount: 20000, percent: 0, maxDiscount: 0, given: 3, used: 1, money: 400000, discount: 20000 }, { type: "BILL", amount: 0, percent: 10, maxDiscount: 100000, given: 2, used: 1, money: 500000, discount: 50000 }],
  },
};

const open = async (path = "/admin", user = { isAdmin: true, isAuthLoading: false }) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <LocaleProvider>
        <UserContext.Provider value={user}>
          <Routes><Route path="/admin/*" element={<AdminProtectedRoutes />} /><Route path="*" element={<p>outside</p>} /></Routes>
        </UserContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
  if (user.isAdmin) await screen.findByRole("heading", { level: 1, name: "Tổng quan" }, { timeout: 5000 });
};

describe("AdminOverviewPage", () => {
  beforeEach(() => {
    localStorage.clear();
    overviewApi.get.mockReset().mockResolvedValue(rich);
  });
  afterEach(() => vi.useRealTimers());

  it("is the first admin page, and nobody else asks for its numbers", async () => {
    await open("/admin", { isAdmin: false, isAuthLoading: false });
    expect(screen.getByText("outside")).toBeInTheDocument();
    expect(overviewApi.get).not.toHaveBeenCalled();
  });

  it("shows the orders for today and tomorrow first, and nothing of them without any", async () => {
    const slot = { part: "morning", from: 8, until: 12 };
    const due = [
      order("fff666", { when: "LATE", isUrgent: true, status: "CONFIRMED", deliveryDay: { day: "2027-01-01", ...slot } }),
      order("aaa777", { when: "TOMORROW", status: "PAID", deliveryDay: { day: "2027-01-03", ...slot } }),
    ];
    overviewApi.get.mockResolvedValue({ ...rich, todo: { ...rich.todo, due } });
    await open();
    const part = within(await screen.findByRole("region", { name: /^Hẹn giao/ }));
    expect(part.getByRole("link", { name: /Trễ hẹn: Thứ Sáu 1\/1, buổi sáng \(8h đến 12h\).*Gấp/ })).toHaveAttribute("href", "/admin/orders/fff666");
    expect(part.getByRole("link", { name: /Ngày mai: Chủ Nhật 3\/1/ })).toBeInTheDocument();
    cleanup();
    overviewApi.get.mockResolvedValue(rich);
    await open();
    await screen.findByText("Cần làm ngay");
    expect(screen.queryByRole("region", { name: /^Hẹn giao/ })).toBeNull();
  });

  it("says why each order waits and leads to it", async () => {
    await open();
    const first = await screen.findByRole("link", { name: /Giao 4 tiếng, còn 25 phút \(trước 14:30\)\. Chờ gọi khách 3 giờ/ });
    expect(first).toHaveAttribute("href", "/admin/orders/aaa111");
    expect(within(first).getByText("Gấp")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Đang giao, không rõ từ lúc nào.*Đơn\stạo\stừ\sTelegram/ })).toHaveAttribute("href", "/admin/orders/bbb222");
    expect(screen.getByRole("link", { name: /Chưa báo phí giao/ })).toHaveAttribute("href", "/admin/orders/ccc333");
    expect(screen.getByRole("link", { name: /Giao 4 tiếng, trễ 2 giờ \(hẹn 12:05\)/ })).toBeInTheDocument();
    expect(screen.getByText("2 đơn quá 30 ngày chưa đóng")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Chai 1 lít.*Hết hàng/ })).toHaveAttribute("href", "/admin/products/p1/edit");
    expect(screen.getByRole("link", { name: /Chai 200ml.*Còn 8/ })).toHaveAttribute("href", "/admin/products/p2/edit");
  });

  it("shows sales next to the period before, and what the numbers leave out", async () => {
    await open();
    expect(await screen.findByText("1.290.000đ", { selector: ".ov-hero" })).toBeInTheDocument();
    expect(screen.getByText("▼ 710.000đ")).toHaveAttribute("data-mood", "bad");
    expect(screen.getByText(/7 ngày trước đó: 2\.000\.000đ/)).toBeInTheDocument();
    const cancelled = screen.getByText("Đã hủy", { selector: "dt" }).nextElementSibling;
    expect(within(cancelled).getByText("▲ 1")).toHaveAttribute("data-mood", "bad");
    expect(screen.getByText("Sản phẩm đã xóa")).toBeInTheDocument();
    expect(screen.getByText("3 sản phẩm khác")).toBeInTheDocument();
    expect(screen.getByText(/trừ đơn đã hủy/)).toBeInTheDocument();
    expect(screen.getByText(/^1 đơn chưa cộng phí giao/)).toBeInTheDocument();
    expect(screen.getByText(/^2 đơn cũ không ghi cách giao/)).toBeInTheDocument();
    expect(screen.queryByText(/không đọc được tổng tiền/)).toBeNull();
  });

  it("counts combos and quantity prices once an order used one", async () => {
    await open();
    await screen.findByText("1.290.000đ", { selector: ".ov-hero" });
    expect(screen.queryByText("Combo và giá sỉ", { selector: "h3" })).toBeNull();
    cleanup();
    const offers = { orders: 2, money: 900000, discount: 120000, rows: [{ kind: "COMBO", name: "Quà biếu", times: 2, count: 3, discount: 90000 }, { kind: "QUANTITY", name: "Chai 1 lít", times: 1, count: 6, discount: 30000 }] };
    overviewApi.get.mockResolvedValue({ ...rich, sales: { ...rich.sales, offers } });
    await open();
    expect(await screen.findByText("2 đơn có combo hoặc giá theo số lượng, tổng 900.000đ, shop giảm 120.000đ.")).toBeInTheDocument();
    expect(screen.getByText("Combo Quà biếu").closest("li")).toHaveTextContent("3 bộ-90.000đ");
  });

  it("reads the days with the arrow keys", async () => {
    await open();
    const chart = await screen.findByRole("group", { name: /Doanh số từng ngày/ });
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByText("02/01: 860.000đ, 2 đơn")).toBeInTheDocument();
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByText("01/01: 430.000đ, 1 đơn")).toBeInTheDocument();
  });

  it("shows what the codes of each game did", async () => {
    await open();
    expect(await screen.findByText(/shop phát 5 mã\. Có 2 đơn dùng mã, tổng 900\.000đ, shop giảm 70\.000đ/)).toBeInTheDocument();
    const cells = (name) => within(screen.getByRole("row", { name: new RegExp(name) })).getAllByRole("cell").map(({ textContent }) => textContent);
    expect(cells("Lân lên Mai Hoa Thung")).toEqual(["4", "2", "900.000đ", "70.000đ", "6"]);
    expect(cells("Hươu chạy").at(-1)).toBe("Không có bảng");
    expect(cells("Mã cũ, không ghi game")[0]).toBe("1");
    expect(cells("Giảm 10% hóa đơn, tối đa 100.000đ")).toEqual(["2", "1", "500.000đ", "50.000đ"]);
  });

  it("asks for another period or month, and keeps only the last answer", async () => {
    await open();
    await screen.findByText("1.290.000đ", { selector: ".ov-hero" });
    expect(overviewApi.get).toHaveBeenLastCalledWith({ period: "7d" });
    let answerSlowly;
    overviewApi.get.mockImplementationOnce(() => new Promise((resolve) => { answerSlowly = resolve; }));
    fireEvent.click(screen.getByRole("button", { name: "30 ngày" }));
    overviewApi.get.mockResolvedValue({ ...rich, period: { key: "month", month: "2026-12", isOpen: false }, sales: { ...rich.sales, money: 5000000 } });
    fireEvent.change(screen.getByLabelText("Chọn tháng"), { target: { value: "2026-12" } });
    expect(await screen.findByText("5.000.000đ", { selector: ".ov-hero" })).toBeInTheDocument();
    expect(overviewApi.get).toHaveBeenLastCalledWith({ period: "month", month: "2026-12" });
    await act(async () => { answerSlowly(empty); });
    expect(screen.getByText("5.000.000đ", { selector: ".ov-hero" })).toBeInTheDocument();
    expect(screen.getAllByRole("option").map(({ textContent }) => textContent)).toEqual(["Chọn tháng", "Tháng 1/2027", "Tháng 12/2026", "Tháng 11/2026"]);
  });

  it("looks calm when there is nothing yet", async () => {
    overviewApi.get.mockResolvedValue(empty);
    await open();
    expect(await screen.findByText("Không có đơn nào đang chờ bạn.")).toBeInTheDocument();
    expect(screen.getByText("Chưa có đơn nào trong khoảng này.")).toBeInTheDocument();
    expect(screen.getByText(/Chưa có mã nào được phát/)).toBeInTheDocument();
    expect(screen.getByText(/7 ngày trước đó: chưa có đơn/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|null|\{\w+\}/);
  });

  it("offers another try, and keeps the old numbers when an update fails", async () => {
    overviewApi.get.mockRejectedValueOnce(new Error("down"));
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    await screen.findByText("1.290.000đ", { selector: ".ov-hero" });
    overviewApi.get.mockRejectedValueOnce(new Error("down"));
    fireEvent.click(screen.getByRole("button", { name: "Làm mới" }));
    expect(await screen.findByText(/Chưa cập nhật được\. Số liệu bên dưới là lúc 14:05/)).toBeInTheDocument();
    expect(screen.getByText("1.290.000đ", { selector: ".ov-hero" })).toBeInTheDocument();
  });

  it("gets new numbers when the owner comes back to a page left open", async () => {
    await open();
    await screen.findByText("1.290.000đ", { selector: ".ov-hero" });
    const later = Date.now() + 2 * 60000;
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(overviewApi.get).toHaveBeenCalledTimes(1);
    vi.spyOn(Date, "now").mockReturnValue(later);
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    await waitFor(() => expect(overviewApi.get).toHaveBeenCalledTimes(2));
    vi.restoreAllMocks();
  });
});

describe("overview numbers", () => {
  it("finds a round top for the axis", () => {
    expect([0, 430000, 1100000, 2532000, 12500000, 10000000].map(niceTop)).toEqual([0, 500000, 1200000, 3000000, 16000000, 10000000]);
    expect(money(1290000)).toBe("1.290.000đ");
  });
  it("lists the months, newest first", () => {
    expect(monthsBetween("2026-11", "2027-02")).toEqual(["2027-02", "2027-01", "2026-12", "2026-11"]);
    expect(monthsBetween("2027-01", "2027-01")).toEqual(["2027-01"]);
  });
});
