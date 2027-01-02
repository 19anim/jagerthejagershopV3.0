import ProductPhoto from "../product-photo/product-photo.component";
import { categoryTitle } from "../../utils/category.utils";
import { formatPrice, productTitle } from "../../utils/product.utils";
import { useLocale } from "../../context/locale.context";

const ItemDetail = ({ cartItem }) => {
  const { item, quantity } = cartItem;
  const { category, image } = item;
  // What it cost then. Older orders did not keep that, so they show the price of today. What a combo took off stands
  // once, on its own line of the order.
  const price = cartItem.price ?? item.priceInInteger;
  const { t } = useLocale();
  return (
    <div className="grid grid-cols-[96px_1fr] gap-4 md:grid-cols-[150px_1fr]">
      <div className="aspect-square overflow-hidden rounded-[14px]">
        <ProductPhoto image={image} alt={productTitle(item)} variant="thumbnail" compact />
      </div>
      <div className="flex flex-col gap-2">
        <p className="font-heading text-lg font-bold md:text-2xl">{productTitle(item)}</p>
        <p className="text-soft">{categoryTitle(category) || "-"}</p>
        <p>{t("quantity")}: {quantity}</p>
        <p>{t("price")}: {formatPrice(price)}</p>
        <p>{t("total")}: {formatPrice(price * quantity)}</p>
      </div>
    </div>
  );
};

export default ItemDetail;
