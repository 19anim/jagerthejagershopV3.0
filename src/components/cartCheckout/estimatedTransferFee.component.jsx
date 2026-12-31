import { useContext, useEffect, useState } from "react";
import FloattingInput from "../floatting-input/floatting-input.component";
import AreaFields from "../ward-picker/area-fields.component";
import { CartContext } from "../../context/cart.context";
import { UserContext } from "../../context/user.context";
import { useLocale } from "../../context/locale.context";
import { deliveryApi } from "../../services/delivery.api";
import { formatPrice } from "../../utils/product.utils";
import { CITY, isCity } from "../../utils/ward.utils";

const FIELDS = [["recipientName", "receipentName", "name"], ["phoneNumber", "phoneNumber", "tel"], ["streetAddress", "address", "street-address"]];

// Who receives the goods and where. The fee is asked for as soon as the place is known, and again when the
// goods change, because GHN counts their weight.
const EstimatedTransferFee = () => {
  const { cartItems, delivery, setDelivery } = useContext(CartContext);
  const { userInfor, setUserInfor } = useContext(UserContext);
  const [status, setStatus] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { t } = useLocale();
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
      .then(({ deliveryPrice, quote, isPending, by, grams }) => {
        if (!isCurrent) return;
        setDelivery({ price: deliveryPrice, quote, isPending, by, grams, key });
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
  }, [key, attempt]);

  const change = (fields) => setUserInfor({ ...userInfor, ...fields });
  const isGhn = delivery.quote ? delivery.by === "GHN" : !isInCity;

  return (
    <div className="brand-panel p-5">
      <h2 className="mb-5 font-heading text-2xl font-bold">{t("deliveryDetails")}</h2>
      <div className="flex flex-col gap-5">
        {FIELDS.map(([label, name, autoComplete]) => (
          <FloattingInput key={name} labelName={t(label)} inputOption={{ type: name === "phoneNumber" ? "tel" : "text", name, autoComplete, onChange: ({ target }) => change({ [name]: target.value }), value: userInfor[name] || "" }} />
        ))}
        <AreaFields city={userInfor.city} ward={userInfor.ward || ""} onChange={change} />
        <div role="status">
          {status && t(status)}
          {!status && delivery.isPending && t("deliveryPendingBody")}
          {!status && delivery.quote && !delivery.isPending && (
            <>
              {t("deliveryFee")}: <b className="tabular-nums">{formatPrice(delivery.price)}</b>
              {isGhn && <span className="mt-1 block text-sm text-soft">{t("deliveryByGhn")}</span>}
            </>
          )}
          {status === "deliveryFeeError" && <button type="button" className="ml-2 min-h-11 font-semibold underline underline-offset-4" onClick={() => setAttempt(attempt + 1)}>{t("retry")}</button>}
        </div>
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
