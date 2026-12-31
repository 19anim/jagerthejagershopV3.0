import { useContext } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { UserContext } from "../../context/user.context";
import { useLocale } from "../../context/locale.context";
import { useShopMode, SHOP_MODE } from "../../hooks/useShopMode.hook";
import { SHOP_LINKS } from "../../utils/shop-links";

const DELIVERY = { GRAB: "orderSentGrab", GRAB_4H: "orderSentGrab4h", GHN: "orderSentGhn" };

// After an order: its number, and what happens next. The website takes no payment, the shop calls the buyer.
const OrderSent = () => {
  const { state } = useLocation();
  const { isLoggedIn } = useContext(UserContext);
  const { localize, t, locale } = useLocale();
  const { mode } = useShopMode();
  if (!state?.orderId) return <Navigate to={localize("/cartCheckout")} replace />;

  const { orderId, phoneNumber, by, isPending } = state;
  const steps = [
    t("orderSentCall").replace("{phone}", phoneNumber),
    t(isPending ? "orderSentPayFee" : "orderSentPay"),
    t(DELIVERY[by] || DELIVERY.GRAB),
  ];
  return (
    <section className="wrap max-w-3xl py-10">
      <div className="brand-panel p-6 md:p-10">
        <h1 className="font-heading text-3xl font-bold md:text-4xl">{t("orderSentTitle")}</h1>
        <p className="mt-3 text-lg text-soft">{t("orderCode")}: <b className="tabular-nums text-cream">{orderId.slice(-6).toUpperCase()}</b></p>
        <ol className="mt-8 grid list-decimal gap-4 pl-6 text-lg marker:font-bold marker:text-mainOrange">
          {steps.map((step) => <li key={step} className="pl-2">{step}</li>)}
        </ol>
        <div className="mt-9 flex flex-wrap gap-3">
          {isLoggedIn ? (
            <Link className="brand-button" to={localize(`/user/orders/orderDetail/${orderId}`)}>{t("orderSentView")}</Link>
          ) : (
            <Link className="brand-button" to={mode === SHOP_MODE.THREE_D ? `/${locale}/shop3d` : localize("/products")}>{t("continueShopping")}</Link>
          )}
          <a className="brand-button-outline" href={SHOP_LINKS.find(({ name }) => name === "phone").href}>{t("callShop")}</a>
        </div>
      </div>
    </section>
  );
};

export default OrderSent;
