import { useState } from "react";
import { useLocale } from "../../context/locale.context";
import { orderApi } from "../../services/order.api";
import { ORDER_STATUSES, currentStatus, statusText } from "../../utils/order.utils";

const FIELD = "border border-edge bg-night px-3 py-2 text-sm font-medium text-cream rounded-[14px]";

// Moves an order along. Orders sent with GHN have a box for the parcel number, which the buyer sees too.
const AdminOrderStatus = ({ order, onStatusUpdated }) => {
  const [statusName, setStatusName] = useState(currentStatus(order));
  const [carrierCode, setCarrierCode] = useState(order.carrierCode || "");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const { t } = useLocale();

  if (currentStatus(order) === "CANCELLED") return <p className="font-semibold text-soft">{statusText("CANCELLED", t)}</p>;

  const saveStatus = async () => {
    if (statusName === "CANCELLED" && !window.confirm(t("confirmCancelOrder"))) return;
    setIsSaving(true);
    setErrorMessage("");
    try {
      onStatusUpdated?.(await orderApi.setStatus(order._id, { statusName, carrierCode: carrierCode.trim() || undefined }));
    } catch (error) {
      setErrorMessage(error.response?.data?.errorMessage || t("orderStatusUpdateFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label={t("status")} className={FIELD} onChange={(event) => setStatusName(event.target.value)} value={statusName}>
        {ORDER_STATUSES.map((status) => <option key={status} value={status}>{statusText(status, t)}</option>)}
      </select>
      {order.shippingMethod === "GHN" && (
        <input aria-label={t("orderCarrierCode")} placeholder={t("orderCarrierCode")} className={`${FIELD} w-44 uppercase placeholder:normal-case`} maxLength={20} value={carrierCode} onChange={(event) => setCarrierCode(event.target.value)} />
      )}
      <button className="brand-button min-h-0 px-3 py-2 text-[11px]" disabled={isSaving} onClick={saveStatus}>
        {isSaving ? t("saving") : t("updateStatus")}
      </button>
      {errorMessage && <p className="basis-full text-xs text-red-300">{errorMessage}</p>}
    </div>
  );
};

export default AdminOrderStatus;
