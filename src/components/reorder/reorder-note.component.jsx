import { useEffect } from "react";
import { useLocale } from "../../context/locale.context";
import { formatPrice, productTitle } from "../../utils/product.utils";

const hasNewPrice = ({ quantity, priceBefore, priceNow }) => quantity > 0 && priceBefore !== null && priceBefore !== priceNow;

// Above the cart after "Mua lại": what was put back, and whatever is not as it was in the old order.
const ReorderNote = ({ lines }) => {
  const { t } = useLocale();
  // The buyer arrives from further down the page of the order.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);
  const back = lines.filter(({ quantity }) => quantity > 0);
  const name = (line) => (line.name ? [productTitle(line), line.vol].filter(Boolean).join(" ") : t("reorderUnknown"));
  const fill = (key, { wanted, quantity, priceBefore, priceNow }) =>
    t(key).replace("{wanted}", wanted).replace("{quantity}", quantity).replace("{before}", formatPrice(priceBefore)).replace("{now}", formatPrice(priceNow));
  const changes = lines.flatMap((line) => [
    line.kind !== "added" && [line, `reorder_${line.kind}`],
    hasNewPrice(line) && [line, line.priceNow > line.priceBefore ? "reorderDearer" : "reorderCheaper"],
  ].filter(Boolean));
  const isPriceKnown = back.every(({ priceBefore }) => priceBefore !== null);

  return (
    <div role="status" className="mb-6 rounded-[14px] bg-raise p-4">
      <p className="font-semibold">{t("reorderDone").replace("{n}", back.length).replace("{all}", lines.length)}</p>
      {changes.length > 0 && (
        <ul className="mt-2 grid gap-1">
          {changes.map(([line, key], index) => <li key={index}><b>{name(line)}</b>: {fill(key, line)}</li>)}
        </ul>
      )}
      <p className="mt-2 text-sm text-soft">{t(isPriceKnown && changes.length === 0 ? "reorderSame" : "reorderToday")}</p>
    </div>
  );
};

export default ReorderNote;
