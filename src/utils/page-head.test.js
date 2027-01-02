import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { headFor, headHtml, pageOf, pictureVersion, sitemapXml, writeHead } from "./page-head.js";
import { GAMES } from "./game/choice";
import { GAME_KINDS, GAME_TEXT, TEXT } from "./page-text.js";

const origin = "https://shop.test";
const original = { slug: "Jagermeister-Original", name: "Jagermeister Original" };
const glass = { slug: "Jagermeister-Glass", name: "Jagermeister Glass" };
const bottle = {
  _id: "p1", slug: "jagermeister-original-700ml", name: "Jagermeister Original 700ml", vol: "700ml", price: "430.000 VNĐ", priceInInteger: 430000,
  stock: 30, soldAmount: 5, image: "https://photos.test/700.jpg", category: original, updatedAt: "2026-08-23T15:39:00.618Z",
  description: { description: "Jagermeister Original là một loại thảo mộc." },
};
const gone = { ...bottle, _id: "p2", slug: "jagermeister-original-20ml", name: "Jagermeister Original 20ml", vol: "20ml", priceInInteger: 60000, stock: 0 };
const data = { products: [bottle, gone], categories: [original, glass], game: "lion", isLive: true };
const at = (address, known = data) => {
  const { pathname, search } = new URL(address, origin);
  return headFor({ pathname, search, origin, data: known });
};
const ld = (head, type) => head.jsonLd.find((entry) => entry["@type"] === type);

describe("which page an address is", () => {
  it.each([
    ["/", "home"], ["/vi", "home"], ["/en/", "home"], ["/vi/products", "products"], ["/vi/products/all", "products"],
    ["/en/products/Jagermeister-Original", "category"], ["/vi/products/Jagermeister-Original/jagermeister-original-700ml", "product"],
    ["/vi/game", "game"], ["/vi/shop3d", "shop3d"], ["/en/so-luong-lon", "bulk"], ["/vi/nothing-here", "home"], ["/vi/thiep", "cardMaker"], ["/en/thiep/", "cardMaker"],
  ])("%s is public: %s", (address, kind) => {
    expect(pageOf(address)).toMatchObject({ kind, isPrivate: false });
  });

  it.each([
    ["/vi/game?thach=aB3_-567890abcde", "challenge"], ["/en/thiep/aB3_-567890abcde", "card"], ["/vi/order/aB3_-567890abcde", "order"],
    ["/vi/cartCheckout", "cart"], ["/vi/user/orders", "account"], ["/en/authentication", "account"], ["/admin/orders", "admin"],
  ])("%s is private: %s", (address, kind) => {
    const head = at(address);
    expect(head).toMatchObject({ kind, isIndexed: false, canonical: null, alternates: [], jsonLd: [] });
    const html = headHtml(head);
    expect(html).toContain('content="noindex, nofollow"');
    expect(html).not.toMatch(/og:url|canonical|hreflang/);
    expect(html).not.toContain("aB3_");
  });
});

describe("a product", () => {
  const address = "/vi/products/Jagermeister-Original/jagermeister-original-700ml";

  it("has its own name, price, stock and picture", () => {
    const head = at(address);
    expect(head.title).toBe("Thuốc ho con hươu 700ml | JagerTheJager Shop");
    expect(head.description).toMatch(/^430\.000 VNĐ, còn hàng\./);
    expect(head.description).toContain("Chỉ dành cho người từ 18 tuổi trở lên.");
    expect(head.image).toBe(`${origin}/share/p/jagermeister-original-700ml.jpg?v=${pictureVersion(bottle)}`);
    expect(at("/en/products/Jagermeister-Original/jagermeister-original-20ml").description).toMatch(/^60\.000 VNĐ, sold out\./);
  });

  it("has one true address, whatever category or filter was in the link", () => {
    const head = at("/en/products/all/jagermeister-original-700ml?q=abc&fbclid=x");
    expect(head.canonical).toBe(`${origin}/en/products/Jagermeister-Original/jagermeister-original-700ml`);
    expect(head.alternates.map(([language]) => language)).toEqual(["vi", "en", "x-default"]);
    expect(head.alternates[0][1]).toBe(origin + address);
  });

  it("tells search engines only facts of the shop", () => {
    const entry = ld(at(address), "Product");
    expect(entry.offers).toMatchObject({ price: 430000, priceCurrency: "VND", availability: "https://schema.org/InStock" });
    expect(ld(at("/vi/products/x/jagermeister-original-20ml"), "Product").offers.availability).toBe("https://schema.org/OutOfStock");
    expect(JSON.stringify(entry)).not.toMatch(/rating|review/i);
    expect(ld(at(address), "BreadcrumbList").itemListElement.map(({ name }) => name)).toEqual(["JagerTheJager Shop", "Tất cả sản phẩm", "Original", "Thuốc ho con hươu 700ml"]);
  });

  it("gives stars only to a product with real reviews, as Google asks for them", () => {
    const rated = { ...data, products: data.products.map((product) => (product.slug === "jagermeister-original-700ml" ? { ...product, rating: { average: 4.5, count: 2 } } : product)) };
    expect(ld(at(address, rated), "Product").aggregateRating).toEqual({ "@type": "AggregateRating", ratingValue: 4.5, ratingCount: 2, bestRating: 5, worstRating: 1 });
    expect(ld(at("/vi/products/x/jagermeister-original-20ml", rated), "Product").aggregateRating).toBeUndefined();
  });

  it("says nothing about price or stock when those are not certain", () => {
    const html = headHtml(at(address, { ...data, isLive: false }));
    expect(html).toContain("Thuốc ho con hươu 700ml");
    expect(html).not.toMatch(/430|còn hàng|hết hàng|InStock|"Product"/);
  });

  it("is only called missing when the whole list is known", () => {
    expect(at("/vi/products/x/nope")).toMatchObject({ status: 404, isIndexed: false, shareTitle: "Không tìm thấy sản phẩm" });
    expect(at("/vi/products/x/nope", { ...data, isLive: false })).toMatchObject({ status: 200, isIndexed: true, isSettled: false, shareTitle: "Sản phẩm" });
    expect(at("/vi/products/x/nope", { ...data, isComplete: false })).toMatchObject({ status: 200, isSettled: false });
  });

  it("gets a new picture address with a new photo or name, not with a new price", () => {
    expect(pictureVersion({ ...bottle, image: "https://photos.test/new.jpg" })).not.toBe(pictureVersion(bottle));
    expect(pictureVersion({ ...bottle, priceInInteger: 1, price: "1" })).toBe(pictureVersion(bottle));
  });
});

