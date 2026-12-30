import { useContext, useEffect, useState } from "react";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { getProductStock, productTitle } from "../../utils/product.utils";

// Adds a product to the cart and says so for a moment. A round "+" by default, a full button with `text`.
const AddButton = ({ product, quantity = 1, text = false }) => {
  const { addItemToCart } = useContext(CartContext);
  const { t } = useLocale();
  const [addedCount, setAddedCount] = useState(0);
  const isAdded = addedCount > 0;
  const isSoldOut = getProductStock(product) <= 0;

  useEffect(() => {
    if (!addedCount) return undefined;
    const timer = setTimeout(() => setAddedCount(0), 1600);
    return () => clearTimeout(timer);
  }, [addedCount]);

  const add = () => {
    addItemToCart(product, quantity);
    setAddedCount((count) => count + 1);
  };
  const label = isSoldOut ? t("soldOut") : t("addToCart");

  return (
    <>
      {text ? (
        <button type="button" className="brand-button" disabled={isSoldOut} onClick={add}>{isAdded ? t("addedToCart") : label}</button>
      ) : (
        <button
          type="button"
          className="grid size-[46px] flex-none place-items-center rounded-full bg-mainOrange text-2xl text-onAccent transition-transform active:scale-90 disabled:cursor-not-allowed disabled:bg-raise disabled:text-soft"
          aria-label={`${label}: ${productTitle(product)} ${product.vol || ""}`.trim()}
          disabled={isSoldOut}
          onClick={add}
        >
          <ion-icon name={isAdded ? "checkmark-outline" : "add-outline"}></ion-icon>
        </button>
      )}
      <span role="status" className="sr-only">{isAdded && t("addedToCart")}</span>
    </>
  );
};

export default AddButton;
