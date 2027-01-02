import axios from "axios";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HomeCombos } from "./combo-list.component";
import ItemDetail from "../orderHistory/itemDetail.component";
import ProductDetailPage from "../../pages/productDetail.page";
import { CartContext } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import { forgetCombos } from "../../hooks/useCombos.hook";

vi.mock("axios");
vi.mock("../game/game-invite.component", () => ({ default: () => null }));

const category = { _id: "c1", name: "Jagermeister Original", slug: "goc" };
const big = { _id: "p700", slug: "chai-700", name: "Jagermeister Original 700ml", vol: "700ml", price: "430.000 VNĐ", priceInInteger: 430000, stock: 9, category };
const small = { _id: "p20", slug: "chai-20", name: "Jagermeister Original 20ml", vol: "20ml", price: "60.000 VNĐ", priceInInteger: 60000, stock: 9, category };
const combo = { _id: "k1", name: "Quà biếu", price: 500000, normal: 550000, saving: 50000, items: [{ product: big, quantity: 1 }, { product: small, quantity: 2 }] };
const addItemsToCart = vi.fn();
let combos;
let products;

const open = (page, cartItems = [], url = "/vi") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <LocaleProvider>
        <CartContext.Provider value={{ cartItems, addItemsToCart, addItemToCart: () => {} }}>
          <Routes><Route path="/vi" element={page} /><Route path="/vi/products/:category/:productSlug" element={page} /></Routes>
        </CartContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
const settled = () => waitFor(() => expect(axios.get).toHaveBeenCalled()).then(() => new Promise((resolve) => setTimeout(resolve, 20)));

describe("combos for buyers", () => {
  beforeEach(() => {
    combos = [combo];
    products = [big, small];
    forgetCombos();
    addItemsToCart.mockReset();
    axios.get.mockReset().mockImplementation(async (url) => ({ data: url.includes("/api/offers") ? { combos } : url.includes("ByCategoryId") ? products : products[0] }));
  });

  it("show what is inside, the price and what it saves, and add all of it", async () => {
    open(<HomeCombos />);
    expect(await screen.findByRole("heading", { name: "Combo Quà biếu" })).toBeInTheDocument();
    const card = within(screen.getByRole("article"));
    expect(card.getAllByRole("listitem").map((one) => one.textContent)).toEqual(["1 Thuốc ho con hươu 700ml", "2 Thuốc ho con hươu 20ml"]);
    expect(card.getByText("500.000 VNĐ")).toBeInTheDocument();
    expect(card.getByText("Mua lẻ 550.000 VNĐ")).toBeInTheDocument();
    expect(card.getByText("Rẻ hơn 50.000 VNĐ")).toBeInTheDocument();
    fireEvent.click(card.getByRole("button", { name: "Thêm cả bộ" }));
    expect(addItemsToCart).toHaveBeenCalledWith([[big, 1], [small, 2]]);
  });

  it("cannot be added once the cart holds the last bottles", async () => {
    open(<HomeCombos />, [{ ...small, quantity: 8 }]);
    expect(await screen.findByRole("button", { name: "Không đủ hàng để thêm bộ nữa" })).toBeDisabled();
  });

  it("leave no trace while there are none, or when the server does not answer", async () => {
    combos = [];
    const empty = open(<HomeCombos />);
    await settled();
    expect(empty.container).toBeEmptyDOMElement();
    empty.unmount();
    forgetCombos();
    axios.get.mockImplementation(() => Promise.reject(new Error("down")));
    const broken = open(<HomeCombos />);
    await settled();
    expect(broken.container).toBeEmptyDOMElement();
  });

  it("show on the page of a product that is inside", async () => {
    open(<ProductDetailPage />, [], "/vi/products/goc/chai-700");
    expect(await screen.findByRole("heading", { name: "Có trong bộ" })).toBeInTheDocument();
    expect(screen.queryByText("Giá theo số lượng")).toBeNull();
  });

  it("do not show on other product pages", async () => {
    products = [{ ...big, _id: "p999" }, small];
    open(<ProductDetailPage />, [], "/vi/products/goc/chai-700");
    await screen.findByRole("heading", { level: 1 });
    await settled();
    expect(screen.queryByRole("heading", { name: "Có trong bộ" })).toBeNull();
  });
});

describe("quantity prices on the product page", () => {
  it("change the price with the chosen number", async () => {
    forgetCombos();
    const tiered = { ...big, quantityPrices: [{ from: 2, price: 400000 }, { from: 3, price: 390000 }] };
    axios.get.mockReset().mockImplementation(async (url) => ({ data: url.includes("/api/offers") ? { combos: [] } : url.includes("ByCategoryId") ? [tiered] : tiered }));
    open(<ProductDetailPage />, [], "/vi/products/goc/chai-700");
    await screen.findByRole("heading", { level: 1 });
    const list = document.querySelector(".tier-list");
    expect([...list.children].map((row) => row.textContent)).toEqual(["Từ 2 chai400.000 VNĐ mỗi chai", "Từ 3 chai390.000 VNĐ mỗi chai"]);
    expect(list.querySelector("[data-on]")).toBeNull();
    expect(document.querySelector("s")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: /Tăng/ })[0]);
    expect(list.querySelector("[data-on]")).toHaveTextContent("Từ 2 chai");
    expect(document.querySelector("s")).toHaveTextContent("430.000 VNĐ");
  });
});

describe("a bottle in an old order", () => {
  const show = (cartItem) => render(<LocaleWrap><ItemDetail cartItem={cartItem} /></LocaleWrap>);
  const LocaleWrap = ({ children }) => <MemoryRouter initialEntries={["/vi"]}><LocaleProvider>{children}</LocaleProvider></MemoryRouter>;

  it("keeps the price it was bought at", () => {
    show({ item: big, quantity: 6, price: 420000, amount: 2400000 /* after a combo, which has its own line */ });
    expect(screen.getByText("Giá: 420.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText(/2\.520\.000/)).toBeInTheDocument();
  });

  it("shows the price of today when none was kept", () => {
    show({ item: big, quantity: 2 });
    expect(screen.getByText("Giá: 430.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText(/860\.000/)).toBeInTheDocument();
  });
});
