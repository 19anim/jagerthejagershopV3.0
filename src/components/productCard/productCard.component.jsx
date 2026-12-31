import { Link } from "react-router-dom";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { getProductDetailPath, getProductStock, productTitle, LOW_STOCK } from "../../utils/product.utils";
import "../catalogue/catalogue.css";
import "../counter/counter.css";

const ProductCard = ({ product }) => {
  const { localize, t } = useLocale();
  const path = localize(getProductDetailPath(product));
  const stock = getProductStock(product);

  return (
    <article className="product-card on-shelf">
      <Link to={path} className="on-shelf-shot" tabIndex={-1} aria-hidden="true">
        <ProductPhoto image={product.image} />
      </Link>
      <div className="plank">
        <strong className="brass-label">{product.price}</strong>
        <AddButton product={product} />
      </div>
      <div className="on-shelf-copy">
        <h3><Link to={path}>{productTitle(product)}</Link></h3>
        <p>
          {product.vol}
          {stock === 0 && <em>{t("soldOut")}</em>}
          {stock > 0 && stock < LOW_STOCK && <em>{t("onlyLeft")} {stock}</em>}
        </p>
      </div>
    </article>
  );
};

export default ProductCard;
