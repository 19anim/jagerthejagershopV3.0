import CartCheckout from "../components/cartCheckout/cartCheckout.component";
import { Navigate, Routes, Route } from "react-router-dom";

const CartCheckoutPage = () => {
  return (
    <Routes>
      <Route index element={<CartCheckout />} />
      <Route path="*" element={<Navigate to=".." replace />} />
    </Routes>
  );
};

export default CartCheckoutPage;
