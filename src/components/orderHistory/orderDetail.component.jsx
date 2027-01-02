import { useParams } from "react-router-dom";
import axios from "axios";
import { apiUrl } from "../../utils/api.utils";
import { Suspense, lazy, useContext, useEffect, useState } from "react";
import OrderProgress from "./orderProgress.component";
import OrderDetailItem from "./orderDetailItem.component";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { currentStatus, orderCode } from "../../utils/order.utils";
import AdminOrderStatus from "../admin-order-status/admin-order-status.component";
import GiftNote from "../card/gift-note.component";
import ReorderButton from "../reorder/reorder-button.component";
import OrderReviews from "../reviews/order-reviews.component";
import { canReorder } from "../../utils/reorder";

const CardShare = lazy(() => import("../card/card-share.component"));

const OrderDetail = ({ embedded = false }) => {
  const GETORDERBYORDERID_API_URL = apiUrl("/api/orders/getOrderByOrderId");
  const { orderId } = useParams();
  const [orderItem, setOrderItem] = useState({});
  const { t } = useLocale();
  const { isAdmin } = useContext(UserContext);
  useEffect(() => {
    const getOrder = async () => {
      const result = await axios.get(`${GETORDERBYORDERID_API_URL}/${orderId}`, { withCredentials: true });
      setOrderItem(result.data);
    };
    if (orderId) getOrder();
  }, [orderId]);
  const isMine = orderItem._id && !isAdmin;
  return (
    <div className={embedded ? "" : "brand-panel mx-auto my-10 max-w-5xl p-5 md:p-8"}>
      <h1 className="mb-5 font-heading text-3xl font-bold">{t("orderDetail")} {orderItem._id && orderCode(orderItem)}</h1>
      {isAdmin && orderItem?._id && (
        <div className="mb-6">
          <AdminOrderStatus order={orderItem} onStatusUpdated={(updated) => setOrderItem({ ...orderItem, ...updated, items: orderItem.items })} />
        </div>
      )}
      {orderItem._id && <div className="mb-8 border-b border-edge pb-8"><OrderProgress order={orderItem} /></div>}
      {isMine && canReorder(currentStatus(orderItem)) && <div className="mb-8 flex flex-wrap gap-3"><ReorderButton items={orderItem.items} /></div>}
      {isMine && currentStatus(orderItem) === "COMPLETED" && <div className="mb-8"><OrderReviews source={{ orderId: orderItem._id }} embedded /></div>}
      {orderItem.gift && (
        <div className="mb-8">
          {isAdmin ? <GiftNote gift={orderItem.gift} /> : <Suspense fallback={null}><CardShare gift={orderItem.gift} /></Suspense>}
        </div>
      )}
      <OrderDetailItem orderItem={orderItem} />
    </div>
  );
};

export default OrderDetail;
