import { Link } from "react-router-dom";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { CardRating } from "../reviews/stars.component";
import { useLocale } from "../../context/locale.context";
import { getProductDetailPath, getProductStock, productTitle, LOW_STOCK } from "../../utils/product.utils";
import "../catalogue/catalogue.css";

const ProductCard = ({ product }) => {
  const { localize, t } = useLocale();
  const path = localize(getProductDetailPath(product));
  const stock = getProductStock(product);

  return (
    <article className="product-card">
      <Link to={path} className="product-shot" tabIndex={-1} aria-hidden="true">
        <ProductPhoto image={product.image} />
      </Link>
      <div className="product-copy">
        <h3><Link to={path}>{productTitle(product)}</Link></h3>
        <p>
          {product.vol}
          {stock === 0 && <em>{t("soldOut")}</em>}
          {stock > 0 && stock < LOW_STOCK && <em>{t("onlyLeft")} {stock}</em>}
        </p>
        <CardRating rating={product.rating} />
        <div className="product-foot">
          <strong>{product.price}</strong>
          <AddButton product={product} />
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
