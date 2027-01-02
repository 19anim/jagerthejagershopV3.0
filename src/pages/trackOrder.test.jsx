import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TrackOrderPage from "./trackOrder.page";
import AdminOrderStatus from "../components/admin-order-status/admin-order-status.component";
import { LocaleProvider } from "../context/locale.context";
import { UserContext } from "../context/user.context";
import { orderApi } from "../services/order.api";
import { reviewApi } from "../services/review.api";
import { orderCode, orderSteps, paymentText, phoneText } from "../utils/order.utils";

vi.mock("../services/review.api", () => ({ reviewApi: { order: vi.fn() } }));
vi.mock("../services/order.api", () => ({ orderApi: { track: vi.fn(), setStatus: vi.fn() } }));

const KEY = "abcdefghij_-1234";
const order = {
  code: "ABC123", status: "CREATED", createdAt: "2027-01-18T03:30:00Z", history: [], items: [{ item: { _id: "p1", name: "Jagermeister Original 700ml", vol: "700ml", image: "" }, quantity: 2 }],
  total: "882.000", paymentMethod: "TO_ARRANGE", receipentName: "An", phone: "090****001", ward: "Phường Bến Thành", city: "TP. Hồ Chí Minh",
  shippingFee: 22000, shippingPending: false, shippingMethod: "GRAB_4H", carrierCode: null, voucherCode: null, voucherDiscount: 0,
};
const open = (state, user = { isLoggedIn: false }) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: `/vi/order/${KEY}`, state }]}>
      <LocaleProvider><UserContext.Provider value={user}><Routes><Route path="/:locale/order/:key" element={<TrackOrderPage />} /></Routes></UserContext.Provider></LocaleProvider>
    </MemoryRouter>
  );
const steps = () => screen.getAllByRole("listitem").filter((one) => one.closest("ol")).map((one) => one.textContent.replace(/\d.*$/, ""));

describe("order steps", () => {
  const names = (some) => orderSteps({ ...order, ...some }).map(({ name, isDone }) => `${name}${isDone ? "" : "?"}`);
  it("shows what is done and what comes", () => {
    expect(names({ status: [{ statusName: "CONFIRMED" }] })).toEqual(["CREATED", "CONFIRMED", "PAID?", "SHIPPING?", "COMPLETED?"]);
  });
  it("does not claim a payment that the shop never noted", () => {
    expect(names({ status: "SHIPPING" })).toEqual(["CREATED", "CONFIRMED", "SHIPPING", "COMPLETED?"]);
    expect(names({ status: "SHIPPING", history: [{ status: "PAID", at: 1 }] })).toContain("PAID");
  });
  it("ends a cancelled order where it stopped", () => {
    expect(names({ status: "CANCELLED", history: [{ status: "CONFIRMED", at: 1 }, { status: "CANCELLED", at: 2 }] })).toEqual(["CREATED", "CONFIRMED", "CANCELLED"]);
  });
  it("reads orders as the account pages get them", () => {
    expect(orderCode({ _id: "64b000000000000000abc123" })).toBe("ABC123");
    expect([900000001, 84900000001, undefined].map(phoneText)).toEqual(["0900000001", "84900000001", ""]);
    expect(paymentText("OLD", (key) => key)).toBe("OLD");
  });
});

