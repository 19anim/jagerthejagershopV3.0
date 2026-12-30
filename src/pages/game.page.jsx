import { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import GameMissions from "../components/game/game-missions.component";
import GameResult from "../components/game/game-result.component";
import RunnerCanvas from "../components/game/runner-canvas.component";
import RunnerImage from "../components/game/runner-image.component";
import { CategoriesContext } from "../context/categories.context";
import { useLocale } from "../context/locale.context";
import { useGameConfig } from "../hooks/useGameConfig.hook";
import { useGameTheme } from "../hooks/useGameTheme.hook";
import { SHOP_MODE, useShopMode } from "../hooks/useShopMode.hook";
import { errorText, gameApi } from "../services/game.api";
import { clearAfterSignIn } from "../utils/after-sign-in";
import { categoryTitle } from "../utils/category.utils";
import { HEARTS, PARTY_FULL, PARTY_TICKS } from "../utils/game/engine";
import { STARS_FOR_GOLD, finishMissions, hasGold, readMissions } from "../utils/game/missions";
import { startMusic, stopMusic } from "../utils/game/music";
import { rewardTerms, rewardText } from "../utils/game/rewards";
import { RUNNERS, clearPending, readBest, readPending, readRunner, saveBest, savePending, saveRunner } from "../utils/game/session";
import { isMuted, play, setMuted } from "../utils/game/sound";
import "../components/game/game.css";

const TICKET_LIFE = 40 * 60 * 1000; // the server accepts a run for an hour after handing it out
const TICKET_WAIT = 6000;
const LAST_LOOK = 700; // the scene stays a moment after the last hit

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

const GamePage = () => {
  const { localize, t } = useLocale();
  const { mode } = useShopMode();
  const { categories } = useContext(CategoriesContext);
  const config = useGameConfig();
  const navigate = useNavigate();

  const wantedTheme = useGameTheme();
  const [outcome, setOutcome] = useState(() => {
    const pending = readPending();
    return pending && { ...pending, status: "ready" };
  });
  const [screen, setScreen] = useState(outcome ? "result" : "menu"); // menu, play, result
  const [run, setRun] = useState(null);
  const [paused, setPaused] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [runner, setRunner] = useState(readRunner);
  const [progress, setProgress] = useState(readMissions);
  const [muted, setMutedState] = useState(isMuted);
  const names = Object.fromEntries(categories.map((category) => [category._id, categoryTitle(category)]));
  const best = readBest();

  // Settings may arrive late; the scene never changes under a player's feet.
  const shownTheme = useRef(wantedTheme);
  if (screen === "menu" && !isStarting) shownTheme.current = wantedTheme;
  const theme = shownTheme.current;

  // A run the server has signed, asked for early because the server may need a while to wake up.
  const ticket = useRef(null);
  const getTicket = () => {
    if (!ticket.current || Date.now() - ticket.current.at > TICKET_LIFE) {
      ticket.current = { at: Date.now(), answer: gameApi.start().catch(() => null) };
    }
    return ticket.current.answer;
  };
  useEffect(() => {
    clearAfterSignIn();
    getTicket();
  }, []);

  const start = async () => {
    play("milestone");
    setIsStarting(true);
    const answer = config.isLoading || config.rewardsEnabled ? await Promise.race([getTicket(), wait(TICKET_WAIT)]) : null;
    ticket.current = null;
    clearPending();
    setIsStarting(false);
    setOutcome(null);
    setPaused(false);
    setRun({ seed: answer?.seed ?? Math.floor(Math.random() * 2 ** 31), token: answer?.run });
    setScreen("play");
  };

  const check = async (sent) => {
    setOutcome({ ...sent, status: "checking" });
    try {
      const { score, result } = await gameApi.finish(sent.token, sent.presses);
      savePending({ score, result });
      setOutcome({ ...sent, score, result, status: "ready" });
    } catch (error) {
      const canRetry = !error.response || error.response.status >= 500;
      setOutcome({ ...sent, status: "failed", canRetry, message: errorText(error, t("gameServerFailed")) });
    }
  };

  const onOver = async ({ score, presses, stats }) => {
    const isBest = score > readBest();
    if (isBest) saveBest(score);
    const done = { score, presses, isBest, token: run.token };
    setProgress(finishMissions({ score, stats }));
    const hasReward = config.rewardsEnabled && score >= config.tiers[0].score;
    if (hasReward && run.token) check(done);
    else setOutcome({ ...done, status: "local" });
    if (config.rewardsEnabled) getTicket(); // for the next game
    await wait(LAST_LOOK);
    setScreen("result");
  };

  // The numbers on screen change too often for React, so they are written straight to the page.
  const scoreRef = useRef(null), heartsRef = useRef(null), partyRef = useRef(null), nextRef = useRef(null), reachedRef = useRef(0);
  const shownScore = useRef(-1);
  const onFrame = (game) => {
    if (!scoreRef.current) return;
    const partyLeft = Math.max(0, game.partyUntil - game.tick) / PARTY_TICKS;
    partyRef.current.dataset.on = partyLeft > 0;
    partyRef.current.firstChild.style.transform = `scaleX(${partyLeft || game.party / PARTY_FULL})`;
    if (shownScore.current === game.score && heartsRef.current.dataset.left === String(game.hearts)) return;
    shownScore.current = game.score;
    scoreRef.current.textContent = game.score.toLocaleString("vi-VN");
    if (heartsRef.current.dataset.left !== String(game.hearts)) {
      heartsRef.current.dataset.left = game.hearts;
      heartsRef.current.setAttribute("aria-label", t("gameHearts").replace("{n}", game.hearts));
    }
    if (!config.rewardsEnabled) return;
    const reached = config.tiers.filter((tier) => game.score >= tier.score).length;
    if (reached > reachedRef.current) play("milestone");
    reachedRef.current = reached;
    const next = config.tiers[reached];
    nextRef.current.textContent = next
      ? t("gameNext").replace("{points}", (next.score - game.score).toLocaleString("vi-VN")).replace("{reward}", rewardText(next, t))
      : t("gameAllReached");
  };

  const isPlaying = screen === "play";
  const hasMusic = isPlaying && !paused && !muted;
  useEffect(() => {
    if (hasMusic) startMusic(theme);
    return stopMusic;
  }, [hasMusic, theme]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const pause = () => setPaused(true);
    const onHidden = () => document.hidden && pause();
    const onKey = (event) => ["Escape", "KeyP"].includes(event.code) && !event.repeat && setPaused((now) => !now);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("blur", pause);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("blur", pause);
      window.removeEventListener("keydown", onKey);
    };
  }, [isPlaying]);

  const leave = () => navigate(localize(mode === SHOP_MODE.THREE_D ? "/shop3d" : "/"));
  const quit = () => {
    setRun(null);
    setScreen("menu");
  };
  const toggleSound = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };
  const choose = (name) => {
    saveRunner(name);
    setRunner(name);
  };

  return (
    <div className="game" data-theme={theme} data-screen={screen}>
      <div className="game-stage">
        <RunnerCanvas run={isPlaying || screen === "result" ? run : null} runner={runner} theme={theme} paused={paused || !isPlaying} onFrame={onFrame} onOver={onOver} />
      </div>

      <div className="game-bar">
        {isPlaying ? (
          <div className="pointer-events-none">
            <p className="game-score" aria-label={t("gameScore")} ref={scoreRef}>0</p>
            <p ref={heartsRef} className="game-hearts" role="img" data-left={HEARTS} aria-label={t("gameHearts").replace("{n}", HEARTS)}>
              {Array.from({ length: HEARTS }, (_, i) => <ion-icon key={i} name="heart" aria-hidden="true"></ion-icon>)}
            </p>
            <p ref={partyRef} className="game-party" aria-hidden="true"><i /></p>
            <p ref={nextRef} className="game-next"></p>
          </div>
        ) : (
          <button type="button" className="game-pill" onClick={leave}><ion-icon name="arrow-back-outline" aria-hidden="true"></ion-icon>{t("gameLeave")}</button>
        )}
        <div className="flex gap-2">
          <button type="button" className="game-round" aria-label={t(muted ? "gameSoundOn" : "gameSoundOff")} onClick={toggleSound}>
            <ion-icon name={muted ? "volume-mute-outline" : "volume-high-outline"}></ion-icon>
          </button>
          {isPlaying && <button type="button" className="game-round" aria-label={t("gamePause")} onClick={() => setPaused(true)}><ion-icon name="pause"></ion-icon></button>}
        </div>
      </div>

      {screen === "menu" && (
        <main className="game-menu">
          <div>
            <h1 className="game-title">{t(`gameTitle_${theme}`)}</h1>
            <p className="game-how">
              {config.enabled
                ? t("gameHow").replace("{small}", t(`gameSmall_${theme}`)).replace("{big}", t(`gameBig_${theme}`)).replace("{hang}", t(`gameHang_${theme}`))
                : t("gameClosed")}
            </p>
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
              <fieldset className="game-runners">
                <legend className="sr-only">{t("gamePickRunner")}</legend>
                {RUNNERS.map((name) => (
                  <label key={name} data-locked={name === "gold" && !hasGold()}>
                    <input type="radio" name="runner" className="sr-only" disabled={name === "gold" && !hasGold()} checked={runner === name} onChange={() => choose(name)} />
                    <RunnerImage name={name} />
                    <span>
                      {t(`runner_${name}`)}
                      {name === "gold" && !hasGold() && <small>{t("gameLocked").replace("{n}", STARS_FOR_GOLD - progress.stars)}</small>}
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                <button type="button" className="brand-button min-w-40" disabled={isStarting} onClick={start}>{t(isStarting ? "gameStarting" : "gamePlay")}</button>
                {best > 0 && <p className="text-sm text-[var(--mist)]">{t("gameBest")} {best.toLocaleString("vi-VN")}</p>}
              </div>
            </div>
          )}
          {config.enabled && <GameMissions {...progress} theme={theme} />}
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
          <GameResult outcome={outcome} progress={progress} theme={theme} config={config} onReplay={start} onRetry={outcome.canRetry ? () => check(outcome) : undefined} />
        </main>
      )}
    </div>
  );
};

export default GamePage;
