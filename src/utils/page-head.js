// What search engines and link previews are told about each address: title, description, picture, language pair.
// Used twice: by netlify/edge-functions/page-head.js for the first HTML, and by the site itself while a
// visitor moves around. No browser or Node features here, and every import keeps its .js ending (Deno needs it).
import { categoryTitle, isDrinkCategory } from "./category.utils.js";
import { ADULTS, DEFAULT_GAME, DELIVERY, GAME_KINDS, GAME_TEXT, TEXT } from "./page-text.js";
import { formatPrice, getProductCategorySlug, getProductStock, productTitle, shopText } from "./product.utils.js";
import { SHOP_LINKS } from "./shop-links.js";

export const SITE_NAME = "JagerTheJager Shop";
export const LOCALES = ["vi", "en"];

// Every address after /vi or /en, first match wins. `query` is a parameter that must be there.
// Private pages stay out of search engines, and their preview never tells their address or content.
export const PAGES = [
  { kind: "home", path: /^$/ },
  { kind: "products", path: /^products(?:\/all)?$/ },
  { kind: "category", path: /^products\/(?<category>[^/]+)$/ },
  { kind: "product", path: /^products\/(?<category>[^/]+)\/(?<product>[^/]+)$/ },
  { kind: "challenge", path: /^game$/, query: "thach", isPrivate: true }, // a friend's challenge: /vi/game?thach=<key>
  { kind: "game", path: /^game$/ },
  { kind: "shop3d", path: /^shop3d$/ },
  { kind: "cardMaker", path: /^thiep$/ }, // where anybody makes a Tết card
  { kind: "card", path: /^thiep\/.+$/, isPrivate: true }, // a Tết greeting card: /vi/thiep/<key>
  { kind: "bulk", path: /^so-luong-lon$/ },
  { kind: "order", path: /^order(?:\/.*)?$/, isPrivate: true },
  { kind: "cart", path: /^cartCheckout(?:\/.*)?$/, isPrivate: true },
  { kind: "account", path: /^(?:user|authentication)(?:\/.*)?$/, isPrivate: true },
];

const decode = (text) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

