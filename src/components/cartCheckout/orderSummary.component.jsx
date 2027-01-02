import { CartContext } from "../../context/cart.context";
import { useContext, useEffect, useState } from "react";
import axios from "axios";
import VoucherPicker from "./voucherPicker.component";
import Button from "../button/button.component";
import { OfferLines } from "../offers/cart-offers.component";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../../context/user.context";
import { useLocale } from "../../context/locale.context";
import { apiUrl } from "../../utils/api.utils";
import { clearGiftDraft, useGiftDraft } from "../../hooks/useGiftDraft.hook";
import { cardProblem, isCardSeason, toGift } from "../../utils/card/card";
import { useSchedule } from "../../hooks/useSchedule.hook";
import { bookedSlot, bookedText } from "../../utils/schedule/days";
import { isPhone } from "../../utils/text.utils";
import { trackingPath } from "../../utils/order.utils";
import { formatPrice, getProductStock } from "../../utils/product.utils";

// What the order costs, and the one button that sends it. The website takes no payment: the order goes to the shop,
// which calls the buyer.
const OrderSummary = () => {
  const { cartItems, setCartItems, refreshCartItemsWithProducts, delivery, setDelivery, deliveryDay, setDeliveryDay, askDeliveryAgain, deliveryPrice, deliveryQuote, isDeliveryPending, isPricing, offers, subtotal, voucher, total } = useContext(CartContext);
  const { userInfor, isLoggedIn, updateUserInfor } = useContext(UserContext);
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [draft] = useGiftDraft();
  const schedule = useSchedule();
  const wantsDay = Boolean(deliveryDay) && Boolean(schedule?.enabled) && delivery.by === "GRAB";
  const slot = wantsDay ? bookedSlot(schedule, deliveryDay) : null;
  const gift = isCardSeason() ? toGift(draft) : undefined;
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  // Why an order was refused is over once the buyer has chosen another day or place.
  useEffect(() => setErrorMessage(""), [deliveryDay, userInfor.city, userInfor.ward]);
  const hasInvalidStock = cartItems.some((cartItem) => cartItem.quantity > getProductStock(cartItem));
  const hasReceiver = userInfor.receipentName?.trim() && userInfor.address?.trim() && isPhone(userInfor.phoneNumber);
  const missing = (hasInvalidStock && "cartStockInvalid") || (!hasReceiver && "deliveryDetailsRequired") || (!deliveryQuote && "deliveryRequired") || (!userInfor.ward?.trim() && "deliveryWardRequired") || (wantsDay && !slot && "dayRequired") || (gift && cardProblem(gift)) || (isPricing && "offerCounting");
  const canPlaceOrder = cartItems.length > 0 && !missing;

  const sendOrder = async () => {
    setErrorMessage("");
    setIsSending(true);
    try {
      const products = await Promise.all(cartItems.map(({ _id }) => axios.get(apiUrl(`/api/products/getProductById/${_id}`))));
      if (refreshCartItemsWithProducts(products.map(({ data }) => data)) > 0) return setErrorMessage(t("cartRevalidated"));
      const { data } = await axios.post(
        apiUrl("/api/orders/placeOrder"),
        { order: { userInfor, items: cartItems, total: total.toLocaleString(), deliveryQuote, voucherId: voucher?._id, gift, deliveryDay: slot || undefined } },
        { withCredentials: true }
      );
      setCartItems([]);
      clearGiftDraft();
      setDelivery();
      setDeliveryDay(null);
      if (isLoggedIn) updateUserInfor(userInfor, false); // the next order starts with this address
      return navigate(trackingPath(locale, data.trackingKey), { replace: true, state: { isNew: true } });
    } catch (error) {
      setErrorMessage(error.response?.data?.errorMessage || t("orderFailed"));
      if (error.response?.status === 409) askDeliveryAgain(); // the fee, the 4-hour offer or the code is out of date
      return undefined;
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="brand-panel p-5">
      <h2 className="mb-5 font-heading text-2xl font-bold">{t("orderSummary")}</h2>
      <VoucherPicker />
      <div className="flex flex-col gap-3">
        <div className="flex justify-between">
          <p>{t("subtotal")}</p>
          <p>{formatPrice(subtotal)}</p>
        </div>
        <OfferLines offers={offers} />
        <div className="flex justify-between">
          <p>{t("deliveryFee")}</p>
          <p>
            {isDeliveryPending ? t("deliveryFeeLater") : deliveryQuote ? formatPrice(deliveryPrice) : "-"}
          </p>
        </div>
        {slot && (
          <div className="flex justify-between gap-4">
            <p className="flex-none">{t("dayBooked")}</p>
            <p className="text-right">{bookedText(slot, t, locale)}</p>
          </div>
        )}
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
        {errorMessage && <p role="alert" className="mb-3 text-sm text-red-300">{errorMessage}</p>}
        <Button className="brand-button w-full disabled:cursor-not-allowed disabled:opacity-50" disabled={!canPlaceOrder || isSending} onClick={sendOrder}>
          {t(isSending ? "sendingOrder" : "placeOrder")}
        </Button>
        <p className="mt-3 text-sm text-soft">{t("placeOrderNote")}</p>
      </div>
    </div>
  );
};

export default OrderSummary;
