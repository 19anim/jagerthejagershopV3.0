import { Link } from "react-router-dom";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { getProductDetailPath, productTitle } from "../../utils/product.utils";

// One large card, the other two lie beside it.
const BestSellers = ({ products, isLoading }) => {
  const { localize, t } = useLocale();
  if (!isLoading && products.length === 0) return null;

  return (
    <section className="wrap home-section">
      <h2 className="section-title">{t("bestSellers")}</h2>
      <div className="best-sellers" data-count={isLoading ? 3 : products.length} aria-busy={isLoading}>
        {isLoading && [0, 1, 2].map((i) => <div key={i} className="best-card animate-pulse"><span className="best-shot" /></div>)}
        {products.map((product, i) => {
          const path = localize(getProductDetailPath(product));
          return (
            <article key={product._id} className="best-card">
              <Link to={path} className="best-shot" tabIndex={-1} aria-hidden="true"><ProductPhoto image={product.image} variant="large" /></Link>
              <div className="best-copy">
                <h3><Link to={path}>{productTitle(product)}</Link></h3>
                <p>{product.vol}</p>
                <div>
                  <strong>{product.price}</strong>
                  <AddButton product={product} text={i === 0} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default BestSellers;
