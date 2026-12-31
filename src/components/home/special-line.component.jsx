import { Link } from "react-router-dom";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { productFlavour, getProductDetailPath, productTitle } from "../../utils/product.utils";

// One to five special or limited bottles. The grid in home.css has a shape for each count,
// so there is never an empty cell.
const SpecialLine = ({ products }) => {
  const { localize, t } = useLocale();
  if (products.length === 0) return null;

  return (
    <section className="special-line">
      <div className="wrap">
        <h2 className="section-title">{t("specialLine")}</h2>
        <div className="mosaic" data-count={products.length}>
          {products.map((product) => {
            const path = localize(getProductDetailPath(product));
            return (
              <article key={product._id}>
                <Link to={path} className="mosaic-shot" tabIndex={-1} aria-hidden="true">
                  <ProductPhoto image={product.image} variant="large" fallback={<span className="no-photo">{productFlavour(product)}<small>{product.vol}</small></span>} />
                </Link>
                <div className="min-w-0">
                  <h3><Link to={path}>{productTitle(product)} {product.vol}</Link></h3>
                  <p>{product.price}</p>
                </div>
                <AddButton product={product} />
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SpecialLine;
