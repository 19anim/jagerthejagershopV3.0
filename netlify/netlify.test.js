// @vitest-environment node
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pageHead from "./edge-functions/page-head.js";
import sitemap from "./edge-functions/sitemap.js";
import sharePicture from "./functions/share-picture.js";
import { forgetCatalogue, TRUE_MS } from "./lib/catalogue.js";

const origin = "https://shop.test";
const category = { slug: "Jagermeister-Original", name: "Jagermeister Original" };
const product = {
  _id: "p1", slug: "jagermeister-original-700ml", name: "Jagermeister Original 700ml", vol: "700ml", priceInInteger: 430000, stock: 3,
  image: "https://photos.test/700.jpg", category,
};
const address = "/vi/products/Jagermeister-Original/jagermeister-original-700ml";
const browser = { "sec-fetch-dest": "document", "user-agent": "Mozilla/5.0 Chrome/140" };
const robot = { "user-agent": "facebookexternalhit/1.1" };

let api; // what the shop's server answers, by path; a function may be slow or fail
const answer = (path) => (typeof api[path] === "function" ? api[path]() : Response.json(api[path] ?? null));
const never = () => new Promise(() => {});
const asleep = () => {
  api["/api/products/getAllProducts"] = never;
  api["/api/categories/getAllCategories"] = never;
};

