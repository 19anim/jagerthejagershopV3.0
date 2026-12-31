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
const GRAB_FIELDS = [["firstKm", 0, 50, 0.1], ["firstFee", 0, 500000, 1], ["perKm", 0, 100000, 1], ["maxKm", 1, 300, 0.1]];
const SLOW_FIELDS = [["to5", 500000], ["to10", 500000], ["to15", 500000], ["to20", 500000], ["perKm", 500000], ["from", 24], ["until", 24]];
// GHN without a contract, read 31 December 2026.
const GHN_PAGE = "https://ghn.vn/pages/dich-vu-giao-hang";
const ZONES = ["city", "south", "far"];

const Money = ({ label, value, onChange, min = 0, max = 500000, step = 1 }) => (
  <label className="grid gap-1.5 text-sm text-soft">
    {label}
    <input className="field w-full text-base" type="number" inputMode="decimal" min={min} max={max} step={step} required value={value} onChange={({ target }) => onChange(target.value === "" ? "" : Number(target.value))} />
  </label>
);

const AdminDeliveryPage = () => {
  const { t } = useLocale();
  const [rates, setRates] = useState(null); // the form, which may hold changes not saved yet
  const [places, setPlaces] = useState({ wards: [], provinces: [] }); // with the fees buyers get now
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const show = ({ rates: current, wards, provinces }) => {
    setRates(current);
    setPlaces({ wards, provinces });
  };
  useEffect(() => {
    deliveryApi.config().then(show).catch(() => setStatus(t("adminDeliveryLoadFailed")));
  }, []);

  const set = (change) => {
    setStatus("");
    setRates({ ...rates, ...change });
  };
  const setSlow = (change) => set({ slow: { ...rates.slow, ...change } });
  const setGhn = (change) => set({ ghn: { ...rates.ghn, ...change } });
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
  const found = searchWards(places.wards, query);
  const farCount = places.wards.filter(({ by }) => by === "GHN").length;
  const provincesIn = (zone) => places.provinces.filter((province) => province.zone === zone).map(({ name }) => name).join(", ");
  const feeText = ({ fee, by }) => {
    if (fee === null) return t("deliveryFeeLater");
    return by === "GHN" ? `GHN ${t("deliveryFrom").replace("{price}", formatPrice(fee))}` : formatPrice(fee);
  };

  return (
    <section className="wrap max-w-5xl py-10">
      <h1 className="section-title mb-7">{t("adminDelivery")}</h1>
      {!rates && status && <p role="alert">{status}</p>}
      {rates && (
        <>
          <form onSubmit={save} className="mb-5 grid gap-5">
            <div className="brand-panel grid gap-5 p-5 md:p-7">
              <div>
                <h2 className="font-heading text-2xl font-bold">{t("adminDeliveryGrab")}</h2>
                <p className="mt-2 max-w-[72ch] text-soft">{t("adminDeliveryBody")}</p>
              </div>
              <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {GRAB_FIELDS.map(([name, min, max, step]) => (
                  <Money key={name} label={t(`adminDelivery_${name}`)} min={min} max={max} step={step} value={rates[name]} onChange={(value) => set({ [name]: value })} />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-soft">{t("adminDeliveryPreset")}</span>
                {GRAB.map((preset) => (
                  <button key={preset.name} type="button" className="min-h-11 rounded-full border border-edge px-4 text-sm font-semibold hover:border-mainOrange" onClick={() => set(preset.rates)}>{preset.name}</button>
                ))}
                <a className="text-sm underline underline-offset-4" href={GRAB_PAGE} target="_blank" rel="noreferrer">{t("adminDeliverySource")}</a>
              </div>
              <fieldset>
                <legend className="font-semibold">{t("deliverySlow")}</legend>
                <p className="mt-1 max-w-[72ch] text-sm text-soft">{t("adminSlowBody")}</p>
                <div className="mt-3 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {SLOW_FIELDS.map(([name, max]) => (
                    <Money key={name} label={t(`adminSlow_${name}`)} max={max} value={rates.slow[name]} onChange={(value) => setSlow({ [name]: value })} />
                  ))}
                </div>
              </fieldset>
            </div>
            <div className="brand-panel grid gap-6 p-5 md:p-7">
              <div>
                <h2 className="font-heading text-2xl font-bold">{t("adminDeliveryGhn")}</h2>
                <p className="mt-2 max-w-[72ch] text-soft">{t("adminDeliveryGhnBody")}</p>
              </div>
              {ZONES.map((zone) => (
                <fieldset key={zone}>
                  <legend className="font-semibold">{t(`adminGhn_${zone}`)}</legend>
                  {zone !== "city" && <p className="mt-1 max-w-[72ch] text-sm text-soft">{provincesIn(zone)}</p>}
                  <div className="mt-3 grid items-end gap-4 sm:grid-cols-2">
                    <Money label={t(zone === "city" ? "adminGhnFirst3kg" : "adminGhnFirst")} value={rates.ghn[`${zone}First`]} onChange={(value) => setGhn({ [`${zone}First`]: value })} />
                    <Money label={t("adminGhnStep")} value={rates.ghn[`${zone}Step`]} onChange={(value) => setGhn({ [`${zone}Step`]: value })} />
                  </div>
                </fieldset>
              ))}
              <div className="grid items-end gap-4 sm:grid-cols-2">
                <Money label={t("adminGhnSurcharge")} max={100} step={0.01} value={rates.ghn.surcharge} onChange={(surcharge) => setGhn({ surcharge })} />
                <a className="flex min-h-12 items-center text-sm underline underline-offset-4" href={GHN_PAGE} target="_blank" rel="noreferrer">{t("adminGhnSource")}</a>
              </div>
              <p className="max-w-[72ch] rounded-[14px] bg-raise p-4 text-sm">{t("adminGhnAlcohol")}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button className="brand-button disabled:opacity-60" disabled={isSaving}>{t("save")}</button>
              <span role="status">{status}</span>
            </div>
          </form>
          <div className="brand-panel p-5 md:p-7">
            <h2 className="font-heading text-2xl font-bold">{t("adminDeliveryWards")}</h2>
            <p className="mb-4 mt-2 text-soft">{t("adminDeliveryFar").replace("{n}", farCount).replace("{all}", places.wards.length)}</p>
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
                      <td className={`py-3 pr-3 text-right tabular-nums ${ward.by === "GHN" ? "" : "whitespace-nowrap"}`}>{feeText(ward)}</td>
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
