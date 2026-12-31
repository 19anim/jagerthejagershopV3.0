import { useContext, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import RewardTicket from "./reward-ticket.component";
import lionCard from "../../assets/lion/card.webp";
import doorway from "../../assets/night/band-guest.webp";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { useGameTheme } from "../../hooks/useGameTheme.hook";
import { LION, NIGHT } from "../../utils/game/choice";
import { SKINS } from "../../utils/game/skins";
import "./game-popup.css";

export const POPUP_DELAY = 4000;
const QUIET_DAYS = 7;
const PHOTOS = { [LION]: lionCard, [NIGHT]: doorway };
const PAGES = /^\/(vi|en)(\/products.*)?\/?$/; // where people look around, not where they pay or sign in

const isQuiet = (key) => Date.now() - Number(localStorage.getItem(key) || 0) < QUIET_DAYS * 86400000;

// Tells people that the game gives discount codes, once in a while and without blocking the page.
// While the shop gives no codes nobody is promised one; the owner alone reads why.
const GamePopup = () => {
  const { pathname } = useLocation();
  const { localize, t } = useLocale();
  const { isAdmin } = useContext(UserContext);
  const { enabled, theme: isKnown, rewardsEnabled, tiers } = useGameConfig();
  const theme = useGameTheme();
  const [isOpen, setIsOpen] = useState(false);

  const gives = rewardsEnabled && tiers.length > 0;
  const key = gives ? "game_popup_closed" : "game_popup_off_closed";
  const isWanted = Boolean(isKnown) && enabled && (gives || isAdmin) && PAGES.test(pathname);

  useEffect(() => {
    if (!isWanted || isOpen || isQuiet(key)) return undefined;
    // Waits for the age question and the choice of shop to be answered.
    const timer = setInterval(() => {
      if (!document.querySelector('[aria-modal="true"]')) setIsOpen(true);
    }, POPUP_DELAY);
    return () => clearInterval(timer);
  }, [isWanted, isOpen, key]);

  if (!isWanted || !isOpen) return null;

  const close = () => {
    localStorage.setItem(key, Date.now());
    setIsOpen(false);
  };

  return (
    <aside className="game-popup" aria-labelledby="game-popup-title">
      <button type="button" className="game-popup-close" aria-label={t("close")} onClick={close}><ion-icon name="close-outline"></ion-icon></button>
      {gives && <img src={PHOTOS[theme] || SKINS[theme].scene} alt="" />}
      <div>
        <h2 id="game-popup-title">{t(gives ? "gamePopupTitle" : "gamePopupOffTitle")}</h2>
        {gives && <RewardTicket reward={tiers.at(-1)} />}
        <p>{gives ? t("gamePopupFirst").replace("{points}", tiers[0].score.toLocaleString("vi-VN")) : t("gamePopupOffBody")}</p>
        <Link className="brand-button" to={gives ? localize("/game") : "/admin/game"} onClick={close}>{t(gives ? "gamePlay" : "gamePopupOffAction")}</Link>
      </div>
    </aside>
  );
};

export default GamePopup;
