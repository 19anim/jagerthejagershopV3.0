// Writes the right title, description, picture and language into the HTML of every page, before any script runs:
// link previews (Zalo, Facebook, Messenger) and many search robots never run scripts.
import { headFor, pageOf, writeHead } from "../../src/utils/page-head.js";
import { getCatalogue } from "../lib/catalogue.js";

const ROBOT_WAIT_MS = 6000;

// Browsers say that they open a page. Anything that does not say so reads the HTML, so it may wait for the data.
const isVisitor = (headers) =>
  headers.get("sec-fetch-dest") === "document" && !/bot|crawl|spider|facebookexternalhit|zalo.*(preview|share)/i.test(headers.get("user-agent") || "");

export default async (request, context) => {
  const response = await context.next();
  if (!["GET", "HEAD"].includes(request.method)) return response;
  if (!response.headers.get("content-type")?.includes("text/html")) return response;

  const url = new URL(request.url);
  const page = pageOf(url.pathname, url.search);
  // Only these depend on the shop's data. A product nobody knows yet may be a minute old, so ask again for it.
  const data = ["product", "category", "game"].includes(page.kind)
    ? await getCatalogue({
        origin: url.origin,
        waitMs: isVisitor(request.headers) ? 0 : ROBOT_WAIT_MS,
        later: (work) => context.waitUntil(work),
        needs: (known) =>
          (page.kind !== "product" || known.products.some(({ slug }) => slug === page.product)) &&
          (page.kind !== "category" || known.categories.some(({ slug }) => slug === page.category)),
      })
    : {};
  const head = headFor({ pathname: url.pathname, search: url.search, origin: url.origin, data });

  const headers = new Headers(response.headers);
  for (const name of ["etag", "content-length", "last-modified"]) headers.delete(name); // they belong to the plain file
  headers.set("cache-control", "public, max-age=0, must-revalidate");
  if (!head.isIndexed) headers.set("x-robots-tag", "noindex, nofollow");
  return new Response(writeHead(await response.text(), head), { status: response.status === 200 ? head.status : response.status, headers });
};

// Should this ever fail, the plain page is served as if it were not here.
export const config = { path: ["/", "/vi", "/vi/*", "/en", "/en/*", "/admin", "/admin/*"], onError: "bypass" };
