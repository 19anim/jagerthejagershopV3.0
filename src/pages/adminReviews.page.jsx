import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Stars from "../components/reviews/stars.component";
import { useLocale } from "../context/locale.context";
import { errorText } from "../services/game.api";
import { reviewApi } from "../services/review.api";
import { productTitle } from "../utils/product.utils";

const STATUSES = ["PENDING", "APPROVED", "HIDDEN"];
const REASONS = ["SPAM", "ABUSE", "PRIVATE", "OFF_TOPIC"];
const PILL = "min-h-11 rounded-full border border-edge px-4 font-semibold hover:border-mainOrange";

const ReviewRow = ({ review, onDone }) => {
  const { t } = useLocale();
  const [open, setOpen] = useState(""); // "hide" or "reply"
  const [reply, setReply] = useState(review.reply);
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { _id, product, order, stars, name, text, status, hideReason, version, writtenAt } = review;

  const run = async (work) => {
    setIsBusy(true);
    setProblem("");
    try {
      const changed = await work();
      setOpen("");
      onDone(changed);
    } catch (error) {
      setProblem(errorText(error, t("adminReviewsFailed")));
    } finally {
      setIsBusy(false);
    }
  };
  const move = (change) => run(() => reviewApi.moderate(_id, { version, ...change }));
  const sendReply = (event) => {
    event.preventDefault();
    run(() => reviewApi.reply(_id, reply));
  };
  const toggle = (part) => setOpen(open === part ? "" : part);

  return (
    <li className="brand-panel p-5 md:p-7">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Stars value={stars} className="text-xl" />
        <b>{product ? [productTitle(product), product.vol].filter(Boolean).join(" ") : "-"}</b>
      </div>
      <p className="mt-1 text-sm text-soft">
        {new Date(writtenAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}{version > 1 && ` (${t("adminReviewEdited")})`}
        <Link className="ml-3 underline underline-offset-4" to={`/admin/orders/${order._id}`}>{t("orderCode")} {order.code}</Link>
      </p>
      <p className="mt-4 font-semibold">{name}</p>
      <p className={`review-text mt-1 max-w-[72ch] ${text ? "" : "text-soft"}`}>{text || t("adminReviewNoText")}</p>
      {review.reply && open !== "reply" && <p className="review-text mt-4 max-w-[72ch] rounded-[14px] bg-raise p-4"><b className="block text-sm">{t("reviewReply")}</b>{review.reply}</p>}
      {hideReason && <p className="mt-4 text-sm text-[var(--warn)]">{t(`reviewHide_${hideReason}`)}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        {status !== "APPROVED" && <button type="button" className="brand-button" disabled={isBusy} onClick={() => move({ status: "APPROVED" })}>{t("adminReviewApprove")}</button>}
        {status !== "HIDDEN" && <button type="button" className="brand-button-outline" aria-expanded={open === "hide"} disabled={isBusy} onClick={() => toggle("hide")}>{t("adminReviewHide")}</button>}
        {status !== "HIDDEN" && <button type="button" className="brand-button-outline" aria-expanded={open === "reply"} disabled={isBusy} onClick={() => toggle("reply")}>{t(review.reply ? "adminReviewReplyEdit" : "adminReviewReply")}</button>}
      </div>
      {open === "hide" && (
        <div className="mt-4" role="group" aria-label={t("adminReviewWhy")}>
          <p className="mb-2 text-sm text-soft">{t("adminReviewWhy")}</p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((reason) => <button key={reason} type="button" className={PILL} disabled={isBusy} onClick={() => move({ status: "HIDDEN", reason })}>{t(`reviewHide_${reason}`)}</button>)}
          </div>
        </div>
      )}
      {open === "reply" && (
        <form className="mt-4 grid max-w-[72ch] gap-3" onSubmit={sendReply}>
          <label className="grid gap-1.5 text-sm text-soft">
            {t("adminReviewReplyLabel")}
            <textarea rows={3} className="field w-full !py-3 text-base" maxLength={600} value={reply} onChange={({ target }) => setReply(target.value)} />
          </label>
          <div><button className="brand-button" disabled={isBusy}>{t("save")}</button></div>
        </form>
      )}
      {problem && <p role="alert" className="mt-4 text-sm text-[var(--warn)]">{problem}</p>}
    </li>
  );
};

// Where the shop reads reviews before they are public. They come by time only: no way to sort or filter by stars.
const AdminReviewsPage = () => {
  const { t } = useLocale();
  const [params, setParams] = useSearchParams();
  const status = STATUSES.includes(params.get("status")) ? params.get("status") : "PENDING";
  const page = Number(params.get("page")) || 1;
  const [list, setList] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    setList((old) => old && { ...old, reviews: null });
    setHasFailed(false);
    reviewApi.list(status, page).then((data) => isCurrent && setList(data), () => isCurrent && setHasFailed(true));
    return () => {
      isCurrent = false;
    };
  }, [status, page]);

  // One that changed its place leaves this list; the numbers on the tabs follow.
  const update = (changed) =>
    setList((old) =>
      changed.status === status
        ? { ...old, reviews: old.reviews.map((one) => (one._id === changed._id ? changed : one)) }
        : {
            ...old,
            reviews: old.reviews.filter(({ _id }) => _id !== changed._id),
            counts: { ...old.counts, [status]: old.counts[status] - 1, [changed.status]: old.counts[changed.status] + 1 },
          }
    );

  return (
    <section className="wrap max-w-4xl py-10">
      <h1 className="section-title">{t("adminReviews")}</h1>
      <p className="mb-7 mt-4 max-w-[72ch] text-soft">{t("adminReviewsBody")}</p>
      <div className="mb-6 flex flex-wrap gap-2">
        {STATUSES.map((one) => (
          <button key={one} type="button" aria-pressed={status === one} className={`${PILL} aria-pressed:bg-cream aria-pressed:text-night`} onClick={() => setParams({ status: one })}>
            {t(`adminReviews_${one}`)}{list && <span className="ml-2 tabular-nums">{list.counts[one]}</span>}
          </button>
        ))}
      </div>
      {hasFailed && <p role="alert">{t("adminReviewsFailed")}</p>}
      {list?.reviews?.length === 0 && <p className="brand-panel p-6 text-soft">{t("adminReviewsEmpty")}</p>}
      <ul className="grid gap-5">{list?.reviews?.map((review) => <ReviewRow key={review._id} review={review} onDone={update} />)}</ul>
      {list?.pages > 1 && (
        <div className="mt-7 flex items-center justify-between gap-3">
          <button type="button" className="brand-button-outline" disabled={page <= 1} onClick={() => setParams({ status, page: page - 1 })}>{t("previousPage")}</button>
          <p className="text-sm text-soft">{t("page")} {page} / {list.pages}</p>
          <button type="button" className="brand-button-outline" disabled={page >= list.pages} onClick={() => setParams({ status, page: page + 1 })}>{t("nextPage")}</button>
        </div>
      )}
    </section>
  );
};

export default AdminReviewsPage;
