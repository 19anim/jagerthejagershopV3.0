import { useState } from "react";
import { useLocale } from "../../context/locale.context";
import { errorText } from "../../services/game.api";
import { offersApi } from "../../services/offers.api";
import { fill } from "../../utils/offers/offers";
import { formatPrice } from "../../utils/product.utils";

const MAX_TIERS = 5;
const toRows = (product) => (product.quantityPrices || []).map(({ from, price }) => ({ from, price }));

// What one step means in money, or why it cannot be saved.
export const tierVerdict = (product, rows, index, t) => {
  const { from, price } = rows[index];
  if (!(from > 1) || !(price > 0)) return null;
  const steps = rows.filter((row) => row.from > 1 && row.from < from).sort((a, b) => b.from - a.from);
  const normal = product.priceInInteger * from;
  if (price >= product.priceInInteger || (steps[0]?.price > 0 && price >= steps[0].price)) return { text: t("adminTierDear"), isWarning: true };
  const text = fill(t("adminTierSum"), { from, total: formatPrice(price * from), amount: formatPrice(normal - price * from), percent: Math.round((1 - price / product.priceInInteger) * 100) });
  return price * 2 < product.priceInInteger ? { text: `${text} ${t("adminHalf")}`, isWarning: true } : { text };
};

// Quantity prices, one product at a time.
const QuantityPrices = ({ products }) => {
  const { t } = useLocale();
  const [saved, setSaved] = useState(() => new Map(products.map((product) => [product._id, toRows(product)])));
  const [id, setId] = useState(products[0]._id);
  const [rows, setRows] = useState(() => toRows(products[0]));
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const product = products.find(({ _id }) => _id === id) || products[0];

  const pick = (next) => {
    setId(next);
    setRows(saved.get(next));
    setMessage("");
  };
  const change = (index, name, value) => {
    setMessage("");
    setRows(rows.map((row, i) => (i === index ? { ...row, [name]: value === "" ? "" : Number(value) } : row)));
  };
  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    setIsBusy(true);
    try {
      const { quantityPrices } = await offersApi.saveQuantityPrices(id, rows);
      setSaved(new Map(saved).set(id, quantityPrices));
      setRows(quantityPrices);
      setMessage(t("adminGameSaved"));
    } catch (error) {
      setMessage(errorText(error, t("adminGameSaveFailed")));
    } finally {
      setIsBusy(false);
    }
  };
  const nameOf = ({ _id, name }) => (saved.get(_id).length ? `${name} (${fill(t("adminTierHas"), { n: saved.get(_id).length })})` : name);

  return (
    <form className="brand-panel grid gap-5 p-5 md:p-7" onSubmit={submit}>
      <div>
        <h2 className="font-heading text-2xl font-bold">{t("adminTiers")}</h2>
        <p className="mt-2 max-w-[72ch] text-soft">{t("adminTiersBody")}</p>
      </div>
      <label className="grid max-w-xl gap-1.5 text-sm text-soft">
        {t("adminTierProduct")}
        <select className="field w-full text-base" value={id} onChange={({ target }) => pick(target.value)}>
          {products.map((one) => <option key={one._id} value={one._id}>{nameOf(one)}</option>)}
        </select>
        {fill(t("adminTierNormal"), { price: formatPrice(product.priceInInteger) })}
      </label>
      {rows.length === 0 && <p className="text-soft">{t("adminTierNoneYet")}</p>}
      {rows.map((row, index) => {
        const verdict = tierVerdict(product, rows, index, t);
        return (
          <div key={index} className="grid gap-2">
            <div className="grid max-w-xl grid-cols-[1fr_1.4fr_auto] items-end gap-3">
              <label className="grid gap-1.5 text-sm text-soft">{t("adminTierFrom")}<input className="field w-full text-base" type="number" inputMode="numeric" min={2} max={9999} step={1} required value={row.from} onChange={({ target }) => change(index, "from", target.value)} /></label>
              <label className="grid gap-1.5 text-sm text-soft">{t("adminTierPrice")}<input className="field w-full text-base" type="number" inputMode="numeric" min={1} step={1} required value={row.price} onChange={({ target }) => change(index, "price", target.value)} /></label>
              <button type="button" className="grid size-12 place-items-center rounded-full text-xl hover:bg-raise" aria-label={fill(t("adminTierDrop"), { from: row.from })} onClick={() => { setMessage(""); setRows(rows.filter((_, i) => i !== index)); }}><ion-icon name="trash-outline"></ion-icon></button>
            </div>
            {verdict && <p role="status" className={`text-sm ${verdict.isWarning ? "font-semibold text-[color:var(--warn)]" : "text-soft"}`}>{verdict.text}</p>}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <button className="brand-button disabled:opacity-60" disabled={isBusy}>{t("save")}</button>
        {rows.length < MAX_TIERS && <button type="button" className="brand-button-outline" onClick={() => setRows([...rows, { from: "", price: "" }])}>{t("adminTierNew")}</button>}
        <span role="status">{message}</span>
      </div>
    </form>
  );
};

export default QuantityPrices;
