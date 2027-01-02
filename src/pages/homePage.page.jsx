import { useMemo } from "react";
import ShopModeSelector from "../components/shop-mode-selector/shop-mode-selector.component";
import CategoryTiles from "../components/category-tiles/category-tiles.component";
import CardBand from "../components/home/card-band.component";
import GameBand from "../components/home/game-band.component";
import Hero from "../components/home/hero.component";
import BestSellers from "../components/home/best-sellers.component";
import SpecialLine from "../components/home/special-line.component";
import ShowroomBanner from "../components/home/showroom-banner.component";
import { HomeCombos } from "../components/offers/combo-list.component";
import { useLocale } from "../context/locale.context";
import { useProducts } from "../hooks/useProducts.hook";
import { categoryKind } from "../utils/category.utils";
import { filterAndSortProducts } from "../utils/product.utils";
import "../components/home/home.css";
import "../components/home/game-band.css";

const HomePage = () => {
  const { products, isLoading, hasError } = useProducts();
  const { t } = useLocale();
  const [best, special] = useMemo(() => {
    const available = filterAndSortProducts(products, { inStockOnly: true });
    return [
      available.slice(0, 3),
      available.filter((product) => ["special", "limited"].includes(categoryKind(product.category))).slice(0, 5),
    ];
  }, [products]);

  return (
    <>
      <ShopModeSelector />
      <Hero />
      <CardBand />
      <GameBand />
      <CategoryTiles products={isLoading || hasError ? null : products} />
      {hasError && <p role="alert" className="wrap pt-14 text-soft">{t("productsLoadFailed")}</p>}
      <HomeCombos />
      <BestSellers products={best} isLoading={isLoading} />
      <SpecialLine products={special} />
      <ShowroomBanner />
    </>
  );
};

export default HomePage;
