import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLocale } from "../context/locale.context";
import { cardApi } from "../services/card.api";
import { errorText } from "../services/game.api";

const TABS = ["REPORTED", "HIDDEN", "KEPT"];
const PILL = "min-h-11 rounded-full border border-edge px-4 font-semibold hover:border-mainOrange";
const KEY = /(?:^|\/thiep\/)([\w-]{16})(?:[/?#]|$)/;

const CardRow = ({ card, onDone }) => {
  const { t } = useLocale();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { key, to, from, wish, status, reports, createdAt } = card;
  const move = async (next) => {
    setIsBusy(true);
    setProblem("");
    try {
      onDone(await cardApi.moderate(key, next));
    } catch (error) {
      setProblem(errorText(error, t("adminCardsFailed")));
    } finally {
      setIsBusy(false);
    }
  };
  return (
    <li className="brand-panel p-5 [overflow-wrap:anywhere] md:p-7">
      <p className="text-sm text-soft">
        {new Date(createdAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}, {t("adminCardReports").replace("{n}", reports)}
        {status !== "LIVE" && <b className="ml-3 text-cream">{t(`adminCards_${status}`)}</b>}
      </p>
      <p className="mt-3">{t("cardTo")} <b>{to}</b></p>
      <p className="mt-1 max-w-[72ch] whitespace-pre-line">{wish}</p>
      <p className="mt-1 text-soft">{from}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {status !== "HIDDEN" && <button type="button" className="brand-button" disabled={isBusy} onClick={() => move("HIDDEN")}>{t("adminCardHide")}</button>}
        {status !== "KEPT" && <button type="button" className="brand-button-outline" disabled={isBusy} onClick={() => move("KEPT")}>{t(status === "HIDDEN" ? "adminCardBack" : "adminCardKeep")}</button>}
      </div>
      {problem && <p role="alert" className="mt-4 text-sm text-[var(--warn)]">{problem}</p>}
    </li>
  );
};

// Free Tết cards that somebody reported. The shop does not read the others; it can look one up by its link.
const AdminCardsPage = () => {
  const { t } = useLocale();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : "REPORTED";
  const page = Number(params.get("page")) || 1;
  const [list, setList] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [ask, setAsk] = useState(0);
  const [link, setLink] = useState("");
  const [found, setFound] = useState(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let isCurrent = true;
    setHasFailed(false);
    cardApi.list(tab, page).then((data) => isCurrent && setList({ ...data, tab }), () => isCurrent && setHasFailed(true));
    return () => {
      isCurrent = false;
    };
  }, [tab, page, ask]);

  const find = async (event) => {
    event.preventDefault();
    setFound(null);
    setProblem("");
    const [, key] = link.trim().match(KEY) || [];
    if (!key) return setProblem(t("adminCardsLinkWrong"));
    try {
      return setFound(await cardApi.find(key));
    } catch (error) {
      return setProblem(errorText(error, t("adminCardsFailed")));
    }
  };
  const update = (changed) => {
    if (found?.key === changed.key) setFound(changed);
    setAsk(ask + 1);
  };
  const cards = list?.tab === tab ? list.cards : null;

  return (
    <section className="wrap max-w-4xl py-10">
      <h1 className="section-title">{t("adminCards")}</h1>
      <p className="mb-7 mt-4 max-w-[72ch] text-soft">{t("adminCardsBody")}{list && ` ${t("adminCardsTotal").replace("{n}", list.total)}`}</p>
      <form className="brand-panel mb-8 p-5 md:p-7" onSubmit={find}>
        <label className="grid gap-2 text-sm text-soft" htmlFor="card-find">{t("adminCardsFind")}</label>
        <div className="mt-2 flex flex-wrap gap-3">
          <input id="card-find" className="field min-w-0 flex-1 basis-64 text-base" value={link} onChange={({ target }) => setLink(target.value)} autoComplete="off" />
          <button className="brand-button-outline">{t("adminCardsFindGo")}</button>
        </div>
        {problem && <p role="alert" className="mt-4 text-sm text-[var(--warn)]">{problem}</p>}
      </form>
      {found && <ul className="mb-10"><CardRow key={found.key} card={found} onDone={update} /></ul>}
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((one) => (
          <button key={one} type="button" aria-pressed={tab === one} className={`${PILL} aria-pressed:bg-cream aria-pressed:text-night`} onClick={() => setParams({ tab: one })}>
            {t(`adminCards_${one}`)}{list && <span className="ml-2 tabular-nums">{list.counts[one]}</span>}
          </button>
        ))}
      </div>
      {hasFailed && <p role="alert">{t("adminCardsFailed")}</p>}
      {cards?.length === 0 && <p className="brand-panel p-6 text-soft">{t("adminCardsEmpty")}</p>}
      <ul className="grid gap-5">{cards?.map((card) => <CardRow key={card.key} card={card} onDone={update} />)}</ul>
      {list?.pages > 1 && (
        <div className="mt-7 flex items-center justify-between gap-3">
          <button type="button" className="brand-button-outline" disabled={page <= 1} onClick={() => setParams({ tab, page: page - 1 })}>{t("previousPage")}</button>
          <p className="text-sm text-soft">{t("page")} {page} / {list.pages}</p>
          <button type="button" className="brand-button-outline" disabled={page >= list.pages} onClick={() => setParams({ tab, page: page + 1 })}>{t("nextPage")}</button>
        </div>
      )}
    </section>
  );
};

export default AdminCardsPage;
