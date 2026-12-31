import { useContext, useEffect, useState } from "react";
import FloattingInput from "../floatting-input/floatting-input.component";
import WardPicker from "../ward-picker/ward-picker.component";
import { CartContext } from "../../context/cart.context";
import { UserContext } from "../../context/user.context";
import { useLocale } from "../../context/locale.context";
import { deliveryApi } from "../../services/delivery.api";
import { formatPrice } from "../../utils/product.utils";
import { CITY } from "../../utils/ward.utils";

const FIELDS = [["recipientName", "receipentName", "name"], ["phoneNumber", "phoneNumber", "tel"], ["streetAddress", "address", "street-address"]];

// Who receives the goods and where. The fee follows from the ward, so it is asked for as soon as one is picked.
const EstimatedTransferFee = () => {
  const { deliveryPrice, deliveryQuote, isDeliveryPending, setDelivery } = useContext(CartContext);
  const { userInfor, setUserInfor } = useContext(UserContext);
  const [status, setStatus] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { t } = useLocale();
  const { ward } = userInfor;

  useEffect(() => {
    // Without the word for its kind it is an old name typed by hand: the buyer picks the new one first.
    if (!/^(Phường|Xã|Đặc khu) /.test(ward || "")) {
      setDelivery();
      setStatus("");
      return undefined;
    }
    let isCurrent = true;
    setStatus("calculating");
    deliveryApi
      .estimate(ward)
      .then((answer) => {
        if (!isCurrent) return;
        setDelivery({ price: answer.deliveryPrice, quote: answer.quote, isPending: answer.isPending });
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
  }, [ward, attempt]);

  const handleChange = ({ target }) => setUserInfor({ ...userInfor, [target.name]: target.value });
  const handlePick = ({ name }) => {
    setDelivery(); // the fee was for the old ward
    setUserInfor({ ...userInfor, ward: name, district: "", city: CITY });
  };
  const known = isDeliveryPending ? t("deliveryPendingBody") : <>{t("deliveryFee")}: <b className="tabular-nums">{formatPrice(deliveryPrice)}</b></>;

  return (
    <div className="brand-panel p-5">
      <h2 className="mb-5 font-heading text-2xl font-bold">{t("deliveryDetails")}</h2>
      <div className="flex flex-col gap-5">
        {FIELDS.map(([label, name, autoComplete]) => (
          <FloattingInput key={name} labelName={t(label)} inputOption={{ type: name === "phoneNumber" ? "tel" : "text", name, autoComplete, onChange: handleChange, value: userInfor[name] || "" }} />
        ))}
        <WardPicker value={ward || ""} onPick={handlePick} />
        <div role="status">
          {status ? t(status) : deliveryQuote && known}
          {status === "deliveryFeeError" && <button type="button" className="ml-2 min-h-11 font-semibold underline underline-offset-4" onClick={() => setAttempt(attempt + 1)}>{t("retry")}</button>}
        </div>
        <p className="text-sm text-soft">
          {t("deliveryEstimateNote")} <a className="underline underline-offset-4" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
        </p>
      </div>
    </div>
  );
};

export default EstimatedTransferFee;
