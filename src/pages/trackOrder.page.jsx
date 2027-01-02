import { Suspense, lazy, useContext, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { OfferLines } from "../components/offers/cart-offers.component";
import OrderProgress from "../components/orderHistory/orderProgress.component";
import ProductPhoto from "../components/product-photo/product-photo.component";
import ReorderButton from "../components/reorder/reorder-button.component";
import OrderReviews from "../components/reviews/order-reviews.component";
import { UserContext } from "../context/user.context";
import { useLocale } from "../context/locale.context";
import { orderApi } from "../services/order.api";
import { currentStatus, orderCode, paymentText } from "../utils/order.utils";
import { formatPrice, productTitle } from "../utils/product.utils";
import { canReorder } from "../utils/reorder";
import { SHOP_LINKS } from "../utils/shop-links";

const CardShare = lazy(() => import("../components/card/card-share.component"));
const REFRESH_MS = 60000;

const Line = ({ label, children }) => <div className="flex justify-between gap-4"><dt className="flex-none text-soft">{label}</dt><dd className="text-right tabular-nums">{children}</dd></div>;

// One order behind its private link, for buyers with and without an account. Also where a buyer lands after ordering.
const TrackOrderPage = () => {
  const { key } = useParams();
  const { state } = useLocation();
  const { isLoggedIn, isAdmin } = useContext(UserContext);
  const { localize, t } = useLocale();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  // The buyer arrives from the bottom of the long checkout page.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [key]);

  // Kept fresh while the page is looked at, so the buyer sees the shop's next step without reloading.
  useEffect(() => {
    let isCurrent = true;
    const load = () => {
      if (document.hidden) return;
      orderApi
        .track(key)
        .then((data) => {
          if (!isCurrent) return;
          setOrder({ ...data, trackingKey: key });
          setError("");
        })
        .catch((failure) => isCurrent && setError(failure.response?.status === 404 ? "orderNotFound" : "orderLoadFailed"));
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      isCurrent = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [key]);

  const call = <a className="brand-button-outline" href={SHOP_LINKS.find(({ name }) => name === "phone").href}>{t("callShop")}</a>;
  if (!order) {
    return (
      <section className="wrap max-w-3xl py-10">
        <div className="brand-panel p-6 md:p-10">
          <h1 className="font-heading text-3xl font-bold">{t(error || "orderLoading")}</h1>
          {error && <div className="mt-6">{call}</div>}
        </div>
      </section>
    );
  }

  const { items, total, shippingFee, shippingPending, offers, voucherCode, voucherDiscount, paymentMethod, receipentName, phone, ward, city, gift } = order;
  const status = currentStatus(order);
  const isOver = canReorder(status);
  const canReview = status === "COMPLETED" && !isAdmin;
  const nextClass = gift || isOver ? "brand-button-outline" : "brand-button";
  return (
    <section className="wrap grid max-w-5xl items-start gap-5 py-10 lg:grid-cols-[1fr_380px]">
      <div className="grid min-w-0 gap-5">
      <div className="brand-panel min-w-0 p-6 md:p-10">
        <h1 className="font-heading text-3xl font-bold md:text-4xl">{t(state?.isNew ? "orderSentTitle" : "orderTrackTitle")}</h1>
        <p className="mb-6 mt-2 text-lg text-soft">{t("orderCode")}: <b className="tabular-nums text-cream">{orderCode(order)}</b></p>
        <OrderProgress order={order} />
        {error && <p className="mt-5 text-sm text-soft">{t("orderStale")}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          {isOver && <ReorderButton items={items} />}
          {canReview && <a className="brand-button-outline" href="#danh-gia">{t("reviews")}</a>}
          {gift && <a className={isOver ? "brand-button-outline" : "brand-button"} href="#thiep">{t("cardSend")}</a>}
          {isLoggedIn && !isAdmin && <Link className={nextClass} to={localize("/user/orders")}>{t("myOrders")}</Link>}
          {!isLoggedIn && <Link className={nextClass} to={localize("/products")}>{t("continueShopping")}</Link>}
          {call}
        </div>
      </div>
      {canReview && <OrderReviews source={{ trackingKey: key }} />}
      {gift && <Suspense fallback={null}><CardShare gift={gift} /></Suspense>}
      </div>
      <div className="brand-panel min-w-0 p-6">
        <h2 className="mb-5 font-heading text-2xl font-bold">{t("orderSummary")}</h2>
        <ul className="grid gap-4">
          {items.filter(({ item }) => item).map(({ item, quantity }) => (
            <li key={item._id} className="flex items-center gap-4">
              <div className="size-16 flex-none overflow-hidden rounded-[14px]"><ProductPhoto image={item.image} alt={productTitle(item)} variant="thumbnail" compact /></div>
              <p className="min-w-0"><b>{productTitle(item)}</b><span className="block text-sm text-soft">{item.vol && `${item.vol}, `}{t("quantity").toLowerCase()} {quantity}</span></p>
            </li>
          ))}
        </ul>
        {offers?.length > 0 && <div className="mt-5 grid gap-3 border-t border-edge pt-5"><OfferLines offers={offers} /></div>}
        <dl className="mt-5 grid gap-3 border-t border-edge pt-5">
          <Line label={t("deliveryFee")}>{shippingPending ? t("deliveryFeeLater") : formatPrice(shippingFee)}</Line>
          {voucherCode && <Line label={t("voucherOff")}>-{formatPrice(voucherDiscount)}</Line>}
          <Line label={t("total")}><b>{total} VNĐ</b></Line>
          <Line label={t("paymentMethod")}>{paymentText(paymentMethod, t)}</Line>
          <Line label={t("recipientName")}>{receipentName}{!gift && <span className="block text-sm text-soft">{phone}</span>}</Line>
          <Line label={t("deliveryAddress")}>{[ward, city].filter(Boolean).join(", ")}</Line>
        </dl>
      </div>
    </section>
  );
};

export default TrackOrderPage;
