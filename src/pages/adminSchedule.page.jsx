import { useEffect, useState } from "react";
import { useLocale } from "../context/locale.context";
import { refreshSchedule } from "../hooks/useSchedule.hook";
import { deliveryApi } from "../services/delivery.api";
import { errorText } from "../services/game.api";

const MAX_CLOSED = 12;

const NumberField = ({ label, value, onChange, min = 0, max }) => (
  <label className="grid gap-1.5 text-sm text-soft">
    {label}
    <input className="field w-full text-base" type="number" inputMode="numeric" min={min} max={max} required value={value} onChange={({ target }) => onChange(target.value === "" ? "" : Number(target.value))} />
  </label>
);
// The day picker of the browser is drawn for the dark page.
const DayField = ({ label, value, onChange, min, required = false }) => (
  <label className="grid min-w-0 gap-1.5 text-sm text-soft">
    {label}
    <input className="field w-full min-w-0 text-base [color-scheme:dark]" type="date" min={min} required={required} value={value} onChange={({ target }) => onChange(target.value)} />
  </label>
);
const Panel = ({ title, help, children }) => (
  <section className="brand-panel grid gap-5 p-5 md:p-7">
    <div><h2 className="font-heading text-2xl font-bold">{title}</h2>{help && <p className="mt-2 max-w-[72ch] text-soft">{help}</p>}</div>
    {children}
  </section>
);

// On which days the shop delivers. Nothing here is shown to buyers before the owner has set it.
const AdminSchedulePage = () => {
  const { t } = useLocale();
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Each line of days off keeps its own number, so that removing one does not mix up the others.
  const show = (settings) => setForm({ ...settings, closed: settings.closed.map((range, id) => ({ ...range, id })) });
  useEffect(() => {
    deliveryApi.scheduleSettings().then(show).catch(() => setStatus(t("adminScheduleLoadFailed")));
  }, []);

  const set = (change) => {
    setStatus("");
    setForm({ ...form, ...change });
  };
  const setPart = (key, change) => set({ parts: form.parts.map((part) => (part.key === key ? { ...part, ...change } : part)) });
  const setClosed = (id, change) => set({ closed: form.closed.map((range) => (range.id === id ? { ...range, ...change } : range)) });
  const setNotice = (change) => set({ notice: { ...form.notice, ...change } });

  const save = async (event) => {
    event.preventDefault();
    setStatus("");
    setIsSaving(true);
    try {
      show(await deliveryApi.saveScheduleSettings({ ...form, closed: form.closed.map(({ from, to }) => ({ from, to })) }));
      setStatus(t("adminGameSaved"));
      refreshSchedule();
    } catch (error) {
      setStatus(errorText(error, t("adminGameSaveFailed")));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="wrap max-w-4xl py-10">
      <h1 className="section-title mb-7">{t("adminSchedule")}</h1>
      {!form && status && <p role="alert">{status}</p>}
      {form && (
        <form onSubmit={save} className="grid gap-5">
          <section className="brand-panel grid gap-6 p-5 md:p-7">
            <label className="flex cursor-pointer items-start gap-4">
              <input type="checkbox" role="switch" className="mt-1 size-6 flex-none accent-mainOrange" checked={form.enabled} onChange={({ target }) => set({ enabled: target.checked })} />
              <span><b className="font-heading text-2xl">{t("adminScheduleBook")}</b><span className="mt-1 block max-w-[72ch] text-soft">{t("adminScheduleBookHelp")}</span></span>
            </label>
            {form.enabled && (
              <>
                <div className="max-w-xs"><NumberField label={t("adminScheduleAhead")} min={1} max={60} value={form.daysAhead} onChange={(daysAhead) => set({ daysAhead })} /></div>
                <fieldset>
                  <legend className="font-semibold">{t("adminScheduleParts")}</legend>
                  <p className="mt-1 text-sm text-soft">{t("adminSchedulePartsHelp")}</p>
                  <div className="mt-3 grid gap-4 sm:grid-cols-3">
                    {form.parts.map(({ key, on, from, until }) => (
                      <div key={key} role="group" aria-label={t(`dayPart_${key}`)} className="grid content-start gap-3 rounded-[14px] border border-edge p-4">
                        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-mainOrange" checked={on} onChange={({ target }) => setPart(key, { on: target.checked })} />{t(`dayPart_${key}`)}</label>
                        {on && (
                          <div className="grid grid-cols-2 gap-3">
                            <NumberField label={t("adminScheduleFrom")} max={23} value={from} onChange={(value) => setPart(key, { from: value })} />
                            <NumberField label={t("adminScheduleUntil")} min={1} max={24} value={until} onChange={(value) => setPart(key, { until: value })} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
          </section>
          <Panel title={t("adminScheduleClosed")} help={t("adminScheduleClosedHelp")}>
            {form.closed.length === 0 && <p className="text-soft">{t("adminScheduleNoClosed")}</p>}
            {form.closed.map(({ id, from, to }) => (
              <div key={id} className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
                <DayField label={t("adminScheduleFirst")} required value={from} onChange={(value) => setClosed(id, { from: value, to: to && to >= value ? to : value })} />
                <DayField label={t("adminScheduleLast")} required min={from || undefined} value={to} onChange={(value) => setClosed(id, { to: value })} />
                <button type="button" className="min-h-12 justify-self-start font-semibold text-red-300" onClick={() => set({ closed: form.closed.filter((range) => range.id !== id) })}>{t("adminScheduleRemove")}</button>
              </div>
            ))}
            {form.closed.length < MAX_CLOSED && <button type="button" className="brand-button-outline justify-self-start" onClick={() => set({ closed: [...form.closed, { from: "", to: "", id: Math.max(-1, ...form.closed.map(({ id }) => id)) + 1 }] })}>{t("adminScheduleAdd")}</button>}
          </Panel>
          <Panel title={t("adminScheduleGhn")} help={t("adminScheduleGhnHelp")}>
            <div className="flex flex-wrap items-end gap-4">
              <DayField label={t("adminScheduleLastOrder")} value={form.lastOrderDay} onChange={(lastOrderDay) => set({ lastOrderDay })} />
              {form.lastOrderDay && <button type="button" className="min-h-12 font-semibold underline underline-offset-4" onClick={() => set({ lastOrderDay: "" })}>{t("adminScheduleClear")}</button>}
            </div>
          </Panel>
          <Panel title={t("adminScheduleNotice")} help={t("adminScheduleNoticeHelp")}>
            {["vi", "en"].map((language) => (
              <label key={language} className="grid gap-1.5 text-sm text-soft">
                {t(language === "vi" ? "adminScheduleNoticeVi" : "adminScheduleNoticeEn")}
                <input className="field w-full text-base" type="text" maxLength={200} value={form.notice[language]} onChange={({ target }) => setNotice({ [language]: target.value })} />
              </label>
            ))}
            {(form.notice.vi || form.notice.en) && <div className="max-w-xs"><DayField label={t("adminScheduleNoticeUntil")} required value={form.notice.until} onChange={(until) => setNotice({ until })} /></div>}
          </Panel>
          <div className="flex flex-wrap items-center gap-4">
            <button className="brand-button disabled:opacity-60" disabled={isSaving}>{t("save")}</button>
            <span role="status">{status}</span>
          </div>
        </form>
      )}
    </section>
  );
};

export default AdminSchedulePage;
