// /sitemap.xml: every product and category the shop has right now.
import { sitemapXml } from "../../src/utils/page-head.js";
import { getCatalogue } from "../lib/catalogue.js";

export default async (request, context) => {
  const { origin } = new URL(request.url);
  const data = await getCatalogue({ origin, waitMs: 20_000, later: (work) => context.waitUntil(work) });
  return new Response(sitemapXml({ origin, data }), {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
      // The list saved at build time is only kept for a moment.
      "netlify-cdn-cache-control": data.isLive ? "public, max-age=3600, stale-while-revalidate=86400" : "public, max-age=60",
    },
  });
};

export const config = { path: "/sitemap.xml", cache: "manual" };
