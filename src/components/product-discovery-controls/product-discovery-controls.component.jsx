import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { categoryTitle } from "../../utils/category.utils";
import { VOLUME_GROUPS, volumeGroup } from "../../utils/product.utils";

const SORT_LABELS = [
  ["best-selling", "sortBestSelling"],
  ["newest", "sortNewest"],
  ["price-asc", "sortPriceAsc"],
  ["price-desc", "sortPriceDesc"],
];

// `products` is the list before filtering: it decides which volumes are worth offering.
const ProductDiscoveryControls = ({ categories, activeSlug, products, filters, onFilterChange, search }) => {
  const { localize, t } = useLocale();
  const tabs = useRef(null);
  const volumes = VOLUME_GROUPS.filter(
    (group) => group === filters.volume || products.some((product) => volumeGroup(product) === group)
  );
  const showVolumes = volumes.length > 1 || Boolean(filters.volume);

  // The chosen category can start outside the visible part of the row on phones.
  useEffect(() => {
    const active = tabs.current?.querySelector("[aria-current]");
    if (active) tabs.current.scrollLeft = active.offsetLeft - 16;
  }, [activeSlug, categories]);

  // A volume means nothing for glasses or lighters, so it does not follow to another category.
  const kept = new URLSearchParams(search);
  kept.delete("vol");
  const suffix = kept.size ? `?${kept}` : "";
  const tab = (slug, label) => (
    <Link key={slug} to={`${localize(`/products/${slug}`)}${suffix}`} aria-current={(activeSlug || "all") === slug ? "page" : undefined}>
      {label}
    </Link>
  );

  return (
    <div className="catalogue-filters">
      <label className="catalogue-search">
        <span className="sr-only">{t("searchProducts")}</span>
        <ion-icon name="search-outline"></ion-icon>
        <input
          type="search"
          value={filters.searchTerm}
          onChange={(event) => onFilterChange("searchTerm", event.target.value)}
          placeholder={t("searchProducts")}
        />
      </label>
      <div className="catalogue-options">
        <label className="catalogue-check">
          <input type="checkbox" checked={filters.inStockOnly} onChange={(event) => onFilterChange("inStockOnly", event.target.checked)} />
          {t("inStockOnly")}
        </label>
        <select aria-label={t("sortBy")} value={filters.sortBy} onChange={(event) => onFilterChange("sortBy", event.target.value)}>
          {SORT_LABELS.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
        </select>
      </div>
      <nav ref={tabs} className="catalogue-tabs" aria-label={t("categories")}>
        {tab("all", t("allCategories"))}
        {categories.map((category) => tab(category.slug, categoryTitle(category)))}
      </nav>
      {showVolumes && (
        <div className="catalogue-volumes" role="group" aria-label={t("volume")}>
          {["", ...volumes].map((group) => (
            <button key={group} type="button" aria-pressed={filters.volume === group} onClick={() => onFilterChange("volume", group)}>
              {t(`volume_${group || "all"}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductDiscoveryControls;
