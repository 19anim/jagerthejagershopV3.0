// /share/p/<product>.jpg and /share/c/<category>.jpg: the preview picture of a product or a category, drawn
// when it is asked for, so new products have one at once. No price on it: apps keep pictures for weeks.
import { bottleModel } from "../../src/utils/bottle-art.js";
import { categoryKind, categoryTitle, isDrinkCategory } from "../../src/utils/category.utils.js";
import { categoryCover, categoryName } from "../../src/utils/page-head.js";
import { productTitle } from "../../src/utils/product.utils.js";
import { getCatalogue } from "../lib/catalogue.js";
import { drawPicture, kitPhoto } from "../lib/picture.js";

const MAX_PHOTO = 15_000_000;

// Only photos the shop itself has chosen are fetched.
const fetchPhoto = async (address) => {
  if (!address?.startsWith("https://")) return null;
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(6000), headers: { accept: "image/jpeg,image/png,image/webp" } });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return null;
    const photo = Buffer.from(await response.arrayBuffer());
    return photo.length > 0 && photo.length < MAX_PHOTO ? photo : null;
  } catch {
    return null;
  }
};

// The shop's own prepared photos, for a product whose photo is missing or gone.
export const standIn = (product, category) => {
  if (product && bottleModel(product)?.startsWith("cam-")) return "cam";
  const kind = categoryKind(category);
  return ["glass", "pack", "special"].includes(kind) ? kind : "goc";
};

const describe = (kind, slug, { products, categories }) => {
  if (kind === "p") {
    const product = products.find((item) => item.slug === slug);
    return product && { title: productTitle(product), note: product.vol, product, category: product.category };
  }
  const product = categoryCover(products, slug);
  const category = categories.find((item) => item.slug === slug) || product?.category;
  return category && { title: isDrinkCategory(category) ? categoryName(category) : categoryTitle(category), product, category };
};

export default async (request, context) => {
  const { origin } = new URL(request.url);
  const { kind, file } = context.params;
  const slug = decodeURIComponent(file).replace(/\.jpg$/, "");
  const find = (known) => describe(kind, slug, known);
  const data = await getCatalogue({ origin, waitMs: 5000, later: (work) => context.waitUntil?.(work), needs: (known) => Boolean(find(known)) });
  const wanted = find(data);
  if (!wanted) return new Response(null, { status: 302, headers: { location: `${origin}/share/products-vi.jpg`, "cache-control": "public, max-age=60" } });

  const { title, note, product, category } = wanted;
  let own = await fetchPhoto(product?.image);
  const spare = () => kitPhoto(standIn(product, category));
  let picture;
  try {
    picture = await drawPicture({ title, note, photo: own || (await spare()) });
  } catch {
    own = null; // a photo that cannot be read
    picture = await drawPicture({ title, note, photo: await spare() });
  }
  // A picture with a stand-in photo is tried again soon: the shop may have put the photo back.
  const keep = own ? "max-age=604800, stale-while-revalidate=2592000" : "max-age=3600, stale-while-revalidate=86400";
  return new Response(picture, {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "public, max-age=86400",
      "netlify-cdn-cache-control": `public, durable, ${keep}`,
      "netlify-vary": "query=v",
    },
  });
};

export const config = { path: "/share/:kind(p|c)/:file", method: ["GET", "HEAD"] };
