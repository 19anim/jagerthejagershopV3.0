import { useState } from "react";
import { useLocale } from "../../context/locale.context";
import { bookedText } from "../../utils/schedule/days";
import { currentStatus, orderCode, orderSteps, phoneText, statusText, trackingPath } from "../../utils/order.utils";

const GHN_TRACKING = "https://donhang.ghn.vn/?order_code=";
const SENDING = { GRAB: "orderNowGrab", GRAB_4H: "orderNowGrab4h", GHN: "orderNowGhn" };

const time = (date) => new Date(date).toLocaleString("vi-VN", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

// Where an order is: what happens now, the steps with their times, and the link that opens it without signing in.
// Takes an order as the account pages get it, or as the private link gets it.
const OrderProgress = ({ order }) => {
  const { t, locale } = useLocale();
  const [isCopied, setIsCopied] = useState(false);
  const status = currentStatus(order);
  const { shippingMethod, shippingPending, carrierCode, trackingKey, deliveryDay } = order;
  const now = {
    CREATED: shippingPending ? "orderNowCreatedFee" : "orderNowCreated",
    CONFIRMED: "orderNowConfirmed",
    PAID: "orderNowPaid",
    SHIPPING: SENDING[shippingMethod] || "orderNowShipping",
    COMPLETED: "orderNowCompleted",
    CANCELLED: "orderNowCancelled",
  }[status];
  const link = trackingKey && `${window.location.origin}${trackingPath(locale, trackingKey)}`;
  const copy = () => navigator.clipboard?.writeText(link).then(() => setIsCopied(true), () => {});

  return (
    <div>
      <p role="status" className="max-w-[60ch] text-lg">
        {t(now).replace("{phone}", order.phone || phoneText(order.gift?.phone || order.phoneNumber)).replace("{code}", orderCode(order))}
      </p>
      {deliveryDay && (
        <p className="mt-5 flex items-center gap-3 rounded-[14px] bg-raise p-4 text-lg">
          <ion-icon class="flex-none text-2xl" name="calendar-outline" aria-hidden="true"></ion-icon>
          <span>{t("dayBooked")}: <b>{bookedText(deliveryDay, t, locale)}</b></span>
        </p>
      )}
      <ol className="mt-7">
        {orderSteps(order).map(({ name, at, isDone, isCurrent }, index, all) => (
          <li key={name} className="relative flex gap-4 pb-6 last:pb-0" aria-current={isCurrent ? "step" : undefined}>
            {index < all.length - 1 && <span aria-hidden="true" className={`absolute left-[11px] top-6 h-[calc(100%-24px)] w-0.5 ${all[index + 1].isDone ? "bg-mainOrange" : "bg-edge"}`} />}
            <span aria-hidden="true" className={`grid size-6 flex-none place-items-center rounded-full text-sm ${isDone ? "bg-mainOrange text-night" : "border-2 border-edge"}`}>
              {isDone && <ion-icon name={name === "CANCELLED" ? "close-outline" : "checkmark-outline"}></ion-icon>}
            </span>
            <span className={isDone ? "" : "text-soft"}>
              <span className={isCurrent ? "font-bold" : ""}>{statusText(name, t)}</span>
              {at && isDone && <span className="block text-sm tabular-nums text-soft">{time(at)}</span>}
            </span>
          </li>
        ))}
      </ol>
      {carrierCode && (
        <p className="mt-7">
          {t("orderCarrierCode")}: <b className="tabular-nums">{carrierCode}</b>
          <a className="ml-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href={`${GHN_TRACKING}${encodeURIComponent(carrierCode)}`} target="_blank" rel="noreferrer">{t("orderTrackGhn")}</a>
        </p>
      )}
      {link && (
        <div className="mt-7 rounded-[14px] bg-raise p-4">
          <label className="block text-sm text-soft" htmlFor="order-link">{t("orderLinkHelp")}</label>
          <div className="mt-2 flex gap-2">
            <input id="order-link" className="field w-0 min-w-0 flex-1 text-base" readOnly value={link} onFocus={({ target }) => target.select()} />
            <button type="button" className="brand-button-outline flex-none" onClick={copy}>{t(isCopied ? "orderLinkCopied" : "orderLinkCopy")}</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderProgress;