describe("the other pages", () => {
  it("describes a category by what is in it", () => {
    expect(at("/vi/products/Jagermeister-Original")).toMatchObject({ shareTitle: "Thuốc ho con hươu Original", status: 200 });
    expect(at("/vi/products/Jagermeister-Original").description).toMatch(/^2 sản phẩm, giá từ 60\.000 VNĐ\./);
    expect(at("/en/products/Jagermeister-Glass")).toMatchObject({ shareTitle: "Glass" });
    expect(at("/vi/products/Jagermeister-Glass").description).toMatch(/^Sắp có hàng\./);
    expect(at("/vi/products/nope").status).toBe(404);
  });

  it("shows the game that is switched on", () => {
    expect(at("/vi/game")).toMatchObject({ shareTitle: GAME_TEXT.vi.lion[0], image: `${origin}/share/game-lion-vi.jpg` });
    expect(at("/en/game", { game: "night" }).image).toBe(`${origin}/share/game-night-en.jpg`);
    expect(at("/vi/game", { game: "auto" }).image).toBe(`${origin}/share/game-lion-vi.jpg`);
    expect([...GAME_KINDS].sort()).toEqual([...GAMES].sort());
  });

  it("gives every page the words for adults, and a picture that is really there", () => {
    const addresses = ["/vi", "/vi/products", "/vi/shop3d", "/vi/game?thach=x", "/vi/order/x", "/vi/products/x/nope", ...GAME_KINDS.map((game) => `/vi/game?${game}`)];
    for (const address of addresses) {
      for (const [url, words] of [[address, "18 tuổi"], [address.replace("/vi", "/en"), "18 and over"]]) {
        const head = at(url, { ...data, game: new URL(url, origin).search.slice(1) });
        expect(head.description).toContain(words);
        const picture = readFileSync(`public${new URL(head.image).pathname}`);
        expect(picture.length).toBeLessThan(300_000); // the apps give up on heavy pictures
      }
    }
  });

  it("has the same kinds of page in both languages", () => {
    expect(Object.keys(TEXT.en)).toEqual(Object.keys(TEXT.vi));
    expect(Object.keys(GAME_TEXT.en)).toEqual(Object.keys(GAME_TEXT.vi));
  });
});

describe("the HTML", () => {
  const page = readFileSync("index.html", "utf8");

  it("puts the tags of the page into index.html, once each", () => {
    const html = writeHead(page, at("/en/products/Jagermeister-Original/jagermeister-original-700ml"));
    expect(html).toContain('<html lang="en"');
    for (const tag of ["<title", 'name="description"', 'name="robots"', 'rel="canonical"', 'hreflang="vi"', 'property="og:image"', 'name="twitter:card"']) {
      expect(html.split(tag).length - 1, tag).toBe(1);
    }
    expect(html).toContain('<div id="root">');
    expect(html).toContain("/src/main.jsx");
  });

  it("leaves a page without the marks alone", () => {
    expect(writeHead("<html></html>", at("/vi"))).toBe("<html></html>");
  });

  it("has defaults that are true for every address", () => {
    expect(page).toContain("og:image");
    expect(page).not.toMatch(/canonical|hreflang|og:url/);
  });

  it("cannot be broken by a name or an address", () => {
    const evil = { ...bottle, name: '"><script>alert(1)</script> 700ml', description: { description: "</script><script>alert(2)</script>" } };
    const html = headHtml(at("/vi/products/x/jagermeister-original-700ml", { ...data, products: [evil] }));
    expect(html).not.toMatch(/<script>|<\/script><script>/);
    expect(headHtml(at('/vi/products/x/"><img src=x>', { isLive: false }))).not.toContain("<img");
    expect(at("/vi/products/%E0%A4%A/x").kind).toBe("product");
  });
});

it("lists every product and category in both languages in the sitemap, and nothing private", () => {
  const xml = sitemapXml({ origin, data });
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  expect(doc.querySelector("parsererror")).toBeNull();
  const addresses = [...doc.querySelectorAll("loc")].map((loc) => loc.textContent);
  expect(addresses).toHaveLength(2 * (6 + 2 + 2));
  expect(addresses).toContain(`${origin}/en/products/Jagermeister-Original/jagermeister-original-20ml`);
  expect(addresses).toContain(`${origin}/vi/products/Jagermeister-Glass`);
  for (const address of addresses) expect(at(address)).toMatchObject({ canonical: address, isIndexed: true });
});
