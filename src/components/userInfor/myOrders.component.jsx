import axios from "axios";
import { apiUrl } from "../../utils/api.utils";
import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserContext } from "../../context/user.context";
import OrderItem from "../orderHistory/orderItem.component";
import { useLocale } from "../../context/locale.context";
import ReorderButton from "../reorder/reorder-button.component";
import { currentStatus } from "../../utils/order.utils";
import { canReorder } from "../../utils/reorder";

const Orders = () => {
  const GETORDERBYUSER_API_URL = apiUrl("/api/orders/getOrderByUser");
  const { userInfor } = useContext(UserContext);
  const { localize, t } = useLocale();
  const { userName } = userInfor;
  const [orderItems, setOrderItems] = useState([]);

  useEffect(() => {
    const getOrders = async () => {
      const result = await axios.get(`${GETORDERBYUSER_API_URL}/${userName}`, { withCredentials: true });
      if (result.status === 200) setOrderItems(result.data);
    };
    getOrders();
  }, [userName]);

  // What a buyer can do with an order that is over.
  const actions = (order) => {
    const status = currentStatus(order);
    if (!canReorder(status)) return null;
    return (
      <>
        {status === "COMPLETED" && <Link className="brand-button-outline" to={`${localize(`/user/orders/orderDetail/${order._id}`)}#danh-gia`}>{t("reviews")}</Link>}
        <ReorderButton items={order.items} />
      </>
    );
  };

  return (
    <div>
      <h1 className="font-heading text-3xl font-extrabold text-cream">{t("orderList")}</h1>
      <div className="mt-6 flex flex-col gap-5">
        {orderItems.length === 0
          ? <p className="border border-edge bg-night p-5 leading-7 text-soft rounded-[20px]">{t("emptyOrders")}</p>
          : orderItems.map((orderItem) => <OrderItem key={orderItem._id} orderItem={orderItem} action={actions(orderItem)} />)}
      </div>
    </div>
  );
};

export default Orders;
