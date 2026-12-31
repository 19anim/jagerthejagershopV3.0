import { useContext, useEffect, useState } from "react";
import VoucherCode from "./voucherCode.component";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { gameApi } from "../../services/game.api";
import { rewardText } from "../../utils/game/rewards";
import { formatPrice } from "../../utils/product.utils";

// A box to type a code, and the signed-in buyer's unused codes for this cart. The best one is chosen for them; the
// server checks it again when the order is placed.
const VoucherPicker = () => {
  const { cartItems, cartKey, deliveryPrice, isDeliveryPending, voucher, setVoucher } = useContext(CartContext);
  const { isLoggedIn } = useContext(UserContext);
  const { t } = useLocale();
  const [vouchers, setVouchers] = useState([]);

  useEffect(() => {
    if (!isLoggedIn || cartItems.length === 0) {
      setVouchers([]);
      return undefined;
    }
    let alive = true;
    gameApi
      .vouchersForCart(cartItems, deliveryPrice)
      .then((list) => {
        if (!alive || !Array.isArray(list)) return;
        setVouchers(list);
        if (list[0]?.discount > 0) setVoucher(list[0]);
      })
      .catch(() => alive && setVouchers([])); // buying without a code still works
    return () => {
      alive = false;
    };
  }, [isLoggedIn, cartKey]);

  const why = ({ reason, minOrder }) => (reason === "MIN_ORDER" ? t("voucherMinOrderLeft").replace("{amount}", formatPrice(minOrder)) : reason && t("voucherNotForCart"));
  // Before the fee is known a shipping code takes off nothing yet, but it is not useless.
  const isWaiting = ({ type, reason }) => type === "SHIPPING" && !reason && deliveryPrice === 0;
  const waiting = t(isDeliveryPending ? "voucherShippingPending" : "deliveryRequired");

  // Chooses the code that was typed, or answers why it takes nothing off.
  const applyTyped = (typed) => {
    setVouchers([typed, ...vouchers.filter(({ _id }) => _id !== typed._id)]);
    if (typed.discount > 0) return setVoucher(typed);
    return why(typed) || waiting;
  };

  return (
    <>
      <VoucherCode onFound={applyTyped} />
      {vouchers.length > 0 && (
        <fieldset className="mb-5 grid gap-2">
          <legend className="mb-2 font-semibold">{t("voucherYoursPick")}</legend>
          {[...vouchers, null].map((one) => (
            <label key={one?._id || "none"} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border border-edge px-4 py-2 has-[:checked]:border-mainOrange has-[:checked]:bg-white/5 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
              <input type="radio" name="voucher" className="size-5 flex-none accent-mainOrange" disabled={Boolean(one && !one.discount)} checked={(voucher?._id || null) === (one?._id || null)} onChange={() => setVoucher(one)} />
              {one ? (
                <span>
                  <b className="tabular-nums">{one.code}</b>
                  <span className="block text-sm text-soft">{rewardText(one, t)}{(why(one) || isWaiting(one)) && `. ${why(one) || waiting}`}</span>
                </span>
              ) : t("voucherNone")}
            </label>
          ))}
        </fieldset>
      )}
    </>
  );
};

export default VoucherPicker;
