import { useContext } from "react";
import ProductPhoto from "../product-photo/product-photo.component";
import QuantityStepper from "../quantity-stepper/quantity-stepper.component";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { formatPrice, getProductStock, productTitle } from "../../utils/product.utils";

const SIZES = {
  small: { photo: "size-20", title: "text-base" },
  large: { photo: "size-24 md:size-36", title: "text-lg md:text-xl" },
};

// One line of the cart, in the drawer and the 3D shop (`small`) and on the checkout page (`large`).
const CartItem = ({ cartItem, size = "small" }) => {
  const { image, vol, priceInInteger, quantity } = cartItem;
  const { modifyCartItemInCartDropdown } = useContext(CartContext);
  const { t } = useLocale();
  const stock = getProductStock(cartItem);
  const title = productTitle(cartItem);

  return (
    <article className="flex gap-4 border-b border-edge py-5 first:pt-0 last:border-0 last:pb-0">
      <div className={`${SIZES[size].photo} flex-none overflow-hidden rounded-[14px]`}>
        <ProductPhoto image={image} alt={title} variant="thumbnail" compact />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className={`${SIZES[size].title} font-heading font-bold leading-snug`}>{title}</h3>
        <p className="text-sm text-soft">{vol}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <QuantityStepper
            quantity={quantity}
            max={stock}
            removable
            onStep={(step) => modifyCartItemInCartDropdown(cartItem, step > 0 ? "INCREASE_BUTTON" : "DECREASE_BUTTON")}
          />
          <strong className="tabular-nums">{formatPrice(priceInInteger * quantity)}</strong>
        </div>
        {quantity >= stock && <p className="mt-2 text-sm text-soft">{t("stock")}: {stock}</p>}
      </div>
    </article>
  );
};

export default CartItem;
