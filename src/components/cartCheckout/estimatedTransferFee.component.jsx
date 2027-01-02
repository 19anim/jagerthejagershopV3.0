import { useContext, useEffect, useState } from "react";
import FloattingInput from "../floatting-input/floatting-input.component";
import DayChoice from "../schedule/day-choice.component";
import AreaFields from "../ward-picker/area-fields.component";
import { CartContext } from "../../context/cart.context";
import { UserContext } from "../../context/user.context";
import { useLocale } from "../../context/locale.context";
import { refreshSchedule, useSchedule } from "../../hooks/useSchedule.hook";
import { deliveryApi } from "../../services/delivery.api";
import { formatPrice } from "../../utils/product.utils";
import { lastOrderText, withDay } from "../../utils/schedule/days";
import { CITY, isCity } from "../../utils/ward.utils";

const toDelivery = ({ deliveryPrice, quote, isPending, by, grams }) => ({ price: deliveryPrice, quote, isPending, by, grams });
// The 4-hour delivery is for now: with a chosen day Grab is called for that time, at the price of the fast one.
const pick = ({ fast, slow }, wantsSlow, day) => (wantsSlow && slow?.open && !day ? slow : fast);

const FIELDS = [["recipientName", "receipentName", "name"], ["phoneNumber", "phoneNumber", "tel"], ["streetAddress", "address", "street-address"]];

