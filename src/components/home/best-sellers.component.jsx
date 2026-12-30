import { Link } from "react-router-dom";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { getProductDetailPath, productTitle } from "../../utils/product.utils";

const BestSellers = ({ products, isLoading }) => {
  const { localize, t } = useLocale();
  if (!isLoading && products.length === 0) return null;

  return (
    <section className="wrap home-section">
      <h2 className="section-title">{t("bestSellers")}</h2>
      <div className="best-sellers" data-count={isLoading ? 2 : products.length} aria-busy={isLoading}>
        {isLoading && [0, 1].map((i) => <div key={i} className="feature-card h-[540px] animate-pulse" />)}
        {products.map((product) => {
          const path = localize(getProductDetailPath(product));
          return (
            <article key={product._id} className="feature-card">
              <Link to={path} className="feature-shot" tabIndex={-1} aria-hidden="true">
                <ProductPhoto image={product.image} variant="large" />
              </Link>
              <div className="feature-copy">
                <h3><Link to={path}>{productTitle(product)}</Link></h3>
                <p>{product.vol}</p>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5">
                  <strong>{product.price}</strong>
                  <AddButton product={product} text />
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
