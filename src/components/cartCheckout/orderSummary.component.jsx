import { CartContext } from "../../context/cart.context";
import { useContext } from "react";
import VoucherPicker from "./voucherPicker.component";
import Button from "../button/button.component";
import { Link } from "react-router-dom";
import { UserContext } from "../../context/user.context";
import { useLocale } from "../../context/locale.context";
import { isPhone } from "../../utils/text.utils";
import { formatPrice, getProductStock } from "../../utils/product.utils";

const OrderSummary = () => {
  const { cartItems, deliveryPrice, deliveryQuote, isDeliveryPending, subtotal, voucher, total } = useContext(CartContext);
  const { userInfor } = useContext(UserContext);
  const { localize, t } = useLocale();
  const hasInvalidStock = cartItems.some((cartItem) => cartItem.quantity > getProductStock(cartItem));
  const hasReceiver = userInfor.receipentName?.trim() && userInfor.address?.trim() && isPhone(userInfor.phoneNumber);
  const missing = (hasInvalidStock && "cartStockInvalid") || (!hasReceiver && "deliveryDetailsRequired") || (!deliveryQuote && "deliveryRequired") || (!userInfor.ward?.trim() && "deliveryWardRequired");
  const canPlaceOrder = cartItems.length > 0 && !missing;

  return (
    <div className="brand-panel p-5">
      <h2 className="mb-5 font-heading text-2xl font-bold">{t("orderSummary")}</h2>
      <VoucherPicker />
      <div className="flex flex-col gap-3">
        <div className="flex justify-between">
          <p>{t("subtotal")}</p>
          <p>{formatPrice(subtotal)}</p>
        </div>
        <div className="flex justify-between">
          <p>{t("deliveryFee")}</p>
          <p>
            {isDeliveryPending ? t("deliveryFeeLater") : deliveryQuote ? formatPrice(deliveryPrice) : "-"}
          </p>
        </div>
        {voucher?.discount > 0 && (
          <div className="flex justify-between">
            <p>{t("voucherOff")}</p>
            <p>-{formatPrice(voucher.discount)}</p>
          </div>
        )}
        <hr className="border-edge" />
        <div className="flex justify-between">
          <p>
            <strong>{t("total")}</strong>
            {isDeliveryPending && <span className="block text-sm text-soft">{t("deliveryNotIncluded")}</span>}
          </p>
          <p>
            <strong>
              {formatPrice(total)}
            </strong>
          </p>
        </div>
      </div>
      <div className="mt-5">
        {!canPlaceOrder && cartItems.length > 0 && (
          <p className="mb-3 text-sm text-red-300">
            {t(missing)}
          </p>
        )}
        {canPlaceOrder ? (
          <Link to={localize("/cartCheckout/placeOrder")}>
            <Button>{t("placeOrder")}</Button>
          </Link>
        ) : (
          <button className="brand-button w-full cursor-not-allowed opacity-50" disabled>
            {t("placeOrder")}
          </button>
        )}
      </div>
    </div>
  );
};

export default OrderSummary;
