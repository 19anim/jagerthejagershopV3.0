import { useState } from "react";
import ProductPhoto from "../product-photo/product-photo.component";
import QuantityStepper from "../quantity-stepper/quantity-stepper.component";
import { useLocale } from "../../context/locale.context";
import { comboTitle, fill, normalTotal, totalWithTiers } from "../../utils/offers/offers";
import { formatPrice } from "../../utils/product.utils";

const MAX_QUANTITY = 99;
const MAX_PRODUCTS = 8;

const Field = ({ label, children }) => <label className="grid content-start gap-1.5 text-sm text-soft">{label}{children}</label>;

// What the combo costs next to its bottles, said while the owner types. `isWarning` marks what buyers would not see, or
// a price that looks like a slip.
export const comboVerdict = (parts, price, t) => {
  const pieces = parts.reduce((total, { quantity }) => total + quantity, 0);
  if (pieces < 2) return { text: t("adminComboPick") };
  const normal = normalTotal(parts);
  const sum = fill(t("adminComboSum"), { normal: formatPrice(normal) });
  if (!price) return { text: sum };
  if (price > normal) return { text: `${sum} ${fill(t("adminComboDearer"), { amount: formatPrice(price - normal) })}`, isWarning: true };
  if (price === normal) return { text: fill(t("adminComboDear"), { normal: formatPrice(normal) }), isWarning: true };
  const withTiers = totalWithTiers(parts);
  if (price >= withTiers) return { text: `${sum} ${fill(t("adminComboTier"), { amount: formatPrice(withTiers) })}`, isWarning: true };
  const off = `${sum} ${fill(t("adminComboOff"), { amount: formatPrice(normal - price), percent: Math.round(((normal - price) / normal) * 100) })}`;
  return price * 2 < normal ? { text: `${off} ${t("adminHalf")}`, isWarning: true } : { text: off };
};

const ComboForm = ({ combo, products, isBusy, onSave, onCancel }) => {
  const { t } = useLocale();
  const [form, setForm] = useState(combo);
  // Products deleted since drop out here, and for good on the next save.
  const quantityOf = (id) => form.items.find(({ product }) => product === id)?.quantity || 0;
  const parts = products.filter(({ _id }) => quantityOf(_id) > 0).map((product) => ({ product, quantity: quantityOf(product._id) }));
  const isFull = parts.length >= MAX_PRODUCTS;
  const verdict = comboVerdict(parts, Number(form.price), t);
  const pieces = parts.reduce((total, { quantity }) => total + quantity, 0);

  const set = (change) => setForm({ ...form, ...change });
  const step = (id, by) => {
    const quantity = Math.min(quantityOf(id) + by, MAX_QUANTITY);
    const others = form.items.filter(({ product }) => product !== id);
    set({ items: quantity > 0 ? [...others, { product: id, quantity }] : others });
  };
  const submit = (event) => {
    event.preventDefault();
    const { _id, name, startDay, endDay, enabled } = form;
    onSave({ _id, name, price: Number(form.price), startDay: startDay || null, endDay: endDay || null, enabled, items: parts.map(({ product, quantity }) => ({ product: product._id, quantity })) });
  };

  return (
    <form onSubmit={submit} className="mt-5 grid grid-cols-1 gap-6 rounded-[20px] bg-night p-4 md:p-6" aria-label={t(combo._id ? "adminComboEdit" : "adminComboNew")}>
      <Field label={t("adminComboName")}>
        <input className="field w-full text-base" maxLength={60} required value={form.name} onChange={({ target }) => set({ name: target.value })} />
        {form.name.trim() && <span>{fill(t("adminComboNameHint"), { name: comboTitle(form.name.trim(), t) })}</span>}
      </Field>
      <fieldset className="min-w-0">
        <legend className="mb-2 font-semibold">{t("adminComboItems")}</legend>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {products.map((product) => {
            const quantity = quantityOf(product._id);
            return (
              <li key={product._id} className={`flex items-center gap-3 rounded-[14px] border p-2 pr-3 ${quantity ? "border-mainOrange" : "border-edge"}`}>
                <span className="size-12 flex-none overflow-hidden rounded-[10px]"><ProductPhoto image={product.image} variant="thumbnail" compact /></span>
                <span className="min-w-0 flex-1 text-sm">{product.name}<span className="block tabular-nums text-soft">{formatPrice(product.priceInInteger)}</span></span>
                {quantity > 0 ? <QuantityStepper quantity={quantity} max={MAX_QUANTITY} removable onStep={(by) => step(product._id, by)} /> : (
                  <button type="button" className="grid size-11 flex-none place-items-center rounded-full border border-edge text-xl hover:border-mainOrange disabled:opacity-40" disabled={isFull} aria-label={`${t("increase")}: ${product.name}`} onClick={() => step(product._id, 1)}><ion-icon name="add-outline"></ion-icon></button>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("adminComboPrice")}><input className="field w-full text-base" type="number" inputMode="numeric" min={1} step={1} required value={form.price} onChange={({ target }) => set({ price: target.value })} /></Field>
        <Field label={t("adminComboStart")}><input className="field w-full text-base" type="date" value={form.startDay || ""} onChange={({ target }) => set({ startDay: target.value })} /></Field>
        <Field label={t("adminComboEnd")}><input className="field w-full text-base" type="date" min={form.startDay || undefined} value={form.endDay || ""} onChange={({ target }) => set({ endDay: target.value })} /></Field>
      </div>
      <p role="status" className={`text-lg ${verdict.isWarning ? "font-semibold text-[color:var(--warn)]" : ""}`}>{verdict.text}</p>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" className="size-5 accent-mainOrange" checked={form.enabled} onChange={({ target }) => set({ enabled: target.checked })} />
        {t("adminComboOn")}
      </label>
      <div className="flex flex-wrap gap-3">
        <button className="brand-button disabled:opacity-60" disabled={isBusy || pieces < 2}>{t("save")}</button>
        <button type="button" className="brand-button-outline" disabled={isBusy} onClick={onCancel}>{t("adminComboCancel")}</button>
      </div>
    </form>
  );
};

export default ComboForm;
