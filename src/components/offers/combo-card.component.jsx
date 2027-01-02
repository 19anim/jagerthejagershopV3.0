import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductPhoto from "../product-photo/product-photo.component";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { comboTitle, partText, savingText } from "../../utils/offers/offers";
import { formatPrice, getProductDetailPath, getProductStock } from "../../utils/product.utils";
import "./offers.css";

// One combo: the real photos of its bottles side by side, what it costs and what that saves. The button puts the
// bottles in the cart; the price follows from there by itself.
const ComboCard = ({ combo, as: Heading = "h3" }) => {
  const { cartItems, addItemsToCart } = useContext(CartContext);
  const { localize, t } = useLocale();
  const [addedCount, setAddedCount] = useState(0);
  const { name, price, normal, saving, items } = combo;
  const inCart = (id) => cartItems.find(({ _id }) => _id === id)?.quantity || 0;
  const hasRoom = items.every(({ product, quantity }) => inCart(product._id) + quantity <= getProductStock(product));

  useEffect(() => {
    if (!addedCount) return undefined;
    const timer = setTimeout(() => setAddedCount(0), 1600);
    return () => clearTimeout(timer);
  }, [addedCount]);

  const add = () => {
    addItemsToCart(items.map(({ product, quantity }) => [product, quantity]));
    setAddedCount((count) => count + 1);
  };
  const isAdded = addedCount > 0;

  return (
    <article className="combo-card">
      <div className="combo-shots">
        {items.map(({ product, quantity }) => (
          <Link key={product._id} to={localize(getProductDetailPath(product))} aria-label={partText({ product, quantity })}>
            <ProductPhoto image={product.image} compact />
            {quantity > 1 && <b aria-hidden="true">x{quantity}</b>}
          </Link>
        ))}
      </div>
      <div className="combo-copy">
        <Heading>{comboTitle(name, t)}</Heading>
        <ul>{items.map((part) => <li key={part.product._id}>{partText(part)}</li>)}</ul>
        <div className="combo-foot">
          <p>
            <strong>{formatPrice(price)}</strong>
            <span>{t("comboApart")} {formatPrice(normal)}</span>
            <em>{savingText(saving, t)}</em>
          </p>
          <button type="button" className="brand-button" disabled={!hasRoom && !isAdded} onClick={add}>{t(isAdded ? "addedToCart" : hasRoom ? "comboAdd" : "comboNoRoom")}</button>
          <span role="status" className="sr-only">{isAdded && t("addedToCart")}</span>
        </div>
      </div>
    </article>
  );
};

export default ComboCard;
