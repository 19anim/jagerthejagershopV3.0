import { useContext } from "react";
import { Link } from "react-router-dom";
import CartItem from "./cart-item.component";
import { CartSuggestion, OfferLines } from "../offers/cart-offers.component";
import ScheduleNotice from "../schedule/schedule-notice.component";
import RunnerImage from "../game/runner-image.component";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { formatPrice } from "../../utils/product.utils";

// `inStore`: opened over the 3D shop, where browsing on just means closing the drawer.
const CartDropdown = ({ inStore = false }) => {
  const { cartItems, goodsTotal, isCartOpen, offers, toggleIsCartOpen } = useContext(CartContext);
  const { localize, t } = useLocale();
  const { enabled, rewardsEnabled } = useGameConfig();
  const isEmpty = cartItems.length === 0;

  return (
    <>
      {isCartOpen && <button aria-label={t("close")} className="fixed inset-0 z-40 bg-black/60" onClick={toggleIsCartOpen} />}
      {/* `invisible` keeps the closed drawer out of the tab order. */}
      <aside
        aria-label={t("cart")}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-mainGreen text-cream transition-[transform,visibility] duration-300 ${isCartOpen ? "translate-x-0" : "invisible translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-edge px-5 py-4">
          <h2 className="font-heading text-2xl font-bold">{t("cart")}</h2>
          <button className="grid size-11 place-items-center rounded-full text-3xl hover:bg-raise" onClick={toggleIsCartOpen} aria-label={t("close")}>
            <ion-icon name="close-outline"></ion-icon>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {isEmpty ? <p className="text-soft">{t("emptyCart")}</p> : cartItems.map((item) => <CartItem key={item._id} cartItem={item} />)}
          <CartSuggestion className="mt-4" />
        </div>
        <div className="border-t border-edge p-5">
          {isEmpty && inStore ? (
            <button type="button" onClick={toggleIsCartOpen} className="brand-button w-full">{t("keepBrowsing")}</button>
          ) : isEmpty ? (
            <Link to={localize("/products")} onClick={toggleIsCartOpen} className="brand-button w-full">{t("viewProducts")}</Link>
          ) : (
            <>
              <OfferLines offers={offers} className="mb-2 text-sm text-soft" />
              <p className="mb-4 flex justify-between text-lg font-bold">
                <span>{t("total")}</span>
                <span className="tabular-nums">{formatPrice(goodsTotal)}</span>
              </p>
              {enabled && rewardsEnabled && (
                <Link to={localize("/game")} onClick={toggleIsCartOpen} className="mb-4 flex items-center gap-3 rounded-[14px] bg-[#46101a] px-4 py-2 font-semibold text-[#ffc65a]">
                  <RunnerImage name="deer" running className="h-12 flex-none" />
                  {t("gameCartHint")}
                </Link>
              )}
              <ScheduleNotice className="mb-4" />
              <Link to={localize("/cartCheckout")} onClick={toggleIsCartOpen} className="brand-button w-full">{t("checkout")}</Link>
            </>
          )}
        </div>
      </aside>
    </>
  );
};

export default CartDropdown;
