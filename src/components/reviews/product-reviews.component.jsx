import { useEffect, useState } from "react";
import Stars, { averageText } from "./stars.component";
import { useLocale } from "../../context/locale.context";
import { reviewApi } from "../../services/review.api";

const countText = (count, t) => t(count === 1 ? "reviewCountOne" : "reviewCount").replace("{n}", count);

// Beside the price, with a jump to the reviews further down.
export const ProductRating = ({ rating }) => {
  const { locale, t } = useLocale();
  if (!rating?.count) return null;
  return (
    <a href="#danh-gia" className="mt-3 inline-flex min-h-11 items-center gap-2 hover:underline hover:underline-offset-4">
      <Stars value={rating.average} className="text-lg" />
      <b className="tabular-nums">{averageText(rating.average, locale)}</b>
      <span className="text-soft">{countText(rating.count, t)}</span>
    </a>
  );
};

// What buyers wrote about one product. The page leaves it out while there is nothing to read.
const ProductReviews = ({ product }) => {
  const { locale, t } = useLocale();
  const [{ rating, reviews, hasMore }, setPage] = useState({ rating: product.rating, reviews: [], hasMore: false });
  const [status, setStatus] = useState("loading");

  const load = async (before, isCurrent = () => true) => {
    setStatus("loading");
    try {
      const next = await reviewApi.product(product._id, before.length);
      if (!isCurrent()) return;
      const known = new Set(before.map(({ _id }) => _id)); // one may have been approved in between
      setPage({ ...next, reviews: [...before, ...next.reviews.filter(({ _id }) => !known.has(_id))] });
      setStatus("");
    } catch {
      if (isCurrent()) setStatus("failed");
    }
  };
  useEffect(() => {
    let isCurrent = true;
    load([], () => isCurrent);
    return () => {
      isCurrent = false;
    };
  }, [product._id]);

  if (!rating?.count) return null;
  return (
    <section id="danh-gia" className="mt-20 grid scroll-mt-24 items-start gap-x-14 gap-y-7 md:grid-cols-[260px_1fr]" aria-labelledby="review-title">
      <div>
        <h2 id="review-title" className="font-heading text-3xl font-bold">{t("reviews")}</h2>
        <p className="mt-4 font-heading text-6xl font-extrabold tabular-nums">{averageText(rating.average, locale)}</p>
        <Stars value={rating.average} className="mt-2 text-2xl" />
        <p className="mt-2">{countText(rating.count, t)}</p>
        <p className="mt-1 text-sm text-soft">{t("reviewsWho")}</p>
      </div>
      <div>
        <ul>
          {reviews.map(({ _id, stars, name, text, reply, writtenAt }) => (
            <li key={_id} className="border-t border-edge py-6 first:border-0 first:pt-0">
              <Stars value={stars} />
              <p className="mt-1"><b>{name}</b> <span className="text-sm text-soft">{new Date(writtenAt).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-GB")}</span></p>
              {text && <p className="review-text mt-2 max-w-[65ch]">{text}</p>}
              {reply && (
                <div className="mt-4 max-w-[65ch] rounded-[14px] bg-surface p-4">
                  <b className="text-sm">{t("reviewReply")}</b>
                  <p className="review-text mt-1 text-soft">{reply}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
        {status === "failed" && <p role="alert" className="text-soft">{t("reviewLoadFailed")} <button type="button" className="min-h-11 font-semibold text-cream underline underline-offset-4" onClick={() => load(reviews)}>{t("retry")}</button></p>}
        {hasMore && status !== "failed" && <button type="button" className="brand-button-outline" disabled={status === "loading"} onClick={() => load(reviews)}>{t("reviewMore")}</button>}
      </div>
    </section>
  );
};

export default ProductReviews;