export const pageOf = (pathname, search = "") => {
  const [, first = "", rest = ""] = pathname.match(/^\/([^/]*)\/?(.*?)\/*$/) || [];
  if (first === "admin") return { kind: "admin", locale: "vi", rest: "", isPrivate: true };
  const locale = LOCALES.includes(first) ? first : "vi";
  const inside = LOCALES.includes(first) ? rest : "";
  const params = new URLSearchParams(search);
  for (const { kind, path, query, isPrivate = false } of PAGES) {
    const match = inside.match(path);
    if (match && (!query || params.has(query))) {
      const { category, product } = match.groups || {};
      return { kind, locale, rest: inside, isPrivate, category: category && decode(category), product: product && decode(product) };
    }
  }
  return { kind: "home", locale, rest: "", isPrivate: false }; // the site sends anything else to the home page
};

// A new name, size or photo gives the picture a new address, so nobody keeps the old one.
export const pictureVersion = (product) => {
  let hash = 5381;
  for (const letter of [product?.name, product?.vol, product?.image].join("|")) hash = (hash * 33 + letter.codePointAt(0)) >>> 0;
  return hash.toString(36);
};

// The product whose photo stands for a category: one that can be bought, best seller first.
export const categoryCover = (products, slug) =>
  products
    .filter((product) => product.category?.slug === slug)
    .sort((a, b) => Number(getProductStock(b) > 0) - Number(getProductStock(a) > 0) || (b.soldAmount || 0) - (a.soldAmount || 0))[0];

const fullName = (product) => [productTitle(product), product.vol].filter(Boolean).join(" ");
const productPath = (product) => `products/${encodeURIComponent(getProductCategorySlug(product))}/${encodeURIComponent(product.slug || product._id)}`;
// A drink line says what it is a line of: "Thuốc ho con hươu Special". Glasses and packs keep their own name.
export const categoryName = (category) => [isDrinkCategory(category) && shopText("Jagermeister"), categoryTitle(category)].filter(Boolean).join(" ");

const productText = (product, locale, isLive) => {
  const facts = [];
  if (isLive) {
    const inStock = getProductStock(product) > 0;
    const stock = locale === "vi" ? (inStock ? "còn hàng" : "tạm hết hàng") : inStock ? "in stock" : "sold out";
    facts.push(`${formatPrice(product.priceInInteger)}, ${stock}.`);
  }
  if (product.category && isDrinkCategory(product.category)) facts.push(locale === "vi" ? "Rượu thảo mộc Đức." : "German herbal liqueur.");
  return [...facts, DELIVERY[locale]].join(" ");
};

const categoryText = (products, locale, isComplete) => {
  if (!isComplete) return DELIVERY[locale];
  if (products.length === 0) {
    return locale === "vi" ? "Sắp có hàng. Cần món nào thì nhắn shop, có hàng sẽ báo bạn." : "Coming soon. Message us about what you need and we will tell you when it arrives.";
  }
  const lowest = formatPrice(Math.min(...products.map((product) => product.priceInInteger)));
  return locale === "vi" ? `${products.length} sản phẩm, giá từ ${lowest}. ${DELIVERY.vi}` : `${products.length} product${products.length > 1 ? "s" : ""}, from ${lowest}. ${DELIVERY.en}`;
};

const breadcrumbs = (trail) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, item], index) => ({ "@type": "ListItem", position: index + 1, name, item })),
});

// Only facts the shop has. A rating is there when buyers of this product wrote reviews that are on its page, which shows
// the same two numbers: https://developers.google.com/search/docs/appearance/structured-data/review-snippet
const productData = ({ product, locale, url, image, origin }) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: fullName(product),
  image: [image],
  description: (locale === "vi" && shopText(product.description?.description)) || productText(product, locale, false),
  ...(product.slug && { sku: product.slug }),
  ...(product.category && { category: categoryTitle(product.category) }),
  ...(product.vol && { size: product.vol }),
  ...(product.rating?.count > 0 && {
    aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating.average, ratingCount: product.rating.count, bestRating: 5, worstRating: 1 },
  }),
  offers: {
    "@type": "Offer",
    url,
    priceCurrency: "VND",
    price: product.priceInInteger,
    availability: `https://schema.org/${getProductStock(product) > 0 ? "InStock" : "OutOfStock"}`,
    seller: { "@type": "Organization", "@id": `${origin}/#shop`, name: SITE_NAME },
  },
});

const shopData = (origin) => ({
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "@id": `${origin}/#shop`,
  name: SITE_NAME,
  url: `${origin}/vi`,
  logo: `${origin}/logo.png`,
  telephone: SHOP_LINKS.find(({ name }) => name === "phone").href.replace("tel:", ""),
  sameAs: SHOP_LINKS.filter(({ href }) => href.startsWith("https")).map(({ href }) => href),
});

// `data`: { products, categories, game, isLive, isComplete }. isLive: prices and stock are true right now, without it
// nothing is said about them. isComplete: the lists are whole, without it nothing is called missing.
export const headFor = ({ pathname, search = "", origin, data = {} }) => {
  const { products = [], categories = [], game = DEFAULT_GAME, isLive = false, isComplete = isLive } = data;
  const page = pageOf(pathname, search);
  const { kind, locale, isPrivate } = page;
  const link = (rest, language = locale) => `${origin}/${language}${rest && `/${rest}`}`;
  const text = (key) => {
    const [shareTitle, description, picture] = TEXT[locale][key];
    return { shareTitle, description, image: picture.startsWith("/") ? origin + picture : `${origin}/share/${picture}-${locale}.jpg` };
  };
  const head = { kind, locale, rest: page.rest, jsonLd: [], isIndexed: !isPrivate, isSettled: true, status: 200 };
  const miss = (key) => Object.assign(head, isComplete ? { ...text(key), isIndexed: false, status: 404 } : { ...text("unsettled"), isSettled: false });
  const trail = [[SITE_NAME, link("")], [TEXT[locale].products[0], link("products")]];

  if (kind === "product") {
    const product = products.find((item) => item.slug === page.product || (!item.slug && item._id === page.product));
    if (!product) miss("unknownProduct");
    else {
      const rest = productPath(product);
      const image = `${origin}/share/p/${encodeURIComponent(product.slug || product._id)}.jpg?v=${pictureVersion(product)}`;
      Object.assign(head, { rest, shareTitle: fullName(product), description: productText(product, locale, isLive), image });
      if (product.category) trail.push([categoryTitle(product.category), link(`products/${encodeURIComponent(product.category.slug)}`)]);
      // Google refuses a product without an offer, and an offer needs the price of right now.
      if (isLive) head.jsonLd.push(productData({ product, locale, url: link(rest), image, origin }));
      head.jsonLd.push(breadcrumbs([...trail, [head.shareTitle, link(rest)]]));
    }
  } else if (kind === "category") {
    const inside = products.filter((item) => item.category?.slug === page.category);
    const category = categories.find((item) => item.slug === page.category) || inside[0]?.category;
    if (!category) miss("unknownCategory");
    else {
      const rest = `products/${encodeURIComponent(category.slug)}`;
      const version = pictureVersion({ name: category.name, image: categoryCover(products, category.slug)?.image });
      const image = `${origin}/share/c/${encodeURIComponent(category.slug)}.jpg?v=${version}`;
      Object.assign(head, { rest, shareTitle: categoryName(category), description: categoryText(inside, locale, isComplete), image, isSettled: isComplete });
      head.jsonLd.push(breadcrumbs([...trail, [categoryTitle(category), link(rest)]]));
    }
  } else if (kind === "game") {
    const shown = GAME_KINDS.includes(game) ? game : DEFAULT_GAME;
    const [shareTitle, description] = GAME_TEXT[locale][shown];
    Object.assign(head, { shareTitle, description, image: `${origin}/share/game-${shown}-${locale}.jpg` });
  } else {
    Object.assign(head, text(kind));
    if (kind === "products") head.rest = "products";
    if (kind === "cardMaker") head.rest = "thiep";
    if (kind === "bulk") head.rest = "so-luong-lon";
    if (kind === "home") head.jsonLd.push(shopData(origin), { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: link("") });
  }

  head.title = `${head.shareTitle} | ${SITE_NAME}`;
  head.description = `${head.description} ${ADULTS[locale]}`;
  // A page that is not for search engines names no address: previews then belong to the link as it was sent.
  head.canonical = head.isIndexed ? link(head.rest) : null;
  head.alternates = head.isIndexed ? [...LOCALES.map((language) => [language, link(head.rest, language)]), ["x-default", link(head.rest, "vi")]] : [];
  return head;
};

// The tags as [name, attributes, text].
export const headTags = (head) => {
  const named = (name, content) => ["meta", { name, content }];
  const property = (name, content) => ["meta", { property: name, content }];
  const [own, other] = head.locale === "vi" ? ["vi_VN", "en_US"] : ["en_US", "vi_VN"];
  return [
    ["title", {}, head.title],
    named("description", head.description),
    named("robots", head.isIndexed ? "index, follow, max-image-preview:large" : "noindex, nofollow"),
    head.canonical && ["link", { rel: "canonical", href: head.canonical }],
    ...head.alternates.map(([hreflang, href]) => ["link", { rel: "alternate", hreflang, href }]),
    property("og:site_name", SITE_NAME),
    property("og:type", "website"),
    property("og:title", head.shareTitle),
    property("og:description", head.description),
    head.canonical && property("og:url", head.canonical),
    property("og:image", head.image),
    property("og:image:type", "image/jpeg"),
    property("og:image:width", "1200"),
    property("og:image:height", "630"),
    property("og:image:alt", head.shareTitle),
    property("og:locale", own),
    property("og:locale:alternate", other),
    named("twitter:card", "summary_large_image"),
    named("twitter:title", head.shareTitle),
    named("twitter:description", head.description),
    named("twitter:image", head.image),
    ...head.jsonLd.map((entry) => ["script", { type: "application/ld+json" }, JSON.stringify(entry).replace(/</g, "\\u003c")]),
  ].filter(Boolean);
};

const escapeHtml = (text) => String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Each tag carries data-head, so the site can swap them while a visitor moves around (usePageHead.hook.js).
export const headHtml = (head) =>
  headTags(head)
    .map(([tag, attributes, text]) => {
      const open = [tag, ...Object.entries(attributes).map(([name, value]) => `${name}="${escapeHtml(value)}"`), "data-head"].join(" ");
      if (text === undefined) return `<${open} />`;
      return `<${open}>${tag === "script" ? text : escapeHtml(text)}</${tag}>`; // JSON-LD is not HTML text: its "<" is already written as \u003c
    })
    .join("\n    ");

export const HEAD_START = "<!--page-head-->";
export const HEAD_END = "<!--/page-head-->";

// Puts the tags into the built index.html. Untouched when the marks are missing.
export const writeHead = (html, head) => {
  const from = html.indexOf(HEAD_START);
  const to = html.indexOf(HEAD_END);
  if (from < 0 || to < from) return html;
  return (html.slice(0, from) + headHtml(head) + html.slice(to + HEAD_END.length)).replace(/<html lang="[^"]*"/, `<html lang="${head.locale}"`);
};

// Every address search engines should know.
export const sitemapXml = ({ origin, data = {} }) => {
  const { products = [], categories = [] } = data;
  const entries = [
    [""],
    ["products"],
    ...categories.filter(({ slug }) => slug).map(({ slug }) => [`products/${encodeURIComponent(slug)}`]),
    ...products.filter(({ slug }) => slug).map((product) => [productPath(product), product.updatedAt]),
    ["game"],
    ["shop3d"],
    ["thiep"],
    ["so-luong-lon"],
  ];
  const urls = entries.flatMap(([rest, changed]) => {
    const address = (locale) => escapeHtml(`${origin}/${locale}${rest && `/${rest}`}`);
    const pair = [...LOCALES.map((locale) => [locale, locale]), ["x-default", "vi"]]
      .map(([language, locale]) => `<xhtml:link rel="alternate" hreflang="${language}" href="${address(locale)}"/>`)
      .join("");
    return LOCALES.map((locale) => `  <url><loc>${address(locale)}</loc>${changed ? `<lastmod>${escapeHtml(changed)}</lastmod>` : ""}${pair}</url>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
};
