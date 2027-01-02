import { Link } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { bookedText, shortDay } from "../../utils/schedule/days";
import { currentStatus, orderCode, paymentText, statusText } from "../../utils/order.utils";

const OrderItem = ({ orderItem, detailPath, action }) => {
  const { createdAt, total, paymentMethod, _id, items, address, ward, district, city, gift, deliveryDay } = orderItem;
  const { localize, t, locale } = useLocale();
  const buyAt = new Date(createdAt);
  const orderDate = `${buyAt.getDate()}/${buyAt.getMonth() + 1}/${buyAt.getFullYear()}`;
  const deliveryAddress = [address, ward, district, city].filter(Boolean).join(", ");

  return (
    <article className="border border-edge bg-night p-5 rounded-[20px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold">{t("orderCode")} {orderCode(orderItem)}{gift && <span className="ml-3 rounded-full bg-mainOrange px-3 py-1 align-middle text-sm font-semibold text-onAccent">{t("giftTag")}</span>}{deliveryDay && <span className="ml-3 rounded-full border border-mainOrange px-3 py-1 align-middle text-sm font-semibold">{t("dayBookedTag").replace("{day}", shortDay(deliveryDay.day, locale))}</span>}</h2>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {action}
          <Link className="brand-button-outline" to={detailPath || localize(`/user/orders/orderDetail/${_id}`)}>{t("viewDetail")}</Link>
        </div>
      </div>
      <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <Info label={t("orderDate")} value={orderDate} />
        <Info label={t("total")} value={`${total.toLocaleString()} VNĐ`} />
        <Info label={t("deliveryAddress")} value={deliveryAddress} />
        <Info label={t("productCount")} value={items.length} />
        <Info label={t("paymentMethod")} value={paymentText(paymentMethod, t)} />
        <Info label={t("status")} value={statusText(currentStatus(orderItem), t)} />
        {deliveryDay && <Info label={t("dayBooked")} value={bookedText(deliveryDay, t, locale)} />}
        {gift && <Info label={t("cardToLabel")} value={gift.to} />}
      </div>
    </article>
  );
};

const Info = ({ label, value }) => <div><p className="text-sm font-medium text-soft">{label}</p><p className="mt-1 leading-6 text-cream/85">{value}</p></div>;

export default OrderItem;
