import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import CardFace from "./card-face.component";
import CardScene from "./card-scene.component";
import FloattingInput from "../floatting-input/floatting-input.component";
import { useLocale } from "../../context/locale.context";
import { artOf } from "../../utils/card/art";
import { DESIGNS, LIMITS, WISHES, cardYear } from "../../utils/card/card";

// Where the card is written, next to the card as it will look. `gift` is the draft. `isFree`: without an order, so
// there is nobody to call.
const CardMaker = ({ gift, onChange, isFree = false }) => {
  const { t } = useLocale();
  const [isTrying, setIsTrying] = useState(false);
  const change = (fields) => onChange({ ...gift, ...fields });
  // What is not written yet shows an example, so the card never looks empty.
  const card = { to: gift.to.trim() || t("cardToExample"), from: gift.from.trim() || t("cardFromExample"), wish: gift.wish.trim() || t("cardWish_1"), design: gift.design, year: cardYear() };

  useEffect(() => {
    if (!isTrying) return undefined;
    const close = ({ key }) => key === "Escape" && setIsTrying(false);
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [isTrying]);

  return (
    <div className={`card-maker ${isFree ? "" : "mt-6"}`}>
      <div className="grid min-w-0 content-start gap-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-soft">{t("cardDesign")}</legend>
          <div className="card-designs">
            {DESIGNS.map((design) => (
              <label key={design}>
                <input type="radio" name="card-design" className="sr-only" checked={gift.design === design} onChange={() => change({ design })} />
                <img src={artOf(design).envelope} alt="" width="720" height="1152" loading="lazy" />
                {t(`cardDesign_${design}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <FloattingInput labelName={t("cardToLabel")} inputOption={{ type: "text", name: "cardTo", autoComplete: "off", maxLength: LIMITS.to, placeholder: t("cardToExample"), value: gift.to, onChange: ({ target }) => change({ to: target.value }) }} />
          <FloattingInput labelName={t(isFree ? "cardSenderLabel" : "cardFromLabel")} inputOption={{ type: "text", name: "cardFrom", autoComplete: "off", maxLength: LIMITS.from, placeholder: t("cardFromExample"), value: gift.from, onChange: ({ target }) => change({ from: target.value }) }} />
        </div>
        <div>
          <p id="card-wishes" className="mb-2 text-sm font-medium text-soft">{t("cardWishes")}</p>
          <div className="card-wishes" role="group" aria-labelledby="card-wishes">
            {WISHES.map((i) => {
              const wish = t(`cardWish_${i}`);
              return <button key={i} type="button" aria-pressed={gift.wish === wish} onClick={() => change({ wish })}>{t(`cardWishFor_${i}`)}</button>;
            })}
          </div>
          <label htmlFor="card-wish" className="mb-2 mt-5 flex justify-between gap-3 text-sm font-medium text-soft">
            {t("cardWishLabel")}<span className="tabular-nums">{gift.wish.length}/{LIMITS.wish}</span>
          </label>
          <textarea id="card-wish" className="field block w-full !py-3" rows="4" maxLength={LIMITS.wish} value={gift.wish} placeholder={t("cardWishPlaceholder")} onChange={({ target }) => change({ wish: target.value })} />
        </div>
        {!isFree && <div>
          <FloattingInput labelName={t("cardPhoneLabel")} inputOption={{ type: "tel", name: "cardPhone", autoComplete: "tel", value: gift.phone, onChange: ({ target }) => change({ phone: target.value }) }} />
          <p className="mt-2 text-sm text-soft">{t("cardPhoneHelp")}</p>
        </div>}
      </div>
      <div className="grid content-start justify-items-center gap-4">
        <CardFace card={card} />
        <button type="button" className="brand-button-outline" onClick={() => setIsTrying(true)}>{t("cardTry")}</button>
      </div>
      {isTrying && createPortal(<div role="dialog" aria-modal="true" aria-label={t("cardTry")} className="fixed inset-0 z-[90]"><CardScene card={card} onClose={() => setIsTrying(false)} /></div>, document.body)}
    </div>
  );
};

export default CardMaker;
