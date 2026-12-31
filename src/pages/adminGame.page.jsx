import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import lionPhoto from "../assets/lion/card.webp";
import nightPhoto from "../assets/night/sign-flicker.webp";
import SeasonProducts from "../components/admin-shop3d-theme/season-products.component";
import Shop3dThemeSelect from "../components/admin-shop3d-theme/shop3d-theme-select.component";
import SeasonChoice from "../components/season/season-choice.component";
import { CategoriesContext } from "../context/categories.context";
import { useLocale } from "../context/locale.context";
import { forgetGameConfig } from "../hooks/useGameConfig.hook";
import { errorText, gameApi } from "../services/game.api";
import { categoryTitle } from "../utils/category.utils";
import { GAMES, LION, NIGHT } from "../utils/game/choice";
import { SKINS } from "../utils/game/skins";

const MAX_TIERS = 6;

const NumberField = ({ label, value, onChange, min = 0, max }) => (
  <label className="grid gap-1.5 text-sm text-soft">
    {label}
    <input className="field w-full text-base" type="number" inputMode="numeric" min={min} max={max} required value={value} onChange={(event) => onChange(event.target.value === "" ? "" : Number(event.target.value))} />
  </label>
);

const Switch = ({ label, help, checked, onChange }) => (
  <label className="flex cursor-pointer items-start gap-3">
    <input type="checkbox" role="switch" className="mt-0.5 size-5 flex-none accent-mainOrange" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    <span><b className="font-semibold">{label}</b><span className="block text-sm text-soft">{help}</span></span>
  </label>
);

const Tier = ({ tier, categories, canRemove, onChange, onRemove }) => {
  const { t } = useLocale();
  const set = (change) => onChange({ ...tier, ...change });
  const toggle = (id) => set({ categories: tier.categories.includes(id) ? tier.categories.filter((other) => other !== id) : [...tier.categories, id] });
  // Empty fields of the kind not chosen would be refused, so a new kind starts with a usable value.
  const setType = (type) => set({ type, amount: type === "SHIPPING" ? tier.amount || 20000 : 0, percent: type === "BILL" ? tier.percent || 5 : 0, maxDiscount: type === "BILL" ? tier.maxDiscount : 0 });

  return (
    <li className="rounded-[20px] border border-edge p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NumberField label={t("adminTierScore")} min={1} max={100000} value={tier.score} onChange={(score) => set({ score })} />
        <label className="grid gap-1.5 text-sm text-soft">
          {t("adminTierType")}
          <select className="field w-full text-base" value={tier.type} onChange={(event) => setType(event.target.value)}>
            <option value="SHIPPING">{t("adminTierShipping")}</option>
            <option value="BILL">{t("adminTierBill")}</option>
          </select>
        </label>
        {tier.type === "SHIPPING" ? (
          <NumberField label={t("adminTierAmount")} min={1000} max={1000000} value={tier.amount} onChange={(amount) => set({ amount })} />
        ) : (
          <>
            <NumberField label={t("adminTierPercent")} min={1} max={50} value={tier.percent} onChange={(percent) => set({ percent })} />
            <NumberField label={t("adminTierMax")} value={tier.maxDiscount} onChange={(maxDiscount) => set({ maxDiscount })} />
          </>
        )}
        <NumberField label={t("adminTierMinOrder")} value={tier.minOrder} onChange={(minOrder) => set({ minOrder })} />
      </div>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm text-soft">{t("adminTierCategories")}</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <label key={category._id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-edge px-4 text-sm has-[:checked]:border-mainOrange">
              <input type="checkbox" className="size-4 accent-mainOrange" checked={tier.categories.includes(category._id)} onChange={() => toggle(category._id)} />
              {categoryTitle(category)}
            </label>
          ))}
        </div>
      </fieldset>
      {canRemove && <button type="button" className="mt-4 min-h-11 font-semibold text-red-300" onClick={onRemove}>{t("adminTierRemove")}</button>}
    </li>
  );
};

const GAME_THEMES = ["season", ...GAMES];
const PHOTOS = { [LION]: lionPhoto, [NIGHT]: nightPhoto };

