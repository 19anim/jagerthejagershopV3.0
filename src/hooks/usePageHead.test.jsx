import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ShareButton from "../components/share-button/share-button.component";
import { LocaleProvider, useLocale } from "../context/locale.context";
import { headFor, headHtml } from "../utils/page-head.js";
import { forgetForHead, rememberForHead } from "./usePageHead.hook";

const category = { _id: "c1", slug: "goc", name: "Jagermeister Original" };
const product = (slug, vol) => ({ _id: slug, slug, vol, name: `Jagermeister Original ${vol}`, priceInInteger: 430000, stock: 3, category });
const products = [product("b700", "700ml"), product("b20", "20ml")];

// The head is written a moment after each step, by a file of its own.
const step = async (what) => {
  await act(async () => what());
  await act(async () => void (await import("../utils/page-head.js")));
};
let go;
let setLocale;
const Inside = () => {
  go = useNavigate();
  ({ setLocale } = useLocale());
  return null;
};
const open = (path) => step(() => render(<MemoryRouter initialEntries={[path]}><LocaleProvider><Inside /></LocaleProvider></MemoryRouter>));
const tag = (selector, name = "content") => document.head.querySelector(selector)?.getAttribute(name);

beforeEach(() => {
  forgetForHead();
  document.head.innerHTML = "";
});

describe("the head while a visitor moves around", () => {
  it("follows every step: title, address, language pair and robots, once each", async () => {
    await open("/vi");
    expect(document.title).toBe("Thuốc ho con hươu, giao tận nơi | JagerTheJager Shop");
    await step(() => go("/vi/products/all?q=x"));
    expect(document.title).toBe("Tất cả sản phẩm | JagerTheJager Shop");
    expect(tag('link[rel="canonical"]', "href")).toBe(`${window.location.origin}/vi/products`);
    await step(() => go("/vi/order/secret-key"));
    expect(tag('meta[name="robots"]')).toBe("noindex, nofollow");
    expect(document.head.innerHTML).not.toContain("secret-key");
    await step(() => go("/vi/shop3d"));
    expect(tag('meta[name="robots"]')).toMatch(/^index/);
    expect(document.head.querySelectorAll("title")).toHaveLength(1);
    expect(document.head.querySelectorAll('link[hreflang="en"]')).toHaveLength(1);
  });

  it("changes language with the visitor", async () => {
    await open("/vi/products");
    await step(() => setLocale("en"));
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe("All products | JagerTheJager Shop");
    expect(tag('link[rel="canonical"]', "href")).toBe(`${window.location.origin}/en/products`);
  });

  it("names a product as soon as the page has it", async () => {
    await open("/vi");
    await step(() => go("/vi/products/goc/b700"));
    expect(document.title).toBe("Sản phẩm | JagerTheJager Shop");
    await step(() => rememberForHead({ product: products[0] }));
    expect(document.title).toBe("Thuốc ho con hươu 700ml | JagerTheJager Shop");
    expect(document.head.querySelector('script[type="application/ld+json"]').textContent).toContain('"price":430000');
  });

  it("keeps what the server wrote until it knows at least as much", async () => {
    const data = { products, categories: [category], isLive: true };
    document.head.innerHTML = headHtml(headFor({ pathname: "/vi/products/goc", origin: window.location.origin, data }));
    await open("/vi/products/goc");
    expect(tag('meta[name="description"]')).toMatch(/^2 sản phẩm/);
    await step(() => rememberForHead({ categories: [category], hasAllCategories: true }));
    expect(tag('meta[name="description"]')).toMatch(/^2 sản phẩm/);
    await step(() => rememberForHead({ products: [products[0]], hasAllProducts: true }));
    expect(tag('meta[name="description"]')).toMatch(/^1 sản phẩm/);
  });
});

describe("the share button", () => {
  const url = `${window.location.origin}/vi/products/goc/b700`;
  const press = async () => {
    render(<MemoryRouter initialEntries={["/vi"]}><LocaleProvider><ShareButton title="Chai 700ml" path="/products/goc/b700" /></LocaleProvider></MemoryRouter>);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Chia sẻ" })));
  };
  const device = ({ isPhone, share, writeText }) => {
    vi.stubGlobal("matchMedia", () => ({ matches: isPhone }));
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  };
  afterEach(() => vi.unstubAllGlobals());

  it("opens the share sheet of a phone", async () => {
    const share = vi.fn().mockResolvedValue();
    const writeText = vi.fn();
    device({ isPhone: true, share, writeText });
    await press();
    expect(share).toHaveBeenCalledWith({ title: "Chai 700ml", url });
    expect(writeText).not.toHaveBeenCalled();
  });

  it("does nothing more when the buyer closes the sheet", async () => {
    const writeText = vi.fn();
    device({ isPhone: true, share: vi.fn().mockRejectedValue(Object.assign(new Error(), { name: "AbortError" })), writeText });
    await press();
    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies the link on a computer and says so", async () => {
    const writeText = vi.fn().mockResolvedValue();
    device({ isPhone: false, share: vi.fn(), writeText });
    await press();
    expect(writeText).toHaveBeenCalledWith(url);
    expect(screen.getByRole("status").textContent).toBe("Đã chép link");
  });

  it("is honest when nothing could be copied", async () => {
    device({ isPhone: false, writeText: vi.fn().mockRejectedValue(new Error()) });
    await press();
    expect(screen.getByRole("status").textContent).toBe("Chưa chép được link");
  });
});
