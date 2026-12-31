import { useEffect, useState } from "react";
import { useLocale } from "../context/locale.context";
import { deliveryApi } from "../services/delivery.api";
import { errorText } from "../services/game.api";
import { formatPrice } from "../utils/product.utils";
import { searchWards } from "../utils/ward.utils";

// GrabExpress in Ho Chi Minh City, from the page below, updated 8 July 2026.
const GRAB_PAGE = "https://www.grab.com/vn/en/blog/bang-thong-tin-cac-dich-vu-tren-ung-dung-grab/";
const GRAB = [
  { name: "GrabExpress Nhanh", rates: { firstKm: 2, firstFee: 13711, perKm: 4742 } },
  { name: "GrabExpress Ưu Tiên", rates: { firstKm: 2, firstFee: 19636, perKm: 6873 } },
];
const FIELDS = [["firstKm", 0, 50, 0.1], ["firstFee", 0, 500000, 1], ["perKm", 0, 100000, 1], ["maxKm", 1, 300, 0.1]];

const AdminDeliveryPage = () => {
  const { t } = useLocale();
  const [rates, setRates] = useState(null); // the form, which may hold changes not saved yet
  const [wards, setWards] = useState([]); // with the fees buyers get now
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const show = (config) => {
    setRates(config.rates);
    setWards(config.wards);
  };
  useEffect(() => {
    deliveryApi.config().then(show).catch(() => setStatus(t("adminDeliveryLoadFailed")));
  }, []);

  const set = (change) => {
    setStatus("");
    setRates({ ...rates, ...change });
  };
  const save = async (event) => {
    event.preventDefault();
    setStatus("");
    setIsSaving(true);
    try {
      show(await deliveryApi.saveConfig(rates));
      setStatus(t("adminGameSaved"));
    } catch (error) {
      setStatus(errorText(error, t("adminGameSaveFailed")));
    } finally {
      setIsSaving(false);
    }
  };
  const found = searchWards(wards, query);
  const farCount = wards.filter(({ fee }) => fee === null).length;

  return (
    <section className="wrap max-w-5xl py-10">
      <h1 className="section-title mb-7">{t("adminDelivery")}</h1>
      {!rates && status && <p role="alert">{status}</p>}
      {rates && (
        <>
          <form onSubmit={save} className="brand-panel mb-5 grid gap-5 p-5 md:p-7">
            <p className="max-w-[72ch] text-soft">{t("adminDeliveryBody")}</p>
            <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FIELDS.map(([name, min, max, step]) => (
                <label key={name} className="grid gap-1.5 text-sm text-soft">
                  {t(`adminDelivery_${name}`)}
                  <input className="field w-full text-base" type="number" inputMode="decimal" min={min} max={max} step={step} required value={rates[name]} onChange={({ target }) => set({ [name]: target.value === "" ? "" : Number(target.value) })} />
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-soft">{t("adminDeliveryPreset")}</span>
              {GRAB.map((preset) => (
                <button key={preset.name} type="button" className="min-h-11 rounded-full border border-edge px-4 text-sm font-semibold hover:border-mainOrange" onClick={() => set(preset.rates)}>{preset.name}</button>
              ))}
              <a className="text-sm underline underline-offset-4" href={GRAB_PAGE} target="_blank" rel="noreferrer">{t("adminDeliverySource")}</a>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button className="brand-button disabled:opacity-60" disabled={isSaving}>{t("save")}</button>
              <span role="status">{status}</span>
            </div>
          </form>
          <div className="brand-panel p-5 md:p-7">
            <h2 className="font-heading text-2xl font-bold">{t("adminDeliveryWards")}</h2>
            <p className="mb-4 mt-2 text-soft">{t("adminDeliveryFar").replace("{n}", farCount).replace("{all}", wards.length)}</p>
            <label className="mb-4 grid gap-1.5 text-sm text-soft">
              {t("adminDeliverySearch")}
              <input className="field w-full text-base" type="search" value={query} onChange={({ target }) => setQuery(target.value)} />
            </label>
            <div className="max-h-[560px] overflow-y-auto" tabIndex={0} role="region" aria-label={t("adminDeliveryWards")}>
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-raise text-sm text-soft">
                  <tr>
                    <th scope="col" className="py-3 pl-3 pr-4 font-medium">{t("ward")}</th>
                    <th scope="col" className="py-3 pr-4 text-right font-medium">Km</th>
                    <th scope="col" className="py-3 pr-3 text-right font-medium">{t("deliveryFee")}</th>
                  </tr>
                </thead>
                <tbody>
                  {found.map((ward) => (
                    <tr key={ward.name} className="border-t border-edge align-top">
                      <th scope="row" className="py-3 pl-3 pr-4 font-semibold">{ward.name}<span className="block text-sm font-normal text-soft">{ward.old}, {ward.district}</span></th>
                      <td className="py-3 pr-4 text-right tabular-nums">{ward.km.toLocaleString("vi-VN")}</td>
                      <td className="whitespace-nowrap py-3 pr-3 text-right tabular-nums">{ward.fee === null ? t("deliveryFeeLater") : formatPrice(ward.fee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {found.length === 0 && <p className="p-3 text-soft">{t("wardNotFound")}</p>}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default AdminDeliveryPage;
