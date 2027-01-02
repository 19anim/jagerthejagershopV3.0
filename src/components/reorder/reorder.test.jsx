import { fireEvent, render, screen } from "@testing-library/react";
import axios from "axios";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ReorderButton from "./reorder-button.component";
import ReorderNote from "./reorder-note.component";
import { CartContext } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import { canReorder, planReorder } from "../../utils/reorder";

vi.mock("axios");

const product = (id, some) => ({ _id: id, name: `Chai ${id}`, vol: "", priceInInteger: 100000, stock: 10, ...some });
const shop = [product("a"), product("b", { stock: 2 }), product("c", { stock: 0 }), product("d", { priceInInteger: 120000 })];
const kinds = ({ lines }) => lines.map(({ kind, quantity }) => `${kind} ${quantity}`);

describe("planReorder", () => {
  it("takes what is there today, at today's price", () => {
    const plan = planReorder([{ item: "a", quantity: 3, price: 90000 }, { item: { _id: "b", name: "Chai b" }, quantity: 5 }, { item: "c", quantity: 1 }, { item: "gone", quantity: 1 }, { item: null, quantity: 1 }], shop, []);
    expect(kinds(plan)).toEqual(["added 3", "fewer 2", "soldOut 0", "gone 0", "gone 0"]);
    expect(plan.cartItems.map(({ _id, quantity, priceInInteger }) => [_id, quantity, priceInInteger])).toEqual([["a", 3, 100000], ["b", 2, 100000]]);
    expect(plan.lines[0]).toMatchObject({ priceBefore: 90000, priceNow: 100000 });
    expect(plan.lines[1].priceBefore).toBeNull();
  });

  it("leaves the rest of the cart alone, and pressing twice changes nothing", () => {
    const cart = [product("d", { quantity: 1 }), product("a", { quantity: 4 })];
    const once = planReorder([{ item: "a", quantity: 2 }, { item: "b", quantity: 1 }], shop, cart);
    expect(once.cartItems.map(({ _id, quantity }) => [_id, quantity])).toEqual([["d", 1], ["a", 4], ["b", 1]]);
    expect(planReorder([{ item: "a", quantity: 2 }, { item: "b", quantity: 1 }], shop, once.cartItems).cartItems).toEqual(once.cartItems);
    expect(cart[1].quantity).toBe(4);
  });

  it("is offered once an order is over", () => {
    expect(["CREATED", "CONFIRMED", "PAID", "SHIPPING", "COMPLETED", "CANCELLED"].filter(canReorder)).toEqual(["COMPLETED", "CANCELLED"]);
  });
});

describe("Mua lại", () => {
  const Cart = () => <ReorderNote lines={useLocation().state.reorder} />;
  const setCartItems = vi.fn();
  const open = (items) =>
    render(
      <MemoryRouter initialEntries={["/vi/order/x"]}>
        <LocaleProvider>
          <CartContext.Provider value={{ cartItems: [], setCartItems }}>
            <Routes><Route path="/vi/order/x" element={<ReorderButton items={items} />} /><Route path="/vi/cartCheckout" element={<Cart />} /></Routes>
          </CartContext.Provider>
        </LocaleProvider>
      </MemoryRouter>
    );
  const press = () => fireEvent.click(screen.getByRole("button", { name: "Mua lại" }));
  beforeEach(() => {
    setCartItems.mockReset();
    axios.get.mockReset().mockResolvedValue({ data: shop });
  });

  it("goes to the cart and names everything that changed", async () => {
    open([{ item: "a", quantity: 1, price: 100000 }, { item: "b", quantity: 5, price: 110000 }, { item: "c", quantity: 1, price: 1 }, { item: "d", quantity: 1, price: 100000 }, { item: null, quantity: 1 }]);
    press();
    expect(await screen.findByText("Đã bỏ lại 3/5 món của đơn cũ vào giỏ.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((one) => one.textContent)).toEqual([
      "Chai b: chỉ còn 2, đơn cũ lấy 5.", "Chai b: giá giảm từ 110.000 VNĐ còn 100.000 VNĐ.", "Chai c: đang hết hàng.",
      "Chai d: giá tăng từ 100.000 VNĐ lên 120.000 VNĐ.", "Một món: shop không còn bán.",
    ]);
    expect(setCartItems.mock.calls[0][0].map(({ _id }) => _id)).toEqual(["a", "b", "d"]);
  });

  it("says when nothing changed, and does not claim it for orders without old prices", async () => {
    open([{ item: "a", quantity: 1, price: 100000 }]);
    press();
    expect(await screen.findByText("Hàng còn đủ, giá như đơn cũ.")).toBeInTheDocument();
  });
  it("only speaks of today's prices for an older order", async () => {
    open([{ item: "a", quantity: 1 }]);
    press();
    expect(await screen.findByText("Giỏ tính theo giá hôm nay.")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("stays where it is when everything is sold out or the shop does not answer", async () => {
    open([{ item: "c", quantity: 1 }]);
    press();
    expect(await screen.findByRole("alert")).toHaveTextContent("đang hết hàng");
    axios.get.mockImplementation(() => Promise.reject(new Error("offline")));
    press();
    expect(await screen.findByText(/bạn thử lại nhé/)).toBeInTheDocument();
    expect(setCartItems).not.toHaveBeenCalled();
  });
});
