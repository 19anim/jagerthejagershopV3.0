import { useContext, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { apiUrl } from "../../utils/api.utils";
import { planReorder } from "../../utils/reorder";

// Puts everything of an old order into the cart and goes there. The note above the cart tells what is different today.
const ReorderButton = ({ items, className = "brand-button" }) => {
  const { cartItems, setCartItems } = useContext(CartContext);
  const { localize, t } = useLocale();
  const navigate = useNavigate();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const reorder = async () => {
    setIsBusy(true);
    setProblem("");
    try {
      const { data: products } = await axios.get(apiUrl("/api/products/getAllProducts"));
      const plan = planReorder(items, products, cartItems);
      if (!plan.hasAny) return setProblem("reorderNothing");
      setCartItems(plan.cartItems);
      return navigate(localize("/cartCheckout"), { state: { reorder: plan.lines } });
    } catch {
      return setProblem("reorderFailed");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <button type="button" className={className} disabled={isBusy} onClick={reorder}>{t(isBusy ? "reorderBusy" : "reorder")}</button>
      {problem && <p role="alert" className="order-last basis-full text-sm text-[var(--warn)]">{t(problem)}</p>}
    </>
  );
};

export default ReorderButton;
