import { useContext, useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import ProductCard from "../components/productCard/productCard.component";
import ProductDiscoveryControls from "../components/product-discovery-controls/product-discovery-controls.component";
import { HeaderDecor } from "../components/season/season-decor.component";
import { CategoriesContext } from "../context/categories.context";
import { useLocale } from "../context/locale.context";
import { useProducts } from "../hooks/useProducts.hook";
import { useShop3dTheme } from "../hooks/useShop3dTheme.hook";
import { categoryTitle, groupByCategory } from "../utils/category.utils";
import { filterAndSortProducts, readFilters, writeFilter } from "../utils/product.utils";
import { FACEBOOK_URL } from "../utils/shop-links";
import "../components/catalogue/catalogue.css";

const Grid = ({ products }) => (
  <div className="product-grid">
    {products.map((product) => <ProductCard key={product._id} product={product} />)}
  </div>
);

// One page for "all products" and for a single category (/products/:slug).
const CataloguePage = () => {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const { categories, isCategoriesLoaded } = useContext(CategoriesContext);
  const { products, isLoading, hasError } = useProducts();
  const { localize, t } = useLocale();
  const theme = useShop3dTheme();
  const filters = readFilters(params);

  const category = slug ? categories.find((item) => item.slug === slug) : null;
  const inCategory = useMemo(
    () => (slug ? products.filter((product) => product.category?.slug === slug) : products),
    [products, slug]
  );
  const visible = useMemo(() => filterAndSortProducts(inCategory, filters), [inCategory, params]);
  const isUnknown = Boolean(slug) && isCategoriesLoaded && !category && inCategory.length === 0;
  const isBusy = isLoading || (Boolean(slug) && !isCategoriesLoaded);
  const title = category ? categoryTitle(category) : t(isUnknown ? "products" : "allProducts");

  const setFilter = (key, value) => setParams((current) => writeFilter(current, key, value), { replace: true });
  const clearFilters = () =>
    setParams((current) => ["searchTerm", "volume", "inStockOnly"].reduce((next, key) => writeFilter(next, key, ""), current), { replace: true });

  const content = () => {
    if (isBusy) {
      return (
        <div className="product-grid" aria-busy="true" aria-label={t("loading")}>
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="product-skeleton" />)}
        </div>
      );
    }
    if (hasError) return <div className="catalogue-empty" role="alert"><p>{t("productsLoadFailed")}</p></div>;
    if (isUnknown) {
      return (
        <div className="catalogue-empty">
          <p>{t("categoryNotFound")}</p>
          <Link className="brand-button" to={localize("/products/all")}>{t("allProducts")}</Link>
        </div>
      );
    }
    if (inCategory.length === 0) {
      return (
        <div className="catalogue-empty">
          <h2 className="font-heading text-3xl font-bold">{t("comingSoon")}</h2>
          <p>{t("comingSoonBody")}</p>
          <a className="brand-button" href={FACEBOOK_URL} target="_blank" rel="noreferrer">{t("messageShop")}</a>
        </div>
      );
    }
    if (visible.length === 0) {
      return (
        <div className="catalogue-empty">
          <p>{t("emptyFilteredProducts")}</p>
          <button type="button" className="brand-button" onClick={clearFilters}>{t("clearFilters")}</button>
        </div>
      );
    }
    if (slug) return <Grid products={visible} />;
    return groupByCategory(visible, categories).map((group) => (
      <section key={group.category?._id || "other"} className="catalogue-group">
        <h2>{group.category ? categoryTitle(group.category) : t("otherProducts")}</h2>
        <Grid products={group.products} />
      </section>
    ));
  };

  return (
    <>
      <header className="catalogue-head" data-season={theme || "none"}>
        <h1 className="wrap">{title}</h1>
        <HeaderDecor theme={theme} />
      </header>
      <div className="wrap catalogue">
        <ProductDiscoveryControls
          categories={categories}
          activeSlug={slug}
          products={inCategory}
          filters={filters}
          onFilterChange={setFilter}
          search={params.toString()}
        />
        <p role="status" className="sr-only">{!isBusy && !hasError && `${visible.length} ${t("productsUnit")}`}</p>
        {content()}
      </div>
    </>
  );
};

export default CataloguePage;