describe("TrackOrderPage", () => {
  beforeEach(() => {
    orderApi.track.mockReset().mockResolvedValue(order);
    orderApi.setStatus.mockReset();
  });

  it("gives the link of the card of a gift, and not the giver's number as the receiver's", async () => {
    orderApi.track.mockResolvedValue({ ...order, gift: { key: "ABCDEFGHIJ_-1234", to: "Dì Bảy", from: "Tuấn", wish: "Mạnh giỏi", design: "mai" } });
    open({ isNew: true });
    expect(await screen.findByLabelText("Link thiệp", {}, { timeout: 10000 })).toHaveValue(`${window.location.origin}/vi/thiep/ABCDEFGHIJ_-1234`);
    expect(screen.getByRole("link", { name: "Gửi thiệp" })).toHaveAttribute("href", "#thiep");
    expect(screen.queryByText("090****001")).toBeNull();
  }, 15000);

  it("thanks the buyer after ordering and gives the link", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { writeText } }));
    open({ isNew: true });
    expect(await screen.findByRole("heading", { name: "Shop đã nhận đơn của bạn" })).toBeInTheDocument();
    expect(orderApi.track).toHaveBeenCalledWith(KEY);
    expect(screen.getByText(/gọi số 090\*\*\*\*001/)).toBeInTheDocument();
    expect(steps()[0]).toMatch(/^Chờ xác nhận/);
    fireEvent.click(screen.getByRole("button", { name: "Chép link" }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/vi/order/${KEY}`);
    expect(await screen.findByRole("button", { name: "Đã chép" })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("shows the shop's next step when the buyer comes back to the page", async () => {
    open();
    expect(await screen.findByRole("heading", { name: "Theo dõi đơn hàng" })).toBeInTheDocument();
    orderApi.track.mockResolvedValue({ ...order, status: "SHIPPING", shippingMethod: "GHN", carrierCode: "GYA123", history: [{ status: "SHIPPING", at: "2027-01-18T05:00:00Z" }] });
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(await screen.findByText(/đã gửi hàng qua GHN/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem trên GHN" })).toHaveAttribute("href", expect.stringContaining("order_code=GYA123"));
    orderApi.track.mockImplementation(() => Promise.reject(new Error("offline")));
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(await screen.findByText(/Trang sẽ tự thử lại/)).toBeInTheDocument();
    expect(screen.getByText("GYA123")).toBeInTheDocument();
  });

  it("offers the account's orders to a signed-in buyer", async () => {
    open(undefined, { isLoggedIn: true });
    expect(await screen.findByRole("link", { name: "Đơn hàng của tôi" })).toHaveAttribute("href", "/vi/user/orders");
  });

  it("offers reviews and buying again only when the order is over", async () => {
    reviewApi.order.mockReset().mockResolvedValue({ isDelivered: true, items: [{ product: order.items[0].item, review: null }] });
    open();
    await screen.findByRole("heading", { name: "Theo dõi đơn hàng" });
    expect(screen.queryByRole("button", { name: "Mua lại" })).toBeNull();
    expect(reviewApi.order).not.toHaveBeenCalled();
    orderApi.track.mockResolvedValue({ ...order, status: "COMPLETED" });
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(await screen.findByRole("button", { name: "Mua lại" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Bạn thấy hàng thế nào?" })).toBeInTheDocument();
    expect(reviewApi.order).toHaveBeenCalledWith({ trackingKey: KEY });
  });

  it("does not ask the shop itself for a review", async () => {
    reviewApi.order.mockReset();
    orderApi.track.mockResolvedValue({ ...order, status: "COMPLETED" });
    open(undefined, { isLoggedIn: true, isAdmin: true });
    expect(await screen.findByRole("button", { name: "Mua lại" })).toBeInTheDocument();
    expect(reviewApi.order).not.toHaveBeenCalled();
  });

  it("says when there is no such order", async () => {
    orderApi.track.mockImplementation(() => Promise.reject({ response: { status: 404 } }));
    open();
    expect(await screen.findByRole("heading", { name: "Không tìm thấy đơn hàng này" })).toBeInTheDocument();
  });
});

describe("AdminOrderStatus", () => {
  const show = (some, onStatusUpdated = vi.fn()) => {
    render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><AdminOrderStatus order={{ _id: "o1", status: [{ statusName: "PAID" }], shippingMethod: "GHN", ...some }} onStatusUpdated={onStatusUpdated} /></LocaleProvider></MemoryRouter>);
    return onStatusUpdated;
  };
  const pick = (value) => fireEvent.change(screen.getByRole("combobox"), { target: { value } });
  const save = () => fireEvent.click(screen.getByRole("button"));

  it("sends the status with the parcel number", async () => {
    orderApi.setStatus.mockReset().mockResolvedValue({ _id: "o1" });
    const onStatusUpdated = show();
    pick("SHIPPING");
    fireEvent.change(screen.getByLabelText("Mã vận đơn GHN"), { target: { value: " gya123 " } });
    save();
    await waitFor(() => expect(onStatusUpdated).toHaveBeenCalledWith({ _id: "o1" }));
    expect(orderApi.setStatus).toHaveBeenCalledWith("o1", { statusName: "SHIPPING", carrierCode: "gya123" });
  });

  it("asks before cancelling, and leaves a cancelled order alone", () => {
    orderApi.setStatus.mockReset();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    show();
    pick("CANCELLED");
    save();
    expect(confirm).toHaveBeenCalled();
    expect(orderApi.setStatus).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it("has nothing to change on a cancelled order", () => {
    show({ status: [{ statusName: "CANCELLED" }] });
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("Đã hủy")).toBeInTheDocument();
  });
});
