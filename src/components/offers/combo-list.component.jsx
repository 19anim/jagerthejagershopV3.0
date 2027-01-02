import ComboCard from "./combo-card.component";
import { useLocale } from "../../context/locale.context";
import { useCombos } from "../../hooks/useCombos.hook";

const MAX_SHOWN = 6;

// The combos on the home page. Nothing at all while the shop has none.
export const HomeCombos = () => {
  const combos = useCombos().slice(0, MAX_SHOWN);
  const { t } = useLocale();
  if (combos.length === 0) return null;
  return (
    <section className="wrap home-section">
      <h2 className="section-title">{t("comboHome")}</h2>
      <div className="combo-list" data-count={combos.length}>{combos.map((combo) => <ComboCard key={combo._id} combo={combo} />)}</div>
    </section>
  );
};

// The combos a product is part of, on its own page.
export const ProductCombos = ({ productId }) => {
  const combos = useCombos().filter(({ items }) => items.some(({ product }) => product._id === productId));
  const { t } = useLocale();
  if (combos.length === 0) return null;
  return (
    <div className="mt-20">
      <h2 className="font-heading text-3xl font-bold">{t("comboInside")}</h2>
      <div className="combo-list" data-count={Math.min(combos.length, 6)}>{combos.map((combo) => <ComboCard key={combo._id} combo={combo} />)}</div>
    </div>
  );
};
