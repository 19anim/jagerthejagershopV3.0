import { useContext } from "react";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { comboTitle, fill, offerText, partText } from "../../utils/offers/offers";
import { formatPrice } from "../../utils/product.utils";

// What combos and quantity prices take off, one line each. For the cart, and for an order that was placed.
export const OfferLines = ({ offers, className = "" }) => {
  const { t } = useLocale();
  return (offers || []).map((offer) => (
    <div key={`${offer.kind}${offer.ref || offer.name}`} className={`flex justify-between gap-4 ${className}`}>
      <p className="min-w-0 [overflow-wrap:anywhere]">{offerText(offer, t)}</p>
      <p className="flex-none tabular-nums">-{formatPrice(offer.saving)}</p>
    </div>
  ));
};

// At most one sentence: the combo that the chosen bottles nearly complete.
export const CartSuggestion = ({ className = "" }) => {
  const { suggestion, addItemsToCart } = useContext(CartContext);
  const { t } = useLocale();
  if (!suggestion) return null;
  const { combo, missing, saving } = suggestion;
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-5 gap-y-1 rounded-[14px] border border-edge px-4 py-3 text-sm ${className}`}>
      <p className="min-w-0 flex-1 basis-56 text-soft">{fill(t("suggestBody"), { missing: missing.map(partText).join(", "), combo: comboTitle(combo.name, t), amount: formatPrice(saving) })}</p>
      <button type="button" className="min-h-11 flex-none font-semibold underline underline-offset-4 hover:text-mainOrange" onClick={() => addItemsToCart(missing.map(({ product, quantity }) => [product, quantity]))}>{t("suggestAdd")}</button>
    </div>
  );
};