beforeEach(() => {
  forgetCatalogue();
  api = { "/api/products/getAllProducts": [product], "/api/categories/getAllCategories": [category], "/api/game/config": { theme: "night" } };
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const { host, pathname } = new URL(url);
    return host === "shop.test" ? answer(pathname) : answer(url);
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const index = readFileSync("index.html", "utf8");
const open = async (path, headers = browser, file = new Response(index, { headers: { "content-type": "text/html; charset=UTF-8", etag: '"a"' } })) => {
  const work = [];
  const response = await pageHead(new Request(origin + path, { headers }), { next: async () => file, waitUntil: (promise) => work.push(promise) });
  return { response, html: await response.text(), work };
};

describe("the first HTML of a page", () => {
  it("has the product's data for a preview robot", async () => {
    const { response, html } = await open(address, robot);
    expect(response.status).toBe(200);
    expect(html).toContain('property="og:title" content="Thuốc ho con hươu 700ml"');
    expect(html).toContain("430.000 VNĐ, còn hàng.");
    expect(response.headers.get("etag")).toBeNull();
  });

  it("has the stars of real reviews for search engines", async () => {
    api["/api/products/getAllProducts"] = [{ ...product, rating: { average: 4.5, count: 2 } }];
    expect((await open(address, robot)).html).toContain('"ratingValue":4.5,"ratingCount":2');
  });

  it("never lets a visitor wait for the shop's server", async () => {
    asleep();
    const start = Date.now();
    const { response, html } = await open(address);
    expect(Date.now() - start).toBeLessThan(400);
    expect(response.status).toBe(200);
    expect(html).toContain("Thuốc ho con hươu 700ml"); // the list saved at build time
    expect(html).not.toContain("430.000");
  });

  it("gets the data for the next one while a visitor already reads", async () => {
    const { work } = await open(address);
    await Promise.all(work);
    fetch.mockClear();
    expect((await open(address)).html).toContain("430.000 VNĐ");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("gives a robot good data without a price when the server sleeps on", async () => {
    vi.useFakeTimers();
    asleep();
    const opening = open(address, robot);
    await vi.advanceTimersByTimeAsync(7000);
    const { response, html } = await opening;
    expect(response.status).toBe(200);
    expect(html).toContain("Thuốc ho con hươu 700ml");
    expect(html).not.toContain("430.000");
  });

  it("does not repeat an old price when the server is down", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    await open(address, robot);
    vi.setSystemTime(Date.now() + TRUE_MS + 1000);
    api["/api/products/getAllProducts"] = () => new Response("down", { status: 502 });
    const { html } = await open(address, robot);
    expect(html).not.toContain("430.000");
  });

  it("asks again for a product it does not know, and only then calls it missing", async () => {
    await open(address, robot);
    api["/api/products/getAllProducts"] = [product, { ...product, _id: "p2", slug: "brand-new", name: "Jagermeister Mới 1000ml", vol: "1000ml" }];
    expect((await open("/vi/products/Jagermeister-Original/brand-new", robot)).html).toContain("Thuốc ho con hươu Mới 1000ml");
    const { response } = await open("/vi/products/Jagermeister-Original/nope", robot);
    expect(response.status).toBe(404);
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("asks the server nothing for the home page and for private pages", async () => {
    for (const path of ["/vi", "/vi/order/aB3_-567890abcde", "/vi/game?thach=aB3_-567890abcde", "/vi/thiep/aB3_-567890abcde", "/admin"]) {
      const { response } = await open(path, robot);
      expect(response.headers.get("x-robots-tag")).toBe(path === "/vi" ? null : "noindex, nofollow");
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows the game of today", async () => {
    expect((await open("/vi/game", robot)).html).toContain("/share/game-night-vi.jpg");
  });

  it("leaves anything that is not a page alone", async () => {
    const file = new Response("{}", { headers: { "content-type": "application/json" } });
    expect((await pageHead(new Request(`${origin}/vi/x.json`), { next: async () => file }))).toBe(file);
  });
});

describe("the sitemap", () => {
  const read = () => sitemap(new Request(`${origin}/sitemap.xml`), { waitUntil() {} });

  it("is made from the shop's products and kept for an hour", async () => {
    const response = await read();
    expect(response.headers.get("content-type")).toContain("application/xml");
    expect(response.headers.get("netlify-cdn-cache-control")).toContain("max-age=3600");
    expect(await response.text()).toContain(`<loc>${origin}${address}</loc>`);
  });

  it("falls back to the saved list for a moment when the server fails", async () => {
    api["/api/products/getAllProducts"] = () => new Response("down", { status: 502 });
    const response = await read();
    expect(response.headers.get("netlify-cdn-cache-control")).toBe("public, max-age=60");
    expect(await response.text()).toContain("/vi/products/");
  });
});

describe("the picture of a product", () => {
  const draw = (kind, file) => sharePicture(new Request(`${origin}/share/${kind}/${file}`), { params: { kind, file }, waitUntil() {} });
  const photo = () => sharp({ create: { width: 300, height: 400, channels: 3, background: "#c33" } }).jpeg().toBuffer();
  const serve = (body) => {
    api[product.image] = () => new Response(body, { headers: { "content-type": "image/jpeg" } });
  };

  it("is 1200x630 with the shop's own photo, and kept", async () => {
    serve(await photo());
    const response = await draw("p", "jagermeister-original-700ml.jpg");
    const picture = Buffer.from(await response.arrayBuffer());
    expect(await sharp(picture).metadata()).toMatchObject({ width: 1200, height: 630, format: "jpeg" });
    expect(picture.length).toBeLessThan(300_000);
    const { dominant } = await sharp(await sharp(picture).extract({ left: 900, top: 100, width: 250, height: 400 }).toBuffer()).stats();
    expect(dominant.r).toBeGreaterThan(dominant.g + 80);
    expect(response.headers.get("netlify-cdn-cache-control")).toContain("max-age=604800");
  });

  it("uses a prepared photo when the shop's photo is gone or broken, and tries again soon", async () => {
    for (const broken of [() => new Response("", { status: 404 }), () => new Response("no picture", { headers: { "content-type": "image/jpeg" } })]) {
      api[product.image] = broken;
      const response = await draw("p", "jagermeister-original-700ml.jpg");
      expect(response.status).toBe(200);
      expect(response.headers.get("netlify-cdn-cache-control")).toContain("max-age=3600");
    }
  });

  it("draws a category, and sends an unknown name to the general picture", async () => {
    serve(await photo());
    expect((await draw("c", "Jagermeister-Original.jpg")).headers.get("content-type")).toBe("image/jpeg");
    const unknown = await draw("p", "nope.jpg");
    expect(unknown.status).toBe(302);
    expect(unknown.headers.get("location")).toBe(`${origin}/share/products-vi.jpg`);
  });
});
