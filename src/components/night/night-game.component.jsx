import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import GameResult from "../game/game-result.component";
import SceneBoundary from "../showroom3d/scene-boundary.component";
import NightAsked from "./night-asked.component";
import NightBoard from "./night-board.component";
import NightBook from "./night-book.component";
import NightCanvas from "./night-canvas.component";
import { CategoriesContext } from "../../context/categories.context";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { useGameRun } from "../../hooks/useGameRun.hook";
import { useProducts } from "../../hooks/useProducts.hook";
import { SHOP_MODE, useShopMode } from "../../hooks/useShopMode.hook";
import { gameApi } from "../../services/game.api";
import { categoryTitle } from "../../utils/category.utils";
import { rewardTerms, rewardText } from "../../utils/game/rewards";
import { isMuted, setMuted } from "../../utils/game/sound";
import { getOptimizedImageUrl } from "../../utils/image.utils";
import { addToBook, readBook, readCalm, readNightBest, saveCalm, saveNightBest } from "../../utils/night/book";
import { STRIKES, VISITORS, canPress } from "../../utils/night/engine";
import { playNight, startRain, stopRain } from "../../utils/night/sound";
import { filterAndSortProducts, productTitle } from "../../utils/product.utils";
import { isWebGLAvailable } from "../../utils/webgl.utils";
import "../game/game.css";
import "./night.css";

const SHIFT_MINUTES = 360; // midnight to six
const LINES = 3; // different ways to ask for something
const NOTICE_TIME = 1700;

