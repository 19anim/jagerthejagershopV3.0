import axios from "axios";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CartDropdown from "../cart-dropdown/cart-dropdown.component";
import CartCheckoutPage from "../../pages/cartCheckout.page";
import { CartProvider } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";

vi.mock("axios");
vi.mock("../../services/game.api", () => ({ gameApi: { vouchersForCart: async () => [], config: async () => ({}) }, errorText: (error, fallback) => error.response?.data?.errorMessage || fallback }));
vi.mock("../../hooks/useShopMode.hook", () => ({ SHOP_MODE: { THREE_D: "3d" }, useShopMode: () => ({ mode: "classic" }) }));

const big = { _id: "p700", name: "Jagermeister Original 700ml", vol: "700ml", priceInInteger: 430000, stock: 9 };
const small = { _id: "p20", name: "Jagermeister Original 20ml", vol: "20ml", priceInInteger: 60000, stock: 9 };
const combo = { _id: "k1", name: "Quà biếu", price: 500000 };
const offer = { kind: "COMBO", ref: "k1", name: "Quà biếu", count: 1, saving: 50000 };
const nothing = { offers: [], discount: 0, suggestion: null };

// Like the server: one big and two small bottles are the combo; the big one alone nearly is.
const priceOf = (items) => {
  const count = (id) => items.find(({ _id }) => _id === id)?.quantity || 0;
  if (count("p700") && count("p20") >= 2) return { ...nothing, offers: [offer], discount: 50000 };
  return count("p700") ? { ...nothing, suggestion: { combo, missing: [{ product: small, quantity: 2 }], saving: 50000 } } : nothing;
};
let answerPrice;
const userInfor = { receipentName: "Khách", phoneNumber: "0900000001", address: "12 Lê Lợi", ward: "Phường Bến Thành", district: "" };
const open = (...items) => {
  localStorage.setItem("cart_items", JSON.stringify(items));
  return render(
    <MemoryRouter initialEntries={["/vi/cartCheckout"]}>
      <LocaleProvider>
        <UserContext.Provider value={{ userInfor, isLoggedIn: false, setUserInfor: () => {}, updateUserInfor: () => {} }}>
          <CartProvider>
            <CartDropdown />
            <Routes><Route path="/vi/cartCheckout/*" element={<CartCheckoutPage />} /><Route path="/vi/order/:key" element={<p>ordered</p>} /></Routes>
          </CartProvider>
        </UserContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
};
const drawer = () => within(document.querySelector("aside[aria-label='Giỏ hàng']"));
const total = () => screen.getAllByText("Tổng cộng").find((one) => !one.closest("aside[aria-label]")).closest("div").textContent;
const sent = () => axios.post.mock.calls.find(([url]) => url.includes("placeOrder"))?.[1].order;
const placeOrder = () => screen.getByRole("button", { name: "Tiến hành đặt hàng" });

describe("combos in the cart and at checkout", () => {
  beforeEach(() => {
    answerPrice = async (items) => ({ data: priceOf(items) });
    axios.get.mockReset().mockImplementation(async (url) => ({ data: url.includes("delivery") ? { wards: [] } : url.includes("p700") ? big : small }));
    axios.post.mockReset().mockImplementation(async (url, body) => {
      if (url.includes("/offers/price")) return answerPrice(body.items);
      return url.includes("estimate") ? { data: { deliveryPrice: 32000, isPending: false, quote: "signed" } } : { status: 200, data: { _id: "o1", trackingKey: "key1" } };
    });
  });

  it("takes the combo off and orders at that total", async () => {
    open({ ...big, quantity: 1 }, { ...small, quantity: 2 });
    await waitFor(() => expect(total()).toContain("532.000"));
    expect(screen.getAllByText("Combo Quà biếu")).toHaveLength(2); // in the drawer and at checkout
    expect(drawer().getByText("500.000 VNĐ")).toBeInTheDocument();
    fireEvent.click(placeOrder());
    await waitFor(() => expect(sent()).toBeTruthy());
    expect(sent().total.replace(/\D/g, "")).toBe("532000");
  });

  it("suggests what completes a combo, and adds it with one click", async () => {
    open({ ...big, quantity: 1 });
    const words = "Thêm 2 Thuốc ho con hươu 20ml là đủ Combo Quà biếu, rẻ hơn 50.000 VNĐ.";
    expect(await drawer().findByText(words)).toBeInTheDocument();
    fireEvent.click(drawer().getByRole("button", { name: "Thêm vào giỏ" }));
    await waitFor(() => expect(total()).toContain("532.000"));
    expect(screen.queryByText(words)).toBeNull();
    expect(JSON.parse(localStorage.getItem("cart_items")).map(({ _id, quantity }) => [_id, quantity])).toEqual([["p700", 1], ["p20", 2]]);
  });

  it("does not order before the price is known", async () => {
    let answer;
    answerPrice = () => new Promise((resolve) => (answer = resolve));
    open({ ...big, quantity: 1 }, { ...small, quantity: 2 });
    expect(await screen.findByText("Đang tính giá...")).toBeInTheDocument();
    expect(placeOrder()).toBeDisabled();
    await act(async () => answer({ data: priceOf([{ _id: "p700", quantity: 1 }, { _id: "p20", quantity: 2 }]) }));
    await waitFor(() => expect(placeOrder()).toBeEnabled());
    expect(total()).toContain("532.000");
  });

  it("looks as before without combos, or with a server that does not know them", async () => {
    const answers = [async () => ({ data: nothing }), () => Promise.reject(new Error("404")), async () => ({ data: "<html>" })];
    for (const answer of answers) {
      answerPrice = answer;
      const { unmount } = open({ ...big, quantity: 1 });
      await waitFor(() => expect(placeOrder()).toBeEnabled());
      expect(total()).toContain("462.000");
      expect(screen.queryByText(/combo/i)).toBeNull();
      unmount();
    }
  });

  it("asks for the price again after the shop refused the total", async () => {
    answerPrice = async () => ({ data: nothing });
    open({ ...big, quantity: 1 }, { ...small, quantity: 2 });
    await waitFor(() => expect(total()).toContain("582.000"));
    const usual = axios.post.getMockImplementation();
    axios.post.mockImplementation(async (url, body) => (url.includes("placeOrder") ? Promise.reject({ response: { status: 409, data: { errorMessage: "Giá đã đổi." } } }) : usual(url, body)));
    answerPrice = async (items) => ({ data: priceOf(items) });
    fireEvent.click(placeOrder());
    expect(await screen.findByText("Giá đã đổi.")).toBeInTheDocument();
    await waitFor(() => expect(total()).toContain("532.000"));
  });
});
