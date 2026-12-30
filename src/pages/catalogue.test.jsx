import { fireEvent, render, screen, within } from "@testing-library/react";
import axios from "axios";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductsPage from "./productsPage.page";
import { CartContext } from "../context/cart.context";
import { CategoriesContext } from "../context/categories.context";
import { LocaleProvider } from "../context/locale.context";

vi.mock("axios");
vi.mock("../services/settings.api", () => ({ settingsApi: { getShop3dTheme: () => Promise.resolve({ shop3dTheme: "none" }) } }));

const original = { _id: "c1", name: "Jagermeister Original", slug: "goc" };
const glass = { _id: "c2", name: "Ly", slug: "ly" };
const zippo = { _id: "c3", name: "Zippo", slug: "zippo" };
const product = (id, name, vol, category, extra) => ({ _id: id, name, vol, category, slug: id, price: "1 VNĐ", priceInInteger: 1, stock: 20, ...extra });
const products = [
  product("p20", "Jagermeister Original 20ml", "20ml", original),
  product("p700", "Jagermeister Original 700ml", "700ml", original, { isBestSeller: true }),
  product("shot", "Ly shot xanh", "40ml", glass, { stock: 0 }),
];

const addItemToCart = vi.fn();
const Url = () => { const { pathname, search } = useLocation(); return <output data-testid="url">{pathname + search}</output>; };
const open = async (url) => {
  render(
    <MemoryRouter initialEntries={[url]}>
      <LocaleProvider>
        <CategoriesContext.Provider value={{ categories: [original, glass, zippo], isCategoriesLoaded: true }}>
          <CartContext.Provider value={{ addItemToCart }}>
            <Routes><Route path="/:locale/products/*" element={<ProductsPage />} /></Routes>
            <Url />
          </CartContext.Provider>
        </CategoriesContext.Provider>
      </LocaleProvider>
    </MemoryRouter>
  );
  await vi.waitFor(() => expect(document.querySelector("[aria-busy]")).toBeNull());
};
const cards = () => screen.queryAllByRole("article").map((card) => within(card).getByRole("heading").textContent + within(card).getByText(/ml/).firstChild.textContent);

describe("product pages", () => {
  beforeEach(() => {
    vi.mocked(axios.get).mockResolvedValue({ data: products });
    addItemToCart.mockReset();
  });

  it("groups all products by category, best sellers first", async () => {
    await open("/vi/products/all");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Original", "Ly"]);
    expect(cards()).toEqual(["Thuốc ho con hươu700ml", "Thuốc ho con hươu20ml", "Ly shot xanh40ml"]);
  });

  it("restores the filters from the link and writes changes back to it", async () => {
    await open("/vi/products/all?q=jager&vol=700");
    expect(screen.getByRole("searchbox")).toHaveValue("jager");
    expect(cards()).toEqual(["Thuốc ho con hươu700ml"]);
    fireEvent.click(screen.getByRole("button", { name: "Mini dưới 100ml" }));
    expect(cards()).toEqual(["Thuốc ho con hươu20ml"]);
    expect(screen.getByTestId("url")).toHaveTextContent("/vi/products/all?q=jager&vol=mini");
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "vodka" } });
    fireEvent.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));
    expect(screen.getByTestId("url")).toHaveTextContent(/^\/vi\/products\/all$/);
    expect(cards()).toHaveLength(3);
  });

  it("offers no volumes for glasses and drops the volume when changing category", async () => {
    await open("/vi/products/goc?vol=700&stock=1");
    fireEvent.click(screen.getByRole("link", { name: "Ly" }));
    expect(screen.getByTestId("url")).toHaveTextContent("/vi/products/ly?stock=1");
    expect(screen.queryByRole("group", { name: "Dung tích" })).not.toBeInTheDocument();
    expect(cards()).toEqual([]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Còn hàng" }));
    expect(cards()).toEqual(["Ly shot xanh40ml"]);
    expect(screen.getByRole("button", { name: /Hết hàng/ })).toBeDisabled();
  });

  it("invites people to message the shop for an empty category", async () => {
    await open("/vi/products/zippo");
    expect(screen.getByRole("heading", { level: 1, name: "Zippo" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Nhắn shop" })).toHaveAttribute("href", expect.stringContaining("facebook.com"));
  });

  it("says so when the category does not exist or loading fails", async () => {
    await open("/vi/products/khong-co");
    expect(screen.getByText("Không tìm thấy danh mục này.")).toBeInTheDocument();
  });

  it("reports a failed request", async () => {
    vi.mocked(axios.get).mockRejectedValue(new Error("offline"));
    await open("/vi/products/all");
    expect(screen.getByRole("alert")).toHaveTextContent("Không thể tải danh sách sản phẩm.");
  });

  it("adds to the cart from a card", async () => {
    await open("/vi/products/goc");
    fireEvent.click(screen.getByRole("button", { name: "Thêm vào giỏ: Thuốc ho con hươu 20ml" }));
    expect(addItemToCart).toHaveBeenCalledWith(products[0], 1);
    expect(screen.getAllByRole("status").some((el) => el.textContent === "Đã thêm vào giỏ")).toBe(true);
  });
});
