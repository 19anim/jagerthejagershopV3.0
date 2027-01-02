import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Stars from "./stars.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { errorText } from "../../services/game.api";
import { reviewApi } from "../../services/review.api";
import { productTitle } from "../../utils/product.utils";

const LIMITS = { name: 30, text: 600 };
const STATUS_TEXT = { PENDING: "reviewPending", APPROVED: "reviewApproved" };

const ReviewForm = ({ product, review, name, onSave, onCancel }) => {
  const { t } = useLocale();
  const [draft, setDraft] = useState({ stars: review?.stars || 0, name: review?.name, text: review?.text || "" });
  const shownName = draft.name ?? name;
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const set = (change) => {
    setProblem("");
    setDraft({ ...draft, ...change });
  };
  const save = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setProblem("");
    try {
      await onSave({ ...draft, name: shownName });
    } catch (error) {
      setProblem(errorText(error, t("reviewSaveFailed")));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save}>
      <fieldset>
        <legend className="sr-only">{t("reviewStarsFor").replace("{product}", productTitle(product))}</legend>
        <div className="star-pick">
          {[1, 2, 3, 4, 5].map((stars) => (
            <label key={stars}>
              <input type="radio" name={`stars-${product._id}`} aria-label={t("reviewStarsOf").replace("{n}", stars)} checked={draft.stars === stars} onChange={() => set({ stars })} />
              <span aria-hidden="true" className="stars stars-one" style={{ "--fill": stars <= draft.stars ? "100%" : "0%" }} />
            </label>
          ))}
        </div>
      </fieldset>
      {draft.stars > 0 && (
        <div className="mt-4 grid gap-4">
          <label className="grid gap-1.5 text-sm text-soft">
            {t("reviewText")}
            <textarea rows={4} className="field w-full !py-3 text-base" maxLength={LIMITS.text} value={draft.text} onChange={({ target }) => set({ text: target.value })} />
          </label>
          <label className="grid gap-1.5 text-sm text-soft">
            {t("reviewName")}
            <input className="field w-full text-base sm:max-w-xs" maxLength={LIMITS.name} required autoComplete="nickname" value={shownName} onChange={({ target }) => set({ name: target.value })} />
          </label>
          <p className="text-sm text-soft">{t(review?.status === "APPROVED" ? "reviewEditNote" : "reviewPublicNote")}</p>
          {problem && <p role="alert" className="text-sm text-[var(--warn)]">{problem}</p>}
          <div className="flex flex-wrap gap-3">
            <button className="brand-button" disabled={isSaving}>{t(isSaving ? "reviewSending" : review ? "reviewSaveEdit" : "reviewSend")}</button>
            {onCancel && <button type="button" className="brand-button-outline" onClick={onCancel}>{t("cancel")}</button>}
          </div>
        </div>
      )}
    </form>
  );
};

const WrittenReview = ({ review, onEdit }) => {
  const { locale, t } = useLocale();
  const { stars, name, text, status, hideReason, reply, editUntil, canChange } = review;
  return (
    <div>
      <Stars value={stars} className="text-xl" />
      <p className="mt-1 font-semibold">{name}</p>
      {text && <p className="review-text mt-1">{text}</p>}
      {reply && <p className="review-text mt-3 rounded-[14px] bg-raise p-4"><b className="block text-sm">{t("reviewReply")}</b>{reply}</p>}
      <p role="status" className="mt-3 text-sm text-soft">
        {status === "HIDDEN" ? t("reviewHidden").replace("{reason}", t(`reviewHide_${hideReason}`).toLowerCase()) : t(STATUS_TEXT[status])}
      </p>
      {canChange && (
        <button type="button" className="min-h-11 text-left text-sm font-semibold underline underline-offset-4" onClick={onEdit}>
          {t("reviewEdit").replace("{date}", new Date(editUntil).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-GB"))}
        </button>
      )}
    </div>
  );
};

// On a delivered order: one review for each product in it. `source` is { trackingKey } or { orderId }, see review.api.
// `embedded`: inside a panel already.
const OrderReviews = ({ source, embedded = false }) => {
  const { t } = useLocale();
  const { hash } = useLocation();
  const [items, setItems] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState(""); // typed once, offered for the other products of the order
  const root = useRef(null);
  const id = source.orderId || source.trackingKey;

  useEffect(() => {
    let isCurrent = true;
    setHasFailed(false);
    reviewApi.order(source).then((data) => isCurrent && setItems(data.items), () => isCurrent && setHasFailed(true));
    return () => {
      isCurrent = false;
    };
  }, [id, attempt]);

  const isReady = items?.length > 0;
  useEffect(() => {
    if (isReady && hash === "#danh-gia") root.current.scrollIntoView();
  }, [isReady]);

  if (hasFailed) return <p className="text-soft">{t("reviewLoadFailed")} <button type="button" className="min-h-11 font-semibold text-cream underline underline-offset-4" onClick={() => setAttempt(attempt + 1)}>{t("retry")}</button></p>;
  if (!isReady) return null;

  const save = async (product, draft) => {
    const review = await reviewApi.save(source, product._id, draft);
    setItems((all) => all.map((one) => (one.product._id === product._id ? { ...one, review } : one)));
    setName(review.name);
    setEditing(null);
  };

  return (
    <section ref={root} id="danh-gia" className={`min-w-0 scroll-mt-24 ${embedded ? "border-b border-edge pb-8" : "brand-panel p-6 md:p-10"}`} aria-labelledby="order-review-title">
      <h2 id="order-review-title" className="font-heading text-2xl font-bold md:text-3xl">{t("reviewInvite")}</h2>
      <p className="mt-2 max-w-[60ch] text-soft">{t("reviewInviteBody")}</p>
      <ul className="mt-6">
        {items.map(({ product, review }) => (
          <li key={product._id} className="grid grid-cols-[64px_1fr] gap-4 border-t border-edge py-6 last:pb-0">
            <div className="size-16 overflow-hidden rounded-[14px]"><ProductPhoto image={product.image} variant="thumbnail" compact /></div>
            <div className="min-w-0">
              <h3 className="mb-1 font-semibold">{productTitle(product)} <span className="font-normal text-soft">{product.vol}</span></h3>
              {review && editing !== product._id ? (
                <WrittenReview review={review} onEdit={() => setEditing(product._id)} />
              ) : (
                <ReviewForm product={product} review={review} name={name} onSave={(draft) => save(product, draft)} onCancel={review && (() => setEditing(null))} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default OrderReviews;
