import { useContext } from "react";
import { Link } from "react-router-dom";
import ProductPhoto from "../product-photo/product-photo.component";
import { CategoriesContext } from "../../context/categories.context";
import { useLocale } from "../../context/locale.context";
import { categoryIcon, categoryTitle } from "../../utils/category.utils";
import "../counter/counter.css";
import "./category-tiles.css";

// The medicine cabinet: categories with something to sell stand open, the others are closed drawers.
// `products` is null while loading; until then nobody knows which are which.
const CategoryTiles = ({ products }) => {
  const { categories } = useContext(CategoriesContext);
  const { localize, t } = useLocale();
  if (categories.length === 0) return null;

  const counted = categories.map((category) => ({ category, count: products?.filter((product) => product.category?._id === category._id).length ?? 0 }));
  const open = counted.filter(({ count }) => count > 0);
  const closed = products ? counted.filter(({ count }) => count === 0) : [];

  return (
    <section className="cabinet-section" aria-busy={!products}>
      <div className="wrap">
        <h2 className="section-title">{t("cabinetTitle")}</h2>
        <div className="cabinet">
          {open.length > 0 && (
            <ul className="cabinet-open" data-count={Math.min(open.length, 4)}>
              {open.map(({ category, count }) => (
                <li key={category._id}>
                  <Link to={localize(`/products/${category.slug}`)}>
                    <span className="niche"><ProductPhoto image={category.image} variant="large" fallback={<ion-icon name={categoryIcon(category)}></ion-icon>} /></span>
                    <span className="plank"><span className="brass-label"><strong>{categoryTitle(category)}</strong> <small>{count} {t("productsUnit")}</small></span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {closed.length > 0 && (
            <ul className="cabinet-drawers" style={{ "--columns": closed.length }}>
              {closed.map(({ category }) => (
                <li key={category._id}>
                  <Link className="drawer" to={localize(`/products/${category.slug}`)}>
                    <span><strong>{categoryTitle(category)}</strong> <small>{t("comingSoon")}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default CategoryTiles;
