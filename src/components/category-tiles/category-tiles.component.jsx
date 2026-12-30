import { useContext } from "react";
import { Link } from "react-router-dom";
import ProductPhoto from "../product-photo/product-photo.component";
import { CategoriesContext } from "../../context/categories.context";
import { useLocale } from "../../context/locale.context";
import { categoryIcon, categoryTitle } from "../../utils/category.utils";
import "./category-tiles.css";

// Every category from the API, empty ones included. `products` is null while loading.
const CategoryTiles = ({ products }) => {
  const { categories } = useContext(CategoriesContext);
  const { localize, t } = useLocale();
  if (categories.length === 0) return null;

  const countText = (category) => {
    if (!products) return "\u00a0";
    const count = products.filter((product) => product.category?._id === category._id).length;
    return count ? `${count} ${t("productsUnit")}` : t("comingSoon");
  };

  return (
    <section className="wrap category-tiles-section">
      <h2 className="sr-only">{t("categories")}</h2>
      <div className="category-tiles" style={{ "--columns": Math.min(categories.length, 9) }}>
        {categories.map((category) => (
          <Link key={category._id} to={localize(`/products/${category.slug}`)}>
            <span className="category-shot">
              <ProductPhoto image={category.image} variant="tile" fallback={<ion-icon name={categoryIcon(category)}></ion-icon>} />
            </span>
            <strong>{categoryTitle(category)}</strong>
            <small>{countText(category)}</small>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default CategoryTiles;
