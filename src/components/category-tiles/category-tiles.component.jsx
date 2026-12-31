import { useContext } from "react";
import { Link } from "react-router-dom";
import ProductPhoto from "../product-photo/product-photo.component";
import { CategoriesContext } from "../../context/categories.context";
import { useLocale } from "../../context/locale.context";
import { categoryIcon, categoryTitle } from "../../utils/category.utils";
import "./category-tiles.css";

// Categories with something to sell are large photos, the others one quiet line of links.
// `products` is null while loading; until then nobody knows which are which.
const CategoryTiles = ({ products }) => {
  const { categories } = useContext(CategoriesContext);
  const { localize, t } = useLocale();
  if (categories.length === 0) return null;

  const counted = categories.map((category) => ({ category, count: products?.filter((product) => product.category?._id === category._id).length ?? 0 }));
  const open = counted.filter(({ count }) => count > 0);
  const empty = products ? counted.filter(({ count }) => count === 0) : [];

  return (
    <section className="wrap category-section" aria-busy={!products}>
      <h2 className="section-title">{t("chooseCategory")}</h2>
      {!products && <div className="category-panels" data-count="2"><span className="animate-pulse" /><span className="animate-pulse" /></div>}
      {open.length > 0 && (
        <ul className="category-panels" data-count={Math.min(open.length, 5)}>
          {open.map(({ category, count }) => (
            <li key={category._id}>
              <Link to={localize(`/products/${category.slug}`)}>
                <ProductPhoto image={category.image} variant="large" fallback={<ion-icon name={categoryIcon(category)}></ion-icon>} />
                <span className="category-name"><strong>{categoryTitle(category)}</strong> <small>{count} {t("productsUnit")}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {empty.length > 0 && (
        <div className="category-soon">
          <p>{t("comingSoon")}</p>
          <ul>
            {empty.map(({ category }) => <li key={category._id}><Link to={localize(`/products/${category.slug}`)}>{categoryTitle(category)}</Link></li>)}
          </ul>
        </div>
      )}
    </section>
  );
};

export default CategoryTiles;
