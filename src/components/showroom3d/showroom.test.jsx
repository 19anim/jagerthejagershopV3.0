import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider } from "../../context/cart.context";
import { LocaleProvider } from "../../context/locale.context";
import Showroom, { VISITED_KEY } from "./showroom.component";

// jsdom has no WebGL: the scene is replaced by its props, which is all the page around it can see.
let scene;
vi.mock("./scene", () => ({ default: (props) => { scene = props; return <canvas data-testid="scene" />; } }));
vi.mock("@react-three/drei", () => ({ useProgress: () => ({ progress: 40 }) }));

const original = { _id: "c1", name: "Jagermeister Original", slug: "Jagermeister-Original" };
const special = { _id: "c2", name: "Jagermeister Special", slug: "Jagermeister-Special" };
const glass = { _id: "c4", name: "Jagermeister Glass", slug: "Jagermeister-Glass" };
const make = (_id, name, vol, category, shop3dModel, more) => ({ _id, name, vol, category, shop3dModel, priceInInteger: 430000, stock: 30, image: "", ...more });
const PRODUCTS = [
  make("o20", "Jagermeister Original 20ml", "20ml", original, "bottle-20ml.glb"),
  make("o700", "Jagermeister Original 700ml", "700ml", original, "bottle-700ml.glb", { isBestSeller: true, stock: 3 }),
  make("cam", "Jagermeister Orange 1000ml", "1000ml", special, "orange-1000ml.glb", { stock: 0 }),
  make("shot", "Ly shot", "", glass, ""),
];

const open = (props) => {
  render(
    <MemoryRouter initialEntries={["/vi/shop3d"]}>
      <LocaleProvider>
        <CartProvider>
          <Showroom products={PRODUCTS} theme="tet" seasonProducts={{}} {...props} />
        </CartProvider>
      </LocaleProvider>
    </MemoryRouter>
  );
};
const openReady = (props) => {
  open(props);
  act(() => scene.onReady());
};
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const button = (name) => screen.getByRole("button", { name });
const cart = () => JSON.parse(localStorage.getItem("cart_items"));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(VISITED_KEY, "1");
  vi.useRealTimers();
});

describe("Showroom", () => {
  it("opens on the whole room, with a tab for every arch", () => {
    openReady();
    expect(heading()).toBe("Chọn một khu để ghé");
    const tabs = within(screen.getByRole("navigation")).getAllByRole("button").map((b) => b.textContent);
    expect(tabs).toEqual(["Vị gốc", "Bán chạy", "Góc Tết", "Đặc biệt", "Quà"]);
  });

  it("names a bottle without a volume by its name alone", () => {
    openReady({ products: [make("w", "Jagermeister Winter", undefined, special, "winter-700ml.glb")], theme: null });
    fireEvent.click(button("Đặc biệt"));
    expect(button("Thuốc ho con hươu Winter")).toBeInTheDocument();
  });

  it("has no seasonal arch out of season", () => {
    openReady({ theme: null });
    expect(screen.queryByRole("button", { name: /^Góc/ })).toBeNull();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(heading()).toBe("Bán chạy nhất");
  });

  it("moves with the tabs, the arrow keys and Escape", () => {
    openReady();
    fireEvent.click(button("Vị gốc"));
    expect(heading()).toBe("Vị gốc");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(heading()).toBe("Vị gốc"); // already at the end
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(heading()).toBe("Bán chạy nhất");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(heading()).toBe("Chọn một khu để ghé");
  });

  it("plays the opening once, and any key skips it", () => {
    localStorage.removeItem(VISITED_KEY);
    openReady();
    expect(scene.intro).toBe(true);
    expect(button("Bỏ qua")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: " " });
    expect(scene.intro).toBe(false);
    expect(heading()).toBe("Tết này mời hươu");
    expect(localStorage.getItem(VISITED_KEY)).toBe("1");
  });

  it("ends the opening by itself at the seasonal arch", () => {
    localStorage.removeItem(VISITED_KEY);
    vi.useFakeTimers();
    openReady();
    act(() => vi.advanceTimersByTime(4300));
    expect(heading()).toBe("Tết này mời hươu");
  });

  it("puts the chosen number of a picked bottle in the cart", () => {
    openReady();
    fireEvent.click(button("Bán chạy"));
    act(() => scene.onPick(scene.stations[1].slots[0]));
    const panel = screen.getByRole("complementary", { name: "Thuốc ho con hươu" });
    expect(within(panel).getByText("430.000 VNĐ")).toBeInTheDocument();
    expect(within(panel).getByText("Còn 3")).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Tăng số lượng" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Thêm vào giỏ" }));
    expect(cart()).toMatchObject([{ _id: "o700", quantity: 2 }]);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: "Thuốc ho con hươu" })).toBeNull();
    expect(heading()).toBe("Bán chạy nhất");
  });

  it("does not sell a bottle that is out of stock", () => {
    openReady();
    fireEvent.click(button("Đặc biệt"));
    fireEvent.click(button("Thuốc ho con hươu Orange 1000ml"));
    expect(button("Hết hàng")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Tăng số lượng" })).toBeNull();
  });

  it("lists the goods of a category from the gift cabinet", () => {
    openReady();
    fireEvent.click(button("Quà"));
    fireEvent.click(button("Glass"));
    fireEvent.click(button("Thêm vào giỏ: Ly shot"));
    expect(cart()).toMatchObject([{ _id: "shot", quantity: 1 }]);
  });

  it("turns to the next bottles when an arch has more than six", () => {
    const many = Array.from({ length: 8 }, (_, i) => make(`b${i}`, `Chai ${i}`, "700ml", original, "bottle-700ml.glb"));
    openReady({ products: many, theme: null });
    fireEvent.click(button("Vị gốc"));
    expect(scene.stations[0].slots).toHaveLength(6);
    fireEvent.click(button("Xem chai khác"));
    expect(scene.stations[0].slots.map((s) => s.id)).toEqual(["b6", "b7"]);
    fireEvent.click(button("Xem chai khác"));
    expect(scene.stations[0].slots).toHaveLength(6);
  });

  it("offers the 2D shop when there is nothing to show", () => {
    open({ products: [] });
    expect(screen.getByRole("alert")).toHaveTextContent("Không thể tải danh sách sản phẩm.");
    fireEvent.click(button("Bản 2D"));
    expect(localStorage.getItem("shop_mode")).toBe("classic");
  });

  it("leaves the arrow keys alone while the cart is open", () => {
    openReady();
    fireEvent.click(button("Vị gốc"));
    fireEvent.click(button("Giỏ hàng"));
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(heading()).toBe("Vị gốc");
  });
});
