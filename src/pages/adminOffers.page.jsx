import { useEffect, useState } from "react";
import ComboForm from "../components/admin-offers/combo-form.component";
import QuantityPrices from "../components/admin-offers/quantity-prices.component";
import { useLocale } from "../context/locale.context";
import { forgetCombos } from "../hooks/useCombos.hook";
import { useProducts } from "../hooks/useProducts.hook";
import { errorText } from "../services/game.api";
import { offersApi } from "../services/offers.api";
import { comboTitle, fill } from "../utils/offers/offers";
import { formatPrice } from "../utils/product.utils";

const NEW = { name: "", items: [], price: "", startDay: null, endDay: null, enabled: true };
const dayText = (day) => day.split("-").reverse().join("/");

// Combos and quantity prices. Nothing is on sale until the owner adds it here.
const AdminOffersPage = () => {
  const { t } = useLocale();
  const { products, isLoading, hasError } = useProducts();
  const [combos, setCombos] = useState(null);
  const [draft, setDraft] = useState(null); // the combo in the form
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    offersApi.combos().then(setCombos).catch((error) => setMessage(errorText(error, t("adminGameLoadFailed"))));
  }, []);

  const run = async (work, done) => {
    setMessage("");
    setIsBusy(true);
    try {
      setCombos(await work());
      forgetCombos();
      setDraft(null);
      setMessage(done);
    } catch (error) {
      setMessage(errorText(error, t("adminGameSaveFailed")));
    } finally {
      setIsBusy(false);
    }
  };
  const save = (combo) => run(() => offersApi.saveCombo(combo), t("adminGameSaved"));
  const remove = ({ _id, name }) => {
    if (window.confirm(fill(t("adminComboDeleteAsk"), { name }))) run(() => offersApi.deleteCombo(_id), t("adminGameSaved"));
  };
  const edit = (combo) => {
    setMessage("");
    setDraft(combo);
  };
  const nameOf = (id) => products.find(({ _id }) => _id === id)?.name || "?";
  const days = ({ startDay, endDay }) => [startDay && fill(t("adminComboDays_from"), { start: dayText(startDay) }), endDay && fill(t("adminComboDays_to"), { end: dayText(endDay) })].filter(Boolean).join(" ");

  return (
    <section className="wrap max-w-5xl py-10">
      <h1 className="section-title mb-4">{t("adminOffers")}</h1>
      <p className="max-w-[72ch] text-soft">{t("adminOffersBody")}</p>
      <p className="my-6 max-w-[76ch] rounded-[14px] bg-raise p-4 text-sm">{t("adminOffersLaw")}</p>
      {hasError && <p role="alert" className="mb-5">{t("productsLoadFailed")}</p>}

      <div className="brand-panel mb-5 p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl font-bold">{t("adminCombos")}</h2>
          {!draft && <button type="button" className="brand-button" disabled={!combos || isLoading} onClick={() => edit(NEW)}>{t("adminComboNew")}</button>}
        </div>
        <p role="status" className={message ? "mt-3" : ""}>{message}</p>
        {draft && <ComboForm key={draft._id || "new"} combo={draft} products={products} isBusy={isBusy} onSave={save} onCancel={() => setDraft(null)} />}
        {combos?.length === 0 && !draft && <p className="mt-4 text-soft">{t("adminComboNone")}</p>}
        {combos?.length > 0 && (
          <ul className="mt-5 grid">
            {combos.map((combo) => (
              <li key={combo._id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-edge py-4">
                <div className="min-w-0 flex-1 basis-72">
                  <h3 className="font-heading text-lg font-bold [overflow-wrap:anywhere]">{comboTitle(combo.name, t)}</h3>
                  <p className="text-sm text-soft">{combo.items.map(({ product, quantity }) => `${quantity} x ${nameOf(product)}`).join(", ")}</p>
                  <p className="mt-1 text-sm"><b className="tabular-nums">{formatPrice(combo.price)}</b>{days(combo) && <span className="text-soft">, {days(combo)}</span>}</p>
                </div>
                <p className={`text-sm font-semibold ${combo.state === "LIVE" ? "text-[#8fd6a4]" : ["OFF", "SOON", "ENDED"].includes(combo.state) ? "text-soft" : "text-[color:var(--warn)]"}`}>{t(`comboState_${combo.state}`)}</p>
                <div className="flex gap-2">
                  <button type="button" className="brand-button-outline" disabled={isBusy || isLoading} onClick={() => edit(combo)}>{t("adminComboChange")}</button>
                  <button type="button" className="brand-button-outline" disabled={isBusy} onClick={() => remove(combo)}>{t("adminComboDelete")}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {products.length > 0 && <QuantityPrices products={products} />}
    </section>
  );
};

export default AdminOffersPage;
