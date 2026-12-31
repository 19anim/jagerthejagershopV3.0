import { Link } from "react-router-dom";
import AddButton from "../add-button/add-button.component";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { getProductDetailPath, productTitle } from "../../utils/product.utils";
import "../counter/counter.css";

// The shelf by the door. The plank runs from one side of the screen to the other.
const BestSellers = ({ products, isLoading }) => {
  const { localize, t } = useLocale();
  if (!isLoading && products.length === 0) return null;

  return (
    <section className="best-shelf home-section">
      <div className="wrap">
        <h2 className="section-title">{t("bestSellers")}</h2>
        <div className="best-sellers" data-count={isLoading ? 3 : products.length} aria-busy={isLoading}>
          {isLoading && [0, 1, 2].map((i) => <div key={i} className="on-shelf"><span className="on-shelf-shot animate-pulse" /><span className="plank" /></div>)}
          {products.map((product) => {
            const path = localize(getProductDetailPath(product));
            return (
              <article key={product._id} className="on-shelf">
                <Link to={path} className="on-shelf-shot" tabIndex={-1} aria-hidden="true"><ProductPhoto image={product.image} variant="large" /></Link>
                <div className="plank">
                  <strong className="brass-label">{product.price}</strong>
                  <AddButton product={product} />
                </div>
                <div className="on-shelf-copy">
                  <h3><Link to={path}>{productTitle(product)}</Link></h3>
                  <p>{product.vol}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default BestSellers;
