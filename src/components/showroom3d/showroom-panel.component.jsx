import { useEffect, useRef, useState } from "react";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import QuantityStepper from "../quantity-stepper/quantity-stepper.component";
import { useLocale } from "../../context/locale.context";
import { categoryTitle } from "../../utils/category.utils";
import { clampQuantityToStock, formatPrice, getProductStock, LOW_STOCK, productTitle } from "../../utils/product.utils";

const BottleDetails = ({ product }) => {
  const { t } = useLocale();
  const stock = getProductStock(product);
  const [quantity, setQuantity] = useState(clampQuantityToStock(1, stock));
  const isLow = stock > 0 && stock < LOW_STOCK;
  return (
    <>
      <div className="flex gap-4 md:block">
        {/* The real photo: the 3D bottle wears the shop's own label. */}
        <div className="aspect-[4/5] w-[72px] flex-none overflow-hidden rounded-[14px] md:mb-4 md:w-[92px]">
          <ProductPhoto image={product.image} alt={productTitle(product)} variant="thumbnail" compact />
        </div>
        <div className="min-w-0 pr-11 md:pr-0">
          <h2 className="font-heading text-2xl font-bold leading-tight md:text-3xl">{productTitle(product)}</h2>
          <p className="mt-1 text-soft">{product.vol}</p>
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3 md:mt-5 md:block">
        <p className="text-2xl font-bold tabular-nums md:text-[28px]">{formatPrice(product.priceInInteger)}</p>
        <p className={isLow ? "font-semibold text-[color:var(--warn)]" : "text-soft"}>
          {!stock ? t("soldOut") : isLow ? `${t("onlyLeft")} ${stock}` : t("inStockOnly")}
        </p>
      </div>
      <div className="mt-4 flex gap-3 md:mt-6 [&>.brand-button]:flex-1">
        {stock > 0 && (
          <QuantityStepper quantity={quantity} max={stock} onStep={(step) => setQuantity(clampQuantityToStock(quantity + step, stock))} />
        )}
        <AddButton product={product} quantity={quantity} text />
      </div>
    </>
  );
};

const GroupDetails = ({ group }) => {
  const { t } = useLocale();
  return (
    <>
      <h2 className="pr-11 font-heading text-2xl font-bold leading-tight md:text-3xl">
        {group.category ? categoryTitle(group.category) : t("otherProducts")}
      </h2>
      <ul className="scrollbar-gray mt-4 grid max-h-[32dvh] gap-4 overflow-y-auto pr-1 md:max-h-[52dvh]">
        {group.products.map((product) => (
          <li key={product._id} className="grid grid-cols-[56px_1fr_auto] items-center gap-3">
            <span className="block aspect-[4/5] overflow-hidden rounded-[14px]">
              <ProductPhoto image={product.image} variant="thumbnail" compact />
            </span>
            <span className="min-w-0">
              <strong className="block font-semibold leading-snug">{productTitle(product)} {product.vol}</strong>
              <span className="text-sm text-soft">{formatPrice(product.priceInInteger)}</span>
            </span>
            <AddButton product={product} />
          </li>
        ))}
      </ul>
    </>
  );
};

// What the visitor picked: one bottle, or a group of goods from the gift cabinet.
const ShowroomPanel = ({ slot, onClose }) => {
  const { t } = useLocale();
  const ref = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    ref.current.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  const label = slot.group ? t("otherProducts") : productTitle(slot.product);
  return (
    <aside ref={ref} tabIndex={-1} aria-label={label} className="showroom-panel brand-panel">
      <button type="button" className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full text-2xl hover:bg-raise" aria-label={t("close")} onClick={onClose}>
        <ion-icon name="close-outline"></ion-icon>
      </button>
      {slot.group ? <GroupDetails group={slot.group} /> : <BottleDetails product={slot.product} />}
    </aside>
  );
};

export default ShowroomPanel;
