import axios from "axios";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CardShare from "./card-share.component";
import GiftChoice from "./gift-choice.component";
import GiftNote from "./gift-note.component";
import OrderSummary from "../cartCheckout/orderSummary.component";
import OrderItem from "../orderHistory/orderItem.component";
import { CartContext } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { clearGiftDraft, setGiftDraft } from "../../hooks/useGiftDraft.hook";

vi.mock("axios");
vi.mock("../cartCheckout/voucherPicker.component", () => ({ default: () => null }));
vi.mock("../../utils/card/sound", () => ({ startMusic: vi.fn(), stopMusic: vi.fn() }));

const product = { _id: "p1", name: "Original", stock: 5, quantity: 1, priceInInteger: 400000 };
const cart = {
  cartItems: [product], setCartItems: vi.fn(), refreshCartItemsWithProducts: () => 0, setDelivery: vi.fn(), askDeliveryAgain: vi.fn(),
  deliveryPrice: 20000, deliveryQuote: "q", isDeliveryPending: false, subtotal: 400000, voucher: null, total: 420000,
};
const user = { isLoggedIn: false, userInfor: { receipentName: "Dì Bảy", phoneNumber: "0900000001", address: "12 Lê Lợi", ward: "Phường Bến Thành", city: "TP. Hồ Chí Minh" } };
const show = (children) => render(
  <MemoryRouter initialEntries={["/vi/cartCheckout"]}>
    <LocaleProvider><UserContext.Provider value={user}><CartContext.Provider value={cart}>{children}</CartContext.Provider></UserContext.Provider></LocaleProvider>
  </MemoryRouter>
);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const order = () => screen.getByRole("button", { name: "Tiến hành đặt hàng" });
const sent = () => axios.post.mock.calls[0][1].order;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2027-01-10T05:00:00Z") });
  vi.clearAllMocks();
  clearGiftDraft();
  axios.get.mockResolvedValue({ data: product });
  axios.post.mockResolvedValue({ data: { trackingKey: "abcdefghij_-1234" } });
});
afterEach(() => vi.useRealTimers());

describe("buying as a gift", () => {
  it("sends the card with the order and forgets it after", async () => {
    show(<><GiftChoice /><OrderSummary /></>);
    fireEvent.click(screen.getByRole("checkbox", { name: /Mua làm quà Tết/ }));
    await screen.findByLabelText("Thiệp gửi", {}, { timeout: 10000 });
    expect(order()).toBeDisabled();
    expect(screen.getByText("Thiệp chưa có tên người nhận.")).toBeInTheDocument();
    type("Thiệp gửi", "Dì Bảy");
    expect(screen.getByText("Thiệp chưa có tên người tặng.")).toBeInTheDocument();
    type("Người tặng", "Tuấn");
    expect(screen.getByText("Thiệp chưa có lời chúc.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cô chú, dì dượng" }));
    expect(screen.getByLabelText(/^Lời chúc\d/).value).toContain("cầu vừa đủ xài");
    fireEvent.click(screen.getByRole("radio", { name: "Lân mừng xuân" }));
    type(/Số điện thoại của bạn/, "12");
    expect(order()).toBeDisabled();
    type(/Số điện thoại của bạn/, "0912345678");
    fireEvent.click(order());
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(sent().gift).toEqual({ to: "Dì Bảy", from: "Tuấn", wish: expect.stringContaining("bếp lúc nào cũng đỏ lửa"), design: "lan", phone: "0912345678" });
    await waitFor(() => expect(sessionStorage.getItem("gift_draft")).toBeNull());
  }, 20000);

  it("sends an order without a card as before", async () => {
    show(<><GiftChoice /><OrderSummary /></>);
    fireEvent.click(order());
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(sent().gift).toBeUndefined();
    await act(async () => {});
  });

  it("keeps the card when the order could not be sent", async () => {
    axios.post.mockRejectedValue({ response: { status: 409, data: { errorMessage: "Hết hàng" } } });
    setGiftDraft({ isOn: true, to: "Dì Bảy", from: "Tuấn", wish: "Mạnh giỏi", design: "mai", phone: "" });
    show(<OrderSummary />);
    fireEvent.click(order());
    expect(await screen.findByText("Hết hàng")).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem("gift_draft")).to).toBe("Dì Bảy");
  });

  it("is not offered far from Tết, and an old draft is then left out", async () => {
    vi.setSystemTime(Date.parse("2027-07-01T05:00:00Z"));
    setGiftDraft({ isOn: true, to: "", from: "", wish: "", design: "mai", phone: "" });
    show(<><GiftChoice /><OrderSummary /></>);
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.click(order());
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(sent().gift).toBeUndefined();
    await act(async () => {});
  });

  it("lets the buyer open the card first, and come back with Escape", async () => {
    setGiftDraft({ isOn: true, to: "Dì Bảy", from: "Tuấn", wish: "Mạnh giỏi", design: "mai", phone: "" });
    show(<GiftChoice />);
    fireEvent.click(await screen.findByRole("button", { name: "Mở thử thiệp" }));
    fireEvent.click(screen.getByRole("button", { name: "Mở thiệp gửi Dì Bảy" }));
    expect(screen.getByRole("article")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Ghé/ })).toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("after ordering", () => {
  const gift = { key: "ABCDEFGHIJ_-1234", to: "Dì Bảy", from: "Tuấn", wish: "Mạnh giỏi", design: "mai" };
  it("gives the link of the card, to copy", async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.assign(navigator, { clipboard: { writeText } });
    show(<CardShare gift={gift} />);
    const link = `${window.location.origin}/vi/thiep/${gift.key}`;
    expect(screen.getByLabelText("Link thiệp")).toHaveValue(link);
    expect(screen.getByRole("link", { name: "Xem thiệp" })).toHaveAttribute("href", `/vi/thiep/${gift.key}`);
    expect(screen.queryByRole("button", { name: "Gửi thiệp" })).toBeNull(); // this browser cannot share
    fireEvent.click(screen.getByRole("button", { name: "Chép link" }));
    expect(await screen.findByRole("button", { name: "Đã chép" })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(link);
  });

  it("tells the shop that it is a gift, and whom to call", () => {
    show(<><GiftNote gift={{ ...gift, wish: "<b>Mạnh</b> giỏi", phone: "0912345678" }} /><OrderItem orderItem={{ _id: "64b000000000000000abc123", items: [], total: 1000, status: "CREATED", gift }} /></>);
    expect(screen.getByText("Đơn này là quà tặng")).toBeInTheDocument();
    expect(screen.getByText("<b>Mạnh</b> giỏi")).toBeInTheDocument();
    expect(screen.getByText("0912345678")).toBeInTheDocument();
    expect(screen.getByText("Quà tặng")).toBeInTheDocument();
  });

  it("shows an order that is no gift as before", () => {
    show(<OrderItem orderItem={{ _id: "64b000000000000000abc123", items: [], total: 1000, status: "CREATED" }} />);
    expect(screen.queryByText("Quà tặng")).toBeNull();
  });
});
