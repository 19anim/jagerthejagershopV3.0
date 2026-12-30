import { useEffect, useState } from "react";
import ProductPhoto from "../product-photo/product-photo.component";
import { useLocale } from "../../context/locale.context";
import { useProducts } from "../../hooks/useProducts.hook";
import { settingsApi } from "../../services/settings.api";
import { bottleModel } from "../../utils/bottle-art";
import { getProductStock } from "../../utils/product.utils";
import { MAX_BOTTLES } from "../../utils/shop3d/stations";
import { THEMES, themeByDate } from "../../utils/shop3d/themes";

// Admin control: which bottles stand in the seasonal corner of the 3D shop. Only products with a
// 3D bottle can be ticked. A season with nothing ticked uses the shop's three default bottles.
const SeasonProducts = () => {
  const { t } = useLocale();
  const { products, isLoading } = useProducts();
  const [season, setSeason] = useState(() => themeByDate(new Date()) || THEMES[0]);
  const [picks, setPicks] = useState(null); // null until the saved lists are here
  const [status, setStatus] = useState("");

  useEffect(() => {
    settingsApi
      .getShop3dTheme()
      .then((data) => setPicks(data?.seasonProducts || {}))
      .catch(() => setStatus("seasonProductsLoadFailed"));
  }, []);

  const bottles = products.filter(bottleModel);
  // Products deleted since the last save drop out here, and for good on the next save.
  const ticked = (picks?.[season] || []).filter((id) => bottles.some((product) => product._id === id));
  const isFull = ticked.length >= MAX_BOTTLES;

  const toggle = (id) => {
    setStatus("");
    setPicks({ ...picks, [season]: ticked.includes(id) ? ticked.filter((other) => other !== id) : [...ticked, id] });
  };
  const save = async () => {
    setStatus("");
    try {
      await settingsApi.setSeasonProducts(season, ticked);
      setStatus("seasonProductsSaved");
    } catch (_error) {
      setStatus("seasonProductsSaveFailed");
    }
  };

  return (
    <section className="brand-panel mb-6 p-4" aria-labelledby="season-products">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="season-products" className="font-heading text-sm font-bold">{t("seasonProducts")}</h2>
        <select aria-label={t("season")} value={season} onChange={(event) => { setSeason(event.target.value); setStatus(""); }} className="rounded-[14px] border border-edge bg-ink px-3 py-2">
          {THEMES.map((theme) => <option key={theme} value={theme}>{t(`shop3dTheme_${theme}`)}</option>)}
        </select>
        <span className="text-sm tabular-nums text-soft">{ticked.length}/{MAX_BOTTLES}</span>
      </div>
      <p className="mt-2 text-sm text-soft">{t("seasonProductsHelp")}</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {!isLoading && bottles.map((product) => {
          const isTicked = ticked.includes(product._id);
          return (
            <li key={product._id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-[14px] border border-edge p-2 has-[:checked]:border-mainOrange has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
                <input type="checkbox" className="ml-1 size-5 flex-none accent-mainOrange" checked={isTicked} disabled={!picks || (isFull && !isTicked)} onChange={() => toggle(product._id)} />
                <span className="size-12 flex-none overflow-hidden rounded-[10px]"><ProductPhoto image={product.image} variant="thumbnail" compact /></span>
                <span className="text-sm">
                  {product.name}
                  {getProductStock(product) <= 0 && <span className="block text-soft">{t("soldOut")}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="brand-button" disabled={!picks || isLoading} onClick={save}>{t("save")}</button>
        <span role="status" className="text-sm text-soft">{status && t(status)}</span>
      </div>
    </section>
  );
};

export default SeasonProducts;
