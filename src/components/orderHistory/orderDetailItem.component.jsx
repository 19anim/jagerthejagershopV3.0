import OrderDetailItemHeader from "./orderDetailItemHeader.component";
import ItemDetail from "./itemDetail.component";
import { formatPrice } from "../../utils/product.utils";
import { useLocale } from "../../context/locale.context";
import { offerText } from "../../utils/offers/offers";
import { paymentText, phoneText } from "../../utils/order.utils";

const OrderDetailItem = ({ orderItem }) => {
  const {
    createdAt,
    total,
    paymentMethod,
    receipentName,
    phoneNumber,
    items,
    address,
    ward,
    district,
    city,
    shippingFee,
    shippingPending,
    shippingMethod,
    shippingGrams,
    voucherCode,
    voucherDiscount,
    offers,
  } = orderItem;
  const { t } = useLocale();
  const buyAt = new Date(createdAt);
  const orderDate = `${buyAt.getDate()}/${
    buyAt.getMonth() + 1
  }/${buyAt.getFullYear()}`;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="gap-5 flex flex-col">
        {items &&
          items.filter(({ item }) => item).map((item) => {
            return <ItemDetail key={item._id} cartItem={item} />;
          })}
      </div>
      <div className="flex flex-col gap-5 mb-3">
        <OrderDetailItemHeader label={t("orderDate")} value={orderDate} />
        <OrderDetailItemHeader label={t("total")} value={`${total?.toLocaleString?.() || total || 0} VNĐ`} />
        {shippingFee > 0 && <OrderDetailItemHeader label={t("deliveryFee")} value={formatPrice(shippingFee)} />}
        {shippingPending && <OrderDetailItemHeader label={t("deliveryFee")} value={`${t("deliveryFeeLater")}. ${t("deliveryNotIncluded")}.`} />}
        {shippingMethod === "GRAB_4H" && <OrderDetailItemHeader label={t("deliveryCarrier")} value={t("deliverySlow")} />}
        {shippingMethod === "GHN" && <OrderDetailItemHeader label={t("deliveryCarrier")} value={t("deliveryGhnWeight").replace("{kg}", (shippingGrams / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 }))} />}
        {offers?.map((offer) => <OrderDetailItemHeader key={`${offer.kind}${offer.ref}`} label={offerText(offer, t)} value={`-${formatPrice(offer.saving)}`} />)}
        {voucherCode && <OrderDetailItemHeader label={t("voucherPick")} value={`${voucherCode}: -${formatPrice(voucherDiscount)}`} />}
        <OrderDetailItemHeader label={t("paymentMethod")} value={paymentText(paymentMethod, t)} />
        <OrderDetailItemHeader label={t("recipientName")} value={[receipentName, phoneText(phoneNumber)].filter(Boolean).join(", ")} />
        <OrderDetailItemHeader
          label={t("deliveryAddress")}
          value={[address, ward, district, city].filter(Boolean).join(", ")}
        />
      </div>
    </div>
  );
};

export default OrderDetailItem;
