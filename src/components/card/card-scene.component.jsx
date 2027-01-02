import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CardFace from "./card-face.component";
import CardReport from "./card-report.component";
import { useLocale } from "../../context/locale.context";
import { SEAL, artOf, viewOf } from "../../utils/card/art";
import { isCalm, isCardSeason, isNight, nameSize } from "../../utils/card/card";
import { createSky } from "../../utils/card/sky";
import { startMusic, stopMusic } from "../../utils/card/sound";
import { isMuted, setMuted } from "../../utils/game/sound";
import { playLion } from "../../utils/lion/sound";

// The whole moment: a closed envelope in a place in the south at Tết, which opens at a touch. `onClose` is there when
// the writer tries the card, and takes the place of the lines that lead to the shop. `reportKey`: a card made without an order.
const CardScene = ({ card, onClose, reportKey }) => {
  const { t, localize } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [round, setRound] = useState(0);
  const [night, setNight] = useState(() => isNight());
  const [muted, setIsMuted] = useState(isMuted);
  const behind = useRef(null), front = useRef(null), sky = useRef(null), seal = useRef(null), paper = useRef(null), envelope = useRef(null);
  const openRef = useRef(false);
  openRef.current = isOpen;

  useEffect(() => {
    if (isCalm()) return undefined;
    sky.current = createSky(behind.current, front.current, { onBurst: () => openRef.current && playLion("firework", 0.3) });
    return () => sky.current.stop();
  }, []);
  useEffect(() => sky.current?.setNight(night), [night]);

  // No music from a page that nobody looks at.
  useEffect(() => {
    const hush = () => {
      if (document.hidden) stopMusic();
      else if (openRef.current) startMusic();
    };
    document.addEventListener("visibilitychange", hush);
    return () => {
      document.removeEventListener("visibilitychange", hush);
      stopMusic();
    };
  }, []);

  const open = () => {
    const { left, top, width, height } = seal.current.getBoundingClientRect(), box = front.current.getBoundingClientRect();
    sky.current?.scatter(left + width / 2 - box.left, top + height / 2 - box.top);
    startMusic(true);
    navigator.vibrate?.(20);
    setIsOpen(true);
  };
  useEffect(() => {
    if (isOpen) paper.current.focus({ preventScroll: true });
    else if (round) envelope.current.focus({ preventScroll: true });
  }, [isOpen, round]);
  const again = () => {
    stopMusic();
    setIsOpen(false);
    setRound(round + 1);
  };
  const toggleSound = () => {
    setMuted(!muted);
    setIsMuted(!muted);
    if (muted && isOpen) startMusic();
    else stopMusic();
  };

  const { design, to } = card, art = artOf(design), view = viewOf(design, night);
  return (
    <div className="card-scene" data-design={design} data-open={isOpen} data-report={Boolean(reportKey)}>
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={view.tall} />
        <img key={view.wide} className="card-view" src={view.wide} alt="" />
      </picture>
      <canvas ref={behind} className="card-air" aria-hidden="true" />
      <div className="card-stage">
        <div key={round} className="card-place">
          <div className="card-inside" style={{ backgroundImage: `url(${art.envelope})` }} aria-hidden="true" />
          {isOpen && (
            <article ref={paper} className="card-sheet" tabIndex={-1} aria-label={t("cardLabel")}>
              <CardFace card={card} isWriting />
            </article>
          )}
          <button ref={envelope} type="button" className="card-envelope" disabled={isOpen} aria-label={t("cardOpen").replace("{name}", to)} onClick={open}>
            <img className="card-front" src={art.envelope} alt="" width="720" height="1152" />
            <span className="card-name" style={{ "--size": nameSize(to) }}><small>{t("cardTo")}</small>{to}</span>
            <img className="card-flap" src={art.flap} alt="" width="720" height="416" />
            <img ref={seal} className="card-seal" src={SEAL} alt="" width="240" height="240" />
          </button>
        </div>
      </div>
      {!isOpen && <p className="card-hint" aria-hidden="true">{t("cardHint")}</p>}
      {isOpen && (
        <div className="card-end">
          <div>
            <button type="button" className="card-again" onClick={again}><ion-icon name="refresh-outline"></ion-icon>{t("cardAgain")}</button>
            {!onClose && isCardSeason() && <Link className="card-again" to={localize("/thiep")}>{t("cardReturn")}</Link>}
          </div>
          {!onClose && (
            <p>
              <Link to={localize()}>{t("cardShop")}</Link>
              <span>{t("responsible")}</span>
            </p>
          )}
          {reportKey && !onClose && (
            <div className="card-report"><CardReport cardKey={reportKey} /></div>
          )}
        </div>
      )}
      <canvas ref={front} className="card-air" aria-hidden="true" />
      <div className="card-tools">
        <button type="button" aria-label={t(night ? "cardDay" : "cardNight")} title={t(night ? "cardDay" : "cardNight")} onClick={() => setNight(!night)}><ion-icon name={night ? "sunny-outline" : "moon-outline"}></ion-icon></button>
        <button type="button" aria-label={t(muted ? "gameSoundOn" : "gameSoundOff")} title={t(muted ? "gameSoundOn" : "gameSoundOff")} onClick={toggleSound}><ion-icon name={muted ? "volume-mute-outline" : "volume-high-outline"}></ion-icon></button>
        {onClose && <button type="button" aria-label={t("close")} title={t("close")} onClick={onClose}><ion-icon name="close-outline"></ion-icon></button>}
      </div>
    </div>
  );
};

export default CardScene;
