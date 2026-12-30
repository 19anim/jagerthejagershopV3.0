import { Link } from "react-router-dom";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { priceWith } from "../../utils/game/rewards";
import { formatPrice, getProductDetailPath, productTitle } from "../../utils/product.utils";

// What the customers of this shift asked for, ready to buy. A code just won shows in the price.
const NightAsked = ({ products, voucher }) => {
  const { localize, t } = useLocale();
  return (
    <section className="night-asked" aria-labelledby="night-asked">
      <h2 id="night-asked">{t("nightAsked")}</h2>
      <ul>
        {products.map((product) => {
          const reduced = priceWith(voucher, product);
          return (
            <li key={product._id}>
              <span className="night-asked-photo"><ProductPhoto image={product.image} compact /></span>
              <span className="min-w-0 flex-1">
                <Link to={localize(getProductDetailPath(product))}>{productTitle(product)} {product.vol}</Link>
                {reduced ? <span><b>{formatPrice(reduced)}</b> <s>{product.price}</s></span> : <span>{product.price}</span>}
              </span>
              <AddButton product={product} />
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default NightAsked;
