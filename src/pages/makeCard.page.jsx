import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CardMaker from "../components/card/card-maker.component";
import CardShare from "../components/card/card-share.component";
import { useLocale } from "../context/locale.context";
import { useGiftDraft } from "../hooks/useGiftDraft.hook";
import { cardApi } from "../services/card.api";
import { errorText } from "../services/game.api";
import { artOf } from "../utils/card/art";
import { DESIGNS, cardPath, cardProblem, isCardSeason, toGift } from "../utils/card/card";
import { keepCard, myCards } from "../utils/card/mine";

// A Tết card for anybody, without an order. What is written here is the same draft as at checkout, so a card can
// still go with a gift afterwards.
const MakeCardPage = () => {
  const { locale, localize, t } = useLocale();
  const navigate = useNavigate();
  const [draft, setDraft] = useGiftDraft();
  const [made, setMade] = useState(null);
  const [mine, setMine] = useState(() => myCards());
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const done = useRef(null);

  useEffect(() => {
    if (!made) return;
    window.scrollTo(0, 0);
    done.current?.focus({ preventScroll: true });
  }, [made]);

  const write = (next) => {
    setProblem("");
    setDraft(next);
  };
  const make = async () => {
    const card = toGift({ ...draft, isOn: true, phone: "" }); // the phone number is for an order
    const missing = cardProblem(card);
    if (missing) return setProblem(t(missing));
    setProblem("");
    setIsBusy(true);
    try {
      const answer = await cardApi.create(card);
      setMine(keepCard(answer));
      return setMade(answer);
    } catch (error) {
      return setProblem(errorText(error, t("cardMakeFailed")));
    } finally {
      setIsBusy(false);
    }
  };
  const another = () => {
    setDraft({ ...draft, to: "", wish: "" });
    setMade(null);
    window.scrollTo(0, 0);
  };
  // The card goes with the order: the box at checkout is ticked and filled in already.
  const addGift = () => {
    setDraft({ ...draft, isOn: true });
    navigate(localize("/products"));
  };

  if (!isCardSeason()) {
    return (
      <section className="wrap max-w-3xl py-14">
        <h1 className="section-title">{t("cardMakeTitle")}</h1>
        <p className="mb-7 mt-4 max-w-[60ch] text-soft">{t("cardMakeClosed")}</p>
        <Link className="brand-button" to={localize()}>{t("cardShop")}</Link>
      </section>
    );
  }

  return (
    <section className="wrap max-w-5xl py-10">
      {made ? (
        <div className="grid gap-5">
          <h1 ref={done} tabIndex={-1} className="section-title outline-none">{t("cardMade")}</h1>
          <CardShare gift={made} isFree />
          <div className="brand-panel flex flex-wrap items-center justify-between gap-5 p-6 md:p-8">
            <div className="max-w-[52ch]">
              <h2 className="font-heading text-2xl font-bold">{t("cardWithGift")}</h2>
              <p className="mt-1 text-soft">{t("cardWithGiftBody")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="brand-button-outline" onClick={another}>{t("cardAnother")}</button>
              <button type="button" className="brand-button-outline" onClick={addGift}>{t("cardPickGift")}</button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <h1 className="section-title">{t("cardMakeTitle")}</h1>
          <p className="mb-7 mt-4 max-w-[60ch] text-lg text-soft">{t("cardMakeBody")}</p>
          <div className="brand-panel p-5 md:p-8">
            <CardMaker gift={draft} onChange={write} isFree />
            <div className="mt-8 border-t border-edge pt-6">
              {problem && <p role="alert" className="mb-4 text-[var(--warn)]">{problem}</p>}
              <button type="button" className="brand-button w-full sm:w-auto" disabled={isBusy} onClick={make}>{t(isBusy ? "cardMaking" : "cardMake")}</button>
              <p className="mt-3 max-w-[60ch] text-sm text-soft">{t("cardMakeNote")}</p>
            </div>
          </div>
        </>
      )}
      {mine.length > 0 && (
        <div className="mt-12">
          <h2 className="font-heading text-2xl font-bold">{t("cardMine")}</h2>
          <p className="mt-1 text-sm text-soft">{t("cardMineBody")}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map(({ key, to, design }) => (
              <li key={key}>
                <a className="flex min-h-20 items-center gap-4 rounded-[14px] border border-edge p-3 hover:border-mainOrange" href={cardPath(locale, key)} target="_blank" rel="noreferrer">
                  <img className="h-16 w-auto rounded-sm" src={artOf(DESIGNS.includes(design) ? design : DESIGNS[0]).envelope} alt="" width="720" height="1152" loading="lazy" />
                  <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{t("cardTo")} {to}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default MakeCardPage;
