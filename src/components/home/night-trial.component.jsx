import { useState } from "react";
import { Link } from "react-router-dom";
import guest from "../../assets/night/band-guest.webp";
import minor from "../../assets/night/band-minor.webp";
import thing from "../../assets/night/band-thing.webp";
import bite from "../../assets/night/band-bite.webp";
import shut from "../../assets/night/band-shut.webp";
import { useLocale } from "../../context/locale.context";

// Three visitors to try on the home page: one to serve, one who is too young, one that is no customer.
// All pictures show the same doorway, so the closed shutter can simply be drawn over the others from the top.
const VISITORS = [
  { photo: guest, isWelcome: true },
  { photo: minor, isWelcome: false },
  { photo: thing, isWelcome: false },
];

const NightTrial = ({ firstTicket }) => {
  const { localize, t } = useLocale();
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState(""); // "", "serve" or "shut"
  const [rights, setRights] = useState(0);
  const isDone = index === VISITORS.length;
  const visitor = VISITORS[Math.min(index, VISITORS.length - 1)];
  const isRight = answer && (answer === "serve") === visitor.isWelcome;
  const isBitten = !isDone && index === 2 && answer === "serve";

  const choose = (choice) => {
    setAnswer(choice);
    if ((choice === "serve") === visitor.isWelcome) setRights(rights + 1);
  };
  const next = () => {
    setIndex(index + 1);
    setAnswer("");
  };

  return (
    <div className="night-trial" role="group" aria-label={t("nightTryLabel")}>
      <div className="night-trial-scene" data-shut={!isDone && answer === "shut"} data-bitten={isBitten} aria-hidden="true">
        {VISITORS.map(({ photo }, i) => <img key={i} src={photo} alt="" loading="lazy" width="1500" height="1000" data-on={visitor.photo === photo} />)}
        <img className="night-trial-bite" src={bite} alt="" loading="lazy" width="1500" height="1000" />
        <img className="night-trial-shutter" src={shut} alt="" loading="lazy" width="1500" height="1000" />
        {!answer && !isDone && <p className="night-trial-bubble" key={index}>{t(`nightTryAsk_${index}`)}</p>}
      </div>

      <div className="night-trial-panel" data-tone={isDone ? "done" : answer && (isRight ? "good" : "bad")}>
        <p role="status">
          {isDone && <><b>{t("nightTryDone").replace("{n}", rights)}</b> {t(firstTicket ? "nightTryDoneRewards" : "nightTryDoneBody").replace("{points}", firstTicket?.score.toLocaleString("vi-VN"))}</>}
          {!isDone && answer && t(`nightTry${isRight ? "Good" : "Bad"}_${index}`)}
          {!isDone && !answer && t("nightTryAsk")}
        </p>
        <div>
          {isDone && <Link className="brand-button" to={localize("/game")}>{t("gamePlay")}</Link>}
          {!isDone && answer && <button type="button" className="brand-button-outline" autoFocus onClick={next}>{t(index < 2 ? "nightTryNext" : "nightTryEnd")}</button>}
          {!isDone && !answer && (
            <>
              <button type="button" className="night-key night-key-serve" onClick={() => choose("serve")}>{t("nightTryServe")}</button>
              <button type="button" className="night-key night-key-shut" onClick={() => choose("shut")}>{t("nightDoor")}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default NightTrial;
