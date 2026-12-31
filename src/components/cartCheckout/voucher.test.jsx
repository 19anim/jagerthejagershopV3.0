import { useState } from "react";
import axios from "axios";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EstimatedTransferFee from "./estimatedTransferFee.component";
import OrderSummary from "./orderSummary.component";
import PlaceOrder from "../placeOrder/placeOrder.component";
import { CartProvider } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { gameApi } from "../../services/game.api";

vi.mock("axios");
vi.mock("../../services/game.api", () => ({ gameApi: { vouchersForCart: vi.fn() } }));
vi.mock("../../hooks/useShopMode.hook", () => ({ SHOP_MODE: { THREE_D: "3d" }, useShopMode: () => ({ mode: "classic" }) }));

const item = { _id: "p1", name: "Chai nhỏ", priceInInteger: 60000, stock: 9, quantity: 2 };
const ship = { _id: "v1", code: "HUOU-SHIP22", type: "SHIPPING", amount: 20000, minOrder: 0, categories: [] };
const userInfor = { receipentName: "Khách", phoneNumber: "0900000001", address: "12 Lê Lợi", ward: "", district: "" };
let setWard;
const updateUserInfor = vi.fn();
const Shop = ({ isLoggedIn }) => {
  const [infor, setUserInfor] = useState(userInfor);
  setWard = (ward) => act(() => setUserInfor({ ...infor, ward }));
  return (
    <UserContext.Provider value={{ userInfor: infor, isLoggedIn, setUserInfor, updateUserInfor }}>
      <CartProvider><EstimatedTransferFee /><OrderSummary /><PlaceOrder /></CartProvider>
    </UserContext.Provider>
  );
};

const open = (isLoggedIn = true) =>
  render(
    <MemoryRouter initialEntries={["/vi/cartCheckout"]}>
      <LocaleProvider>
        <Shop isLoggedIn={isLoggedIn} />
      </LocaleProvider>
    </MemoryRouter>
  );
const estimate = () => setWard("Phường Bến Thành");
const total = () => screen.getAllByText("Tổng cộng")[0].closest("div").textContent;
const sent = () => axios.post.mock.calls.find(([url]) => url.includes("placeOrder"))[1].order;
const placeOrder = () => fireEvent.click(screen.getAllByRole("button", { name: "Đặt hàng" }).at(-1));

describe("discount codes at checkout", () => {
  let isFar;
  beforeEach(() => {
    isFar = false;
    updateUserInfor.mockReset();
    localStorage.setItem("cart_items", JSON.stringify([item]));
    axios.get.mockReset().mockImplementation(async (url) => ({ data: url.includes("delivery") ? { wards: [] } : { ...item, quantity: undefined } }));
    axios.post.mockReset().mockImplementation(async (url) => (url.includes("estimate") ? { data: { deliveryPrice: isFar ? 0 : 32000, isPending: isFar, quote: "signed" } } : { status: 200, data: { _id: "o1" } }));
    // Like the server: nothing to take off before the fee is known.
    gameApi.vouchersForCart.mockReset().mockImplementation(async (_items, fee) => [{ ...ship, discount: Math.min(20000, fee) }]);
  });

  it("uses the best code once the fee is known and sends what the buyer saw", async () => {
    open();
    expect(await screen.findByText("HUOU-SHIP22")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /HUOU-SHIP22/ })).toBeDisabled();
    estimate();
    await waitFor(() => expect(total()).toContain("132.000"));
    placeOrder();
    await waitFor(() => expect(axios.post).toHaveBeenCalledWith(expect.stringContaining("placeOrder"), expect.anything(), expect.anything()));
    expect(sent()).toMatchObject({ voucherId: "v1", deliveryQuote: "signed" });
    expect(sent().total.replace(/\D/g, "")).toBe("132000");
    await waitFor(() => expect(updateUserInfor).toHaveBeenCalledWith(expect.objectContaining({ ward: "Phường Bến Thành" }), false));
  });

  it("lets the buyer keep the code for later", async () => {
    open();
    estimate();
    await waitFor(() => expect(total()).toContain("132.000"));
    fireEvent.click(screen.getByRole("radio", { name: "Không dùng mã" }));
    expect(total()).toContain("152.000");
    placeOrder();
    await waitFor(() => expect(axios.post.mock.calls.some(([url]) => url.includes("placeOrder"))).toBe(true));
    expect(sent().voucherId).toBeUndefined();
  });

  it("asks for the fee again when the ward changes", async () => {
    open();
    estimate();
    await waitFor(() => expect(total()).toContain("132.000"));
    fireEvent.change(document.querySelector("input[name=address]"), { target: { name: "address", value: "1 Nguyễn Huệ" } });
    expect(total()).toContain("132.000"); // the fee is for the ward
    setWard("");
    expect(total()).toContain("120.000");
    expect(screen.getByText("Chọn phường / xã nhận hàng để biết phí giao.")).toBeInTheDocument();
  });

  it("keeps a shipping code for later when the shop still has to tell the fee", async () => {
    isFar = true;
    open();
    estimate();
    expect(await screen.findByText(/bạn để dành cho đơn sau/)).toBeInTheDocument();
    placeOrder();
    await waitFor(() => expect(axios.post.mock.calls.some(([url]) => url.includes("placeOrder"))).toBe(true));
    expect(sent()).toMatchObject({ deliveryQuote: "signed", total: expect.stringMatching(/^120\D000$/) });
    expect(sent().voucherId).toBeUndefined();
  });

  it("does not ask for codes for a guest", async () => {
    open(false);
    estimate();
    await waitFor(() => expect(total()).toContain("152.000"));
    expect(gameApi.vouchersForCart).not.toHaveBeenCalled();
  });
});