const AdminGamePage = () => {
  const { t, localize } = useLocale();
  const { categories } = useContext(CategoriesContext);
  const [saved, setSaved] = useState(null); // what the shop uses now
  const [config, setConfig] = useState(null); // the form, which may hold changes not saved yet
  const [quickStatus, setQuickStatus] = useState("");
  const [given, setGiven] = useState(0);
  const [status, setStatus] = useState("");

  useEffect(() => {
    gameApi
      .adminConfig()
      .then(({ givenThisWeek, ...answer }) => {
        setGiven(givenThisWeek);
        setSaved(answer);
        setConfig(answer);
      })
      .catch(() => setStatus(t("adminGameLoadFailed")));
  }, []);

  const set = (change) => {
    setStatus("");
    setConfig({ ...config, ...change });
  };
  // The switch and the season of the game work at once, without sending what is half typed below.
  const setQuick = async (change) => {
    const before = saved;
    setQuickStatus("");
    setSaved({ ...saved, ...change });
    try {
      const answer = await gameApi.saveConfig({ ...before, ...change });
      setSaved(answer);
      setConfig((form) => ({ ...form, enabled: answer.enabled, theme: answer.theme }));
      forgetGameConfig();
      setQuickStatus(t("adminGameSaved"));
    } catch (error) {
      setSaved(before);
      setQuickStatus(errorText(error, t("adminGameSaveFailed")));
    }
  };
  const setTier = (index, tier) => set({ tiers: config.tiers.map((other, i) => (i === index ? tier : other)) });
  const addTier = () => set({ tiers: [...config.tiers, { score: (config.tiers.at(-1).score || 0) + 1000, type: "SHIPPING", amount: 20000, percent: 0, maxDiscount: 0, minOrder: 0, categories: [] }] });

  const save = async (event) => {
    event.preventDefault();
    setStatus("");
    try {
      const answer = await gameApi.saveConfig(config);
      setSaved(answer);
      setConfig(answer);
      forgetGameConfig();
      setStatus(t("adminGameSaved"));
    } catch (error) {
      setStatus(errorText(error, t("adminGameSaveFailed")));
    }
  };

  return (
    <section className="wrap max-w-5xl py-10">
      <h1 className="section-title mb-7">{t("adminGameTitle")}</h1>
      <div className="mb-5"><Shop3dThemeSelect /></div>
      {!config && status && <p role="alert">{status}</p>}
      {saved && (
        <div className="brand-panel mb-5 grid gap-6 p-5 md:p-7">
          <Switch label={t("adminGameEnabled")} help={t("adminGameEnabledHelp")} checked={saved.enabled} onChange={(enabled) => setQuick({ enabled })} />
          <SeasonChoice
            name="game-theme"
            legend={t("adminGameTheme")}
            help={t("adminGameThemeHelp")}
            options={GAME_THEMES.map((theme) => ({
              value: theme, icon: "sync-outline", scene: SKINS[theme]?.scene, art: SKINS[theme]?.art.low[0], photo: PHOTOS[theme],
              label: t(theme === "season" ? "adminGameTheme_season" : `gameTitle_${theme}`),
            }))}
            value={saved.theme}
            onChange={(theme) => setQuick({ theme })}
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {saved.enabled && (
              <Link className="brand-button-outline" to={localize(`/game${saved.theme === "season" ? "" : `?theme=${saved.theme}`}`)}>{t("adminGameTry")}</Link>
            )}
            <span role="status" className="text-sm text-soft">{quickStatus}</span>
          </div>
        </div>
      )}
      <SeasonProducts />
      {config && (
        <form onSubmit={save} className="grid gap-5">
          <div className="brand-panel grid gap-5 p-5 md:p-7">
            <Switch label={t("adminGameRewards")} help={t("adminGameRewardsHelp")} checked={config.rewardsEnabled} onChange={(rewardsEnabled) => set({ rewardsEnabled })} />
            <p className="max-w-[72ch] rounded-[14px] bg-raise p-4 text-sm">{t("adminGameLaw")}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField label={`${t("adminGameWeekly")}. ${t("adminGameGiven").replace("{n}", given)}`} max={10000} value={config.weeklyLimit} onChange={(weeklyLimit) => set({ weeklyLimit })} />
              <NumberField label={t("adminGameDays")} min={1} max={90} value={config.voucherDays} onChange={(voucherDays) => set({ voucherDays })} />
            </div>
            <Switch label={t("adminGameOrderBonus")} help={t("adminGameOrderBonusHelp")} checked={config.orderBonus !== false} onChange={(orderBonus) => set({ orderBonus })} />
          </div>
          <div className="brand-panel p-5 md:p-7">
            <h2 className="mb-4 font-heading text-2xl font-bold">{t("adminGameTiers")}</h2>
            <ul className="grid gap-4">
              {config.tiers.map((tier, i) => (
                <Tier key={i} tier={tier} categories={categories} canRemove={config.tiers.length > 1} onChange={(next) => setTier(i, next)} onRemove={() => set({ tiers: config.tiers.filter((_, other) => other !== i) })} />
              ))}
            </ul>
            {config.tiers.length < MAX_TIERS && <button type="button" className="brand-button-outline mt-4" onClick={addTier}>{t("adminTierAdd")}</button>}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button className="brand-button">{t("save")}</button>
            <span role="status">{status}</span>
          </div>
        </form>
      )}
    </section>
  );
};

export default AdminGamePage;
