import CartCheckout from "../components/cartCheckout/cartCheckout.component";
import OrderSent from "../components/cartCheckout/orderSent.component";
import { Navigate, Routes, Route } from "react-router-dom";

const CartCheckoutPage = () => {
  return (
    <Routes>
      <Route index element={<CartCheckout />} />
      <Route path="orderSent" element={<OrderSent />} />
      <Route path="*" element={<Navigate to=".." replace />} />
    </Routes>
  );
};

export default CartCheckoutPage;