// Who receives the goods and where. The fee is asked for as soon as the place is known, and again when the
// goods change, because GHN counts their weight. Near the shop the buyer may choose the cheaper delivery within
// 4 hours, during the hours when the shop takes it, or a day when the owner has opened that.
const EstimatedTransferFee = () => {
  const { cartItems, delivery, setDelivery, deliveryDay, setDeliveryDay, deliveryAsk, askDeliveryAgain } = useContext(CartContext);
  const { userInfor, setUserInfor } = useContext(UserContext);
  const [status, setStatus] = useState("");
  const [wantsSlow, setWantsSlow] = useState(delivery.by === "GRAB_4H");
  const { t, locale } = useLocale();
  const schedule = useSchedule({ isFresh: true });
  const isInCity = isCity(userInfor.city);
  const city = isInCity ? CITY : userInfor.city;
  const ward = isInCity ? userInfor.ward || "" : ""; // elsewhere it does not change the fee
  // Without the word for its kind it is an old name typed by hand: the buyer picks the new one first.
  const isPlaceKnown = !isInCity || /^(Phường|Xã|Đặc khu) /.test(ward);
  const key = [city, ward, ...cartItems.map(({ _id, quantity }) => `${_id}:${quantity}`)].join("|");

  useEffect(() => {
    if (delivery.key !== key) setDelivery(); // that fee was for another place or other goods
    if (!isPlaceKnown || cartItems.length === 0) {
      setStatus("");
      return undefined;
    }
    let isCurrent = true;
    setStatus("calculating");
    deliveryApi
      .estimate({ city, ward }, cartItems)
      .then(({ slow, ...fast }) => {
        if (!isCurrent) return;
        setDelivery({ ...toDelivery(pick({ fast, slow }, wantsSlow, deliveryDay)), fast, slow, key });
        setStatus("");
      })
      .catch((error) => {
        if (!isCurrent) return;
        setDelivery();
        setStatus(error.response?.status === 400 ? "deliveryRequired" : "deliveryFeeError");
      });
    return () => {
      isCurrent = false;
    };
  }, [key, deliveryAsk]);
  // An order was refused: the days may have changed as well.
  useEffect(() => {
    if (deliveryAsk > 0) refreshSchedule();
  }, [deliveryAsk]);

  const choose = (option) => {
    setWantsSlow(option === delivery.slow);
    setDelivery({ ...delivery, ...toDelivery(option) });
  };
  const chooseDay = (day) => {
    setDeliveryDay(day);
    setDelivery({ ...delivery, ...toDelivery(pick(delivery, wantsSlow, day)) });
  };
  const change = (fields) => setUserInfor({ ...userInfor, ...fields });
  const isGhn = delivery.quote ? delivery.by === "GHN" : !isInCity;
  const canChooseDay = !status && Boolean(schedule?.enabled) && Boolean(delivery.quote) && !isGhn;
  const hasDay = canChooseDay && Boolean(deliveryDay);

  return (
    <div className="brand-panel p-5">
      <h2 className="mb-5 font-heading text-2xl font-bold">{t("deliveryDetails")}</h2>
      <div className="flex flex-col gap-5">
        {FIELDS.map(([label, name, autoComplete]) => (
          <FloattingInput key={name} labelName={t(label)} inputOption={{ type: name === "phoneNumber" ? "tel" : "text", name, autoComplete, onChange: ({ target }) => change({ [name]: target.value }), value: userInfor[name] || "" }} />
        ))}
        <AreaFields city={userInfor.city} ward={userInfor.ward || ""} onChange={change} />
        {canChooseDay && <DayChoice schedule={schedule} chosen={deliveryDay} onChange={chooseDay} />}
        {!canChooseDay && schedule?.reopensOn && <p>{withDay("dayReopens", schedule.reopensOn, t, locale)}</p>}
        {!status && delivery.slow && !hasDay && (
          <fieldset className="grid gap-2">
            <legend className="mb-2 font-semibold">{t("deliverySpeed")}</legend>
            {[delivery.fast, delivery.slow].map((option) => {
              const isSlow = option === delivery.slow;
              const hours = isSlow && t(option.isDayOff ? "daySlowOff" : option.open ? "deliverySlowBody" : "deliverySlowClosed").replace("{from}", option.from).replace("{until}", option.until);
              return (
                <label key={option.by} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border border-edge px-4 py-2 has-[:checked]:border-mainOrange has-[:checked]:bg-white/5 has-[:disabled]:cursor-not-allowed has-[:disabled]:text-soft">
                  <input type="radio" name="deliverySpeed" className="size-5 flex-none accent-mainOrange" disabled={isSlow && !option.open} checked={delivery.by === option.by} onChange={() => choose(option)} />
                  <span className="flex-1">
                    <b>{t(isSlow ? "deliverySlow" : "deliveryFast")}</b>
                    <span className="block text-sm text-soft">{hours || t("deliveryFastBody")}</span>
                  </span>
                  <b className="whitespace-nowrap tabular-nums">{formatPrice(option.deliveryPrice)}</b>
                </label>
              );
            })}
          </fieldset>
        )}
        <div role="status">
          {status && t(status)}
          {!status && delivery.isPending && t("deliveryPendingBody")}
          {!status && delivery.quote && !delivery.isPending && (!delivery.slow || hasDay) && (
            <>
              {t("deliveryFee")}: <b className="tabular-nums">{formatPrice(delivery.price)}</b>
              {isGhn && <span className="mt-1 block text-sm text-soft">{t("deliveryByGhn")}</span>}
            </>
          )}
          {status === "deliveryFeeError" && <button type="button" className="ml-2 min-h-11 font-semibold underline underline-offset-4" onClick={askDeliveryAgain}>{t("retry")}</button>}
        </div>
        {isGhn && (schedule?.enabled || schedule?.lastOrder) && (
          <div className="grid gap-1 rounded-[14px] bg-raise p-4 text-sm leading-6">
            {schedule.enabled && <p>{t("dayGhn")}</p>}
            {schedule.lastOrder && <p>{lastOrderText(schedule.lastOrder.isPast ? "dayLastOrderPast" : "dayLastOrder", schedule.lastOrder, t, locale)}</p>}
          </div>
        )}
        <p className="text-sm text-soft">
          {isGhn ? t("deliveryGhnNote") : (
            <>{t("deliveryEstimateNote")} <a className="underline underline-offset-4" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></>
          )}
        </p>
      </div>
    </div>
  );
};

export default EstimatedTransferFee;
