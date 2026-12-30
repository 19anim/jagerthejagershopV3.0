import { useMemo } from "react";
import { Link } from "react-router-dom";
import LoadingSpinner from "../components/loading-spinner/loading-spinner.component";
import Showroom from "../components/showroom3d/showroom.component";
import { useLocale } from "../context/locale.context";
import { useProducts } from "../hooks/useProducts.hook";
import { useShop3dSettings } from "../hooks/useShop3dTheme.hook";
import { SHOP_MODE, useShopMode } from "../hooks/useShopMode.hook";
import { isWebGLAvailable } from "../utils/webgl.utils";

const Shop3DPage = () => {
  const { t, locale } = useLocale();
  const { setMode } = useShopMode();
  const webglOk = useMemo(isWebGLAvailable, []);
  const { products, isLoading } = useProducts();
  const settings = useShop3dSettings();

  if (!webglOk) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="section-title">{t("webglUnsupported")}</h1>
        <p className="max-w-md text-soft">{t("webglUnsupportedBody")}</p>
        <Link to={`/${locale}`} className="brand-button" onClick={() => setMode(SHOP_MODE.CLASSIC)}>{t("shop2D")}</Link>
      </div>
    );
  }
  // The season decides what the room looks like, so it is worth the short wait.
  if (isLoading || settings.isLoading) return <LoadingSpinner />;
  return <Showroom products={products} theme={settings.theme} seasonProducts={settings.seasonProducts} />;
};

export default Shop3DPage;
