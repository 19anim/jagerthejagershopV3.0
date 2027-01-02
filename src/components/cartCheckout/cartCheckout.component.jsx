import { CartContext } from "../../context/cart.context";
import { useContext } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CartItem from "../cart-dropdown/cart-item.component";
import EstimatedTransferFee from "./estimatedTransferFee.component";
import { CartSuggestion } from "../offers/cart-offers.component";
import GiftChoice from "../card/gift-choice.component";
import ScheduleNotice from "../schedule/schedule-notice.component";
import OrderSummary from "./orderSummary.component";
import ReorderNote from "../reorder/reorder-note.component";
import { useLocale } from "../../context/locale.context";
import { useShopMode, SHOP_MODE } from "../../hooks/useShopMode.hook";

const CartCheckout = () => {
  const { cartItems } = useContext(CartContext);
  const { localize, t, locale } = useLocale();
  const { mode } = useShopMode();
  const navigate = useNavigate();
  const { state } = useLocation();
  const is3D = mode === SHOP_MODE.THREE_D;
  return (
    <section className="wrap grid items-start gap-5 py-10 lg:grid-cols-[1fr_400px]">
      <div className="grid min-w-0 gap-5">
      <div className="brand-panel p-5 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-3xl font-bold">{t("cart")}</h1>
          {is3D ? (
            <button
              onClick={() => navigate(`/${locale}/shop3d`)}
              className="inline-flex min-h-11 items-center gap-2 font-medium text-soft hover:text-cream"
            >
              <ion-icon name="arrow-back-outline"></ion-icon>
              {t("returnToShop")}
            </button>
          ) : (
            <Link to={localize("/products")} className="inline-flex min-h-11 items-center gap-2 font-medium text-soft hover:text-cream">
              <ion-icon name="arrow-back-outline"></ion-icon>
              {t("continueShopping")}
            </Link>
          )}
        </div>
        {state?.reorder && cartItems.length > 0 && <ReorderNote lines={state.reorder} />}
        {cartItems.length === 0 ? <p className="text-soft">{t("emptyCart")}</p> : <div>{cartItems.map((item) => <CartItem key={item._id} cartItem={item} size="large" />)}</div>}
        <CartSuggestion className="mt-5" />
        <ScheduleNotice className="mt-6" />
      </div>
      {cartItems.length > 0 && <GiftChoice />}
      </div>
      <div className="flex flex-col gap-5"><EstimatedTransferFee /><OrderSummary /></div>
    </section>
  );
};

export default CartCheckout;