const clock = (game, tick) => {
  const { visitor, index } = game;
  const part = visitor ? Math.min(1, (tick - visitor.from) / (visitor.arrive - visitor.from)) : 0;
  const minutes = game.ending === "won" ? SHIFT_MINUTES : Math.floor(((Math.max(index - 1, 0) + part * 0.95) / VISITORS) * SHIFT_MINUTES);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

const NightGame = ({ onBusy }) => {
  const { localize, t } = useLocale();
  const { mode } = useShopMode();
  const { categories } = useContext(CategoriesContext);
  const { isLoggedIn } = useContext(UserContext);
  const { products } = useProducts();
  const config = useGameConfig();
  const navigate = useNavigate();
  const { outcome, screen, run, paused, isStarting, isPlaying, setPaused, start, finish, showResult, retry, quit } =
    useGameRun({ game: "night", config, sendAll: isLoggedIn, onBusy });

  const [hasWebGL] = useState(isWebGLAvailable);
  const [isReady, setIsReady] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  const [calm, setCalmState] = useState(readCalm);
  const [book, setBook] = useState(readBook);
  const [board, setBoard] = useState(null);
  const [notice, setNotice] = useState(null); // { text, tone, id }
  const [voucher, setVoucher] = useState(null);
  const press = useRef(() => {});
  const names = Object.fromEntries(categories.map((category) => [category._id, categoryTitle(category)]));
  const best = readNightBest();

  // People ask for what the shop can sell them today.
  const goods = useMemo(() => filterAndSortProducts(products, { inStockOnly: true }), [products]);
  const wish = (visitor) => goods.length > 0 && goods[visitor.ask % goods.length];
  const asked = useRef([]);

  useEffect(() => {
    gameApi.board().then(setBoard).catch(() => {});
  }, []);

  // A finished shift goes on the board as soon as the server has scored it.
  const result = outcome?.status === "ready" ? outcome.result : null;
  useEffect(() => {
    if (!result || !isLoggedIn) return;
    gameApi.saveScore(result).then(setBoard).catch(() => {});
  }, [result, isLoggedIn]);

  const say = (text, tone) => setNotice({ text, tone, id: Math.random() });
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), notice.tone === "hint" ? NOTICE_TIME * 2.2 : NOTICE_TIME);
    return () => clearTimeout(timer);
  }, [notice]);

  const begin = () => {
    playNight("bell");
    asked.current = [];
    setNotice(null);
    setVoucher(null);
    start();
  };

  const onEvent = ({ type, visitor, points, near }, game) => {
    if (type === "come") {
      // The first time each rule turns up it is explained.
      const sign = visitor.kind === "guest" ? (game.index === 1 && book.length === 0 ? "guest" : "") : visitor.kind === "creature" ? visitor.tell : visitor.kind;
      if (sign && (sign === "guest" || (["eyes", "minor", "pair"].includes(sign) && !book.includes(sign)))) say(t(`nightHint_${sign}`), "hint");
    } else if (type === "enter") {
      const product = wish(visitor);
      if (product && !asked.current.includes(product)) asked.current.push(product);
    } else if (type === "points") say(near ? `${t("nightNear")} +${points}` : `+${points}`, near ? "near" : "good");
    else if (type === "refused") {
      const left = STRIKES - game.strikes;
      say(left ? t("nightRefused").replace("{n}", left) : t("nightRefusedLast"), "bad");
    }
  };

  const onOver = (shift) => {
    const isBest = shift.score > readNightBest();
    if (isBest) saveNightBest(shift.score);
    const fresh = addToBook(shift.met);
    setBook(readBook());
    finish({ ...shift, isBest, fresh, asked: asked.current.slice(-3).reverse() });
    showResult();
  };

  // These change too often for React, so they are written straight to the page.
  const scoreRef = useRef(null), clockRef = useRef(null), strikesRef = useRef(null), comboRef = useRef(null), nextRef = useRef(null);
  const bubbleRef = useRef(null), doorRef = useRef(null), countRef = useRef(null), spoken = useRef(null);
  const write = (ref, text) => {
    if (ref.current && ref.current.textContent !== text) ref.current.textContent = text;
  };
  const onFrame = ({ game, tick, mouth, count }) => {
    if (!scoreRef.current) return;
    write(scoreRef, game.score.toLocaleString("vi-VN"));
    write(clockRef, clock(game, tick));
    write(comboRef, game.combo > 1 ? t("nightCombo").replace("{n}", game.combo) : "");
    write(countRef, count ? String(count) : "");
    if (config.rewardsEnabled) {
      const next = config.tiers.find((tier) => game.score < tier.score);
      write(nextRef, next ? t("gameNext").replace("{points}", (next.score - game.score).toLocaleString("vi-VN")).replace("{reward}", rewardText(next, t)) : t("gameAllReached"));
    }
    if (strikesRef.current.dataset.lost !== String(game.strikes)) {
      strikesRef.current.dataset.lost = game.strikes;
      strikesRef.current.setAttribute("aria-label", t("nightStrikes").replace("{n}", STRIKES - game.strikes));
    }
    doorRef.current.dataset.ready = canPress(game);

    const { visitor } = game;
    const bubble = bubbleRef.current;
    // Gone before they are close, so it never hides a face or what stands behind them.
    const way = visitor ? (tick - visitor.from) / (visitor.arrive - visitor.from) : 0;
    const speaks = mouth && visitor && !visitor.settledAt && way > 0.08 && way < 0.66;
    bubble.dataset.on = Boolean(speaks);
    if (!speaks) return;
    if (spoken.current !== visitor) {
      spoken.current = visitor;
      const product = wish(visitor);
      const [photo, words] = bubble.children;
      photo.hidden = !product?.image;
      if (product?.image) photo.src = getOptimizedImageUrl(product.image, "thumbnail");
      words.textContent = product
        ? t(`nightAsk_${visitor.ask % LINES}`).replace("{product}", [productTitle(product), product.vol].filter(Boolean).join(" "))
        : t("nightAskAny");
    }
    bubble.style.transform = `translate(${Math.round(mouth.x)}px, ${Math.round(Math.max(mouth.y - 22, 196))}px) translate(-50%, -100%)`;
  };

  const hasRain = (isPlaying && !paused) && !muted;
  useEffect(() => {
    if (hasRain) startRain();
    return stopRain;
  }, [hasRain]);

  const canPlay = isPlaying && !paused;
  useEffect(() => {
    if (!canPlay) return undefined;
    const onKey = (event) => {
      if (!["Space", "Enter", "ArrowDown"].includes(event.code) || event.target.closest?.("button:not(.night-door), a")) return;
      event.preventDefault();
      if (!event.repeat) press.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canPlay]);

  const leave = () => navigate(localize(mode === SHOP_MODE.THREE_D ? "/shop3d" : "/"));
  const toggleSound = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };
  const toggleCalm = (event) => {
    saveCalm(event.target.checked);
    setCalmState(event.target.checked);
  };

  const failure = (
    <div className="grid size-full place-items-center p-6 text-center">
      <div role="alert">
        <p className="mb-5">{t("nightNoWebGL")}</p>
        <button type="button" className="brand-button" onClick={leave}>{t("gameLeave")}</button>
      </div>
    </div>
  );
  if (!hasWebGL) return <div className="game night" data-theme="night">{failure}</div>;

  const { ending, missed } = outcome || {};
  const left = VISITORS - (outcome?.index ?? VISITORS) + 1;

  return (
    <div className="game night" data-theme="night" data-screen={screen}>
      <SceneBoundary fallback={failure}>
        <div className="game-stage">
          <NightCanvas run={isPlaying ? run : null} paused={paused} calm={calm} pressRef={press} onFrame={onFrame} onEvent={onEvent} onOver={onOver} onReady={() => setIsReady(true)} />
        </div>
        <div className="night-grain" aria-hidden="true" />

        <div className="game-bar">
          {isPlaying ? (
            <div className="pointer-events-none">
              <p className="game-score" aria-label={t("gameScore")} ref={scoreRef}>0</p>
              <p className="night-combo" ref={comboRef}></p>
              <p className="game-next" ref={nextRef}></p>
            </div>
          ) : (
            <button type="button" className="game-pill" onClick={leave}><ion-icon name="arrow-back-outline" aria-hidden="true"></ion-icon>{t("gameLeave")}</button>
          )}
          {isPlaying && (
            <div className="night-watch">
              <p ref={clockRef} aria-label={t("nightClock")}>00:00</p>
              <p ref={strikesRef} className="night-strikes" role="img" data-lost="0" aria-label={t("nightStrikes").replace("{n}", STRIKES)}>
                {Array.from({ length: STRIKES }, (_, i) => <ion-icon key={i} name="person" aria-hidden="true"></ion-icon>)}
              </p>
            </div>
          )}
          <div className="flex gap-2">
            <button type="button" className="game-round" aria-label={t(muted ? "gameSoundOn" : "gameSoundOff")} onClick={toggleSound}>
              <ion-icon name={muted ? "volume-mute-outline" : "volume-high-outline"}></ion-icon>
            </button>
            {isPlaying && <button type="button" className="game-round" aria-label={t("gamePause")} onClick={() => setPaused(true)}><ion-icon name="pause"></ion-icon></button>}
          </div>
        </div>

        {isPlaying && (
          <>
            <div ref={bubbleRef} className="night-bubble" data-on="false" aria-hidden="true"><img alt="" hidden onError={(event) => { event.target.hidden = true; }} /><p></p></div>
            <p ref={countRef} className="night-count" aria-hidden="true"></p>
            <p role="status" className="night-notice" data-tone={notice?.tone} key={notice?.id}>{notice?.text}</p>
            <button ref={doorRef} type="button" className="night-door" data-ready="false" onPointerDown={() => press.current()}>
              {t("nightDoor")}<kbd>Space</kbd>
            </button>
          </>
        )}

        {screen === "menu" && (
          <main className="game-menu night-menu">
            <div>
              <h1 className="game-title">{t("gameTitle_night")}</h1>
              <p className="game-how">{t(config.enabled ? "nightHow" : "gameClosed")}</p>
              {config.enabled && config.rewardsEnabled && (
                <ul className="game-tiers">
                  {config.tiers.map((tier) => (
                    <li key={tier.score}>
                      <b className="tabular-nums">{tier.score.toLocaleString("vi-VN")}</b>
                      <span>{rewardText(tier, t)}{rewardTerms(tier, t, names) && <small>{rewardTerms(tier, t, names)}</small>}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {config.enabled && (
              <div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <button type="button" className="brand-button min-w-40" disabled={isStarting || !isReady} onClick={begin}>{t(isStarting || !isReady ? "gameStarting" : "nightStart")}</button>
                  {best > 0 && <p className="text-sm text-[var(--mist)]">{t("gameBest")} {best.toLocaleString("vi-VN")}</p>}
                </div>
                <label className="night-calm">
                  <input type="checkbox" role="switch" className="size-5 flex-none accent-mainOrange" checked={calm} onChange={toggleCalm} />
                  <span>{t("nightCalm")}</span>
                </label>
              </div>
            )}
            {config.enabled && (
              <div className="night-side">
                <NightBook known={book} />
                <NightBoard board={board} />
              </div>
            )}
          </main>
        )}

        {isPlaying && paused && (
          <div className="game-pause" role="dialog" aria-modal="true" aria-labelledby="game-paused">
            <h2 id="game-paused" className="section-title">{t("gamePaused")}</h2>
            <div className="flex gap-3">
              <button type="button" className="brand-button" autoFocus onClick={() => setPaused(false)}>{t("gameResume")}</button>
              <button type="button" className="brand-button-outline" onClick={quit}>{t("gameQuit")}</button>
            </div>
          </div>
        )}

        {screen === "result" && outcome && (
          <main className="game-over">
            <GameResult
              outcome={outcome}
              theme="night"
              config={config}
              onReplay={begin}
              onRetry={retry}
              onClaimed={setVoucher}
              heading={ending && (
                <header className="night-ending" data-ending={ending}>
                  <h2>{t(`nightEnd_${ending}`)}</h2>
                  <p>
                    {ending === "creature" && `${t("nightMissed")} ${t(`nightSign_${missed}`)}. `}
                    {ending === "minor" && `${t("nightEndMinorHelp")} `}
                    {ending === "won" ? t("nightWonHelp").replace("{n}", outcome.served) : t("nightLeft").replace("{n}", left)}
                  </p>
                </header>
              )}
            >
              {outcome.fresh?.length > 0 && <NightBook known={book} only={outcome.fresh} />}
              {outcome.asked?.length > 0 && <NightAsked products={outcome.asked} voucher={voucher} />}
              <NightBoard board={board} invite={!isLoggedIn} />
            </GameResult>
          </main>
        )}
      </SceneBoundary>
    </div>
  );
};

export default NightGame;
