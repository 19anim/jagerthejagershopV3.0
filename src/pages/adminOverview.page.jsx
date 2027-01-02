import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import GameFacts from "../components/admin-overview/game-facts.component";
import Sales from "../components/admin-overview/sales.component";
import Todo, { Due } from "../components/admin-overview/todo.component";
import "../components/admin-overview/overview.css";
import { useLocale } from "../context/locale.context";
import { overviewApi } from "../services/overview.api";
import { clock, fill, monthText, monthsBetween } from "../utils/overview/format";

const PERIODS = ["today", "7d", "30d"];
const DEFAULT_PERIOD = "7d";
const FRESH_MS = 60000;

// The first page of the admin area: what to do now, how the shop sells, and what the game codes did.
const AdminOverviewPage = () => {
  const { t } = useLocale();
  // In the address, so that coming back from an order shows the same period again.
  const [params, setParams] = useSearchParams();
  const month = params.get("month");
  const period = month ? "month" : PERIODS.find((one) => one === params.get("period")) || DEFAULT_PERIOD;
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);
  const latest = useRef(0); // only the answer to the last question counts
  const loadedAt = useRef(0);

  const load = useCallback(async () => {
    const turn = (latest.current += 1);
    setIsLoading(true);
    setHasFailed(false);
    try {
      const answer = await overviewApi.get(period === "month" ? { period, month } : { period });
      if (turn !== latest.current) return;
      setData(answer);
      loadedAt.current = Date.now();
    } catch (_error) {
      if (turn === latest.current) setHasFailed(true);
    } finally {
      if (turn === latest.current) setIsLoading(false);
    }
  }, [period, month]);

  useEffect(() => {
    load();
    return () => { latest.current += 1; };
  }, [load]);

  // The owner comes back to a page left open: old numbers would mislead.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && loadedAt.current && Date.now() - loadedAt.current > FRESH_MS) load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const choose = (change) => setParams(change, { replace: true });

  return (
    <section className="wrap py-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="section-title">{t("adminOverview")}</h1>
        {data && (
          <div className="flex items-center gap-4">
            <span role="status" className="text-sm text-soft">{fill(t(hasFailed ? "ovStale" : "ovUpdated"), { time: clock(data.now) })}</span>
            <button type="button" className="brand-button-outline min-h-11 px-5" disabled={isLoading} onClick={load}>{t("ovRefresh")}</button>
          </div>
        )}
      </div>
      {!data && !hasFailed && <p role="status" className="brand-panel p-5 text-soft md:p-7">{t("ovLoading")}</p>}
      {!data && hasFailed && (
        <div role="alert" className="brand-panel flex flex-wrap items-center gap-4 p-5 md:p-7">
          <p>{t("ovFailed")}</p>
          <button type="button" className="brand-button-outline" onClick={load}>{t("ovRetry")}</button>
        </div>
      )}
      {data && (
        <div className="grid gap-5">
          {data.todo.due?.length > 0 && <Due due={data.todo.due} />}
          <Todo todo={data.todo} now={new Date(data.now)} />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-heading text-3xl font-bold">{t("ovSales")}</h2>
            <div className="ov-periods" role="group" aria-label={t("ovPeriod")}>
              {PERIODS.map((one) => <button key={one} type="button" aria-pressed={period === one} onClick={() => choose({ period: one })}>{t(`ovPeriod_${one}`)}</button>)}
              <select aria-label={t("ovPickMonth")} data-chosen={period === "month"} value={month || ""} onChange={({ target }) => target.value && choose({ month: target.value })}>
                <option value="" disabled>{t("ovPickMonth")}</option>
                {monthsBetween(data.firstMonth, data.thisMonth).map((key) => <option key={key} value={key}>{fill(t("ovMonth"), { month: monthText(key) })}</option>)}
              </select>
            </div>
          </div>
          <div className="ov-scope grid gap-5" data-busy={isLoading} aria-busy={isLoading}>
            <Sales sales={data.sales} period={data.period} />
            <GameFacts game={data.game} />
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminOverviewPage;
