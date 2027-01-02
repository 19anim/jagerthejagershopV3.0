import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import GameResult from "../game/game-result.component";
import { RewardTickets } from "../game/reward-ticket.component";
import NightBoard from "../night/night-board.component";
import SceneBoundary from "../showroom3d/scene-boundary.component";
import LionCanvas from "./lion-canvas.component";
import LionInvite from "./lion-invite.component";
import LionShare from "./lion-share.component";
import LionSkins from "./lion-skins.component";
import { LionCompare, LionVersus } from "./lion-versus.component";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { useChallenge } from "../../hooks/useChallenge.hook";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { useGameRun } from "../../hooks/useGameRun.hook";
import { SHOP_MODE, useShopMode } from "../../hooks/useShopMode.hook";
import { gameApi } from "../../services/game.api";
import { fillTickets, rewardText, rewardValue } from "../../utils/game/rewards";
import { isMuted, setMuted } from "../../utils/game/sound";
import { PARAM, withName } from "../../utils/lion/challenge";
import { addClimb, daysToTet, isCalm, keepClimb, readAlbum, readClimb, saveAlbum } from "../../utils/lion/album";
import { CLIMB_TAPS, JUMPS, LEFT, LIVES, PARTY_AT, PARTY_JUMPS, PLUCKS, RIGHT, STAGES, dayOf, seedOfDay, sinkLeft, stageOf, targetOf, wouldHit } from "../../utils/lion/engine";
import { playLion } from "../../utils/lion/sound";
import { isWebGLAvailable } from "../../utils/webgl.utils";
import earthGod from "../../assets/lion/ong-dia.webp";
import "../game/game.css";
import "../night/night.css";
import "./lion.css";

const NOTICE_TIME = 1700;
const WISHES = 8;
const LESSONS = 4; // jumps that are explained to whoever has not got this far yet
const DODGES = 3; // things to have dodged before the word about them stays away
const KEYS = { ArrowLeft: LEFT, KeyA: LEFT, ArrowRight: RIGHT, KeyD: RIGHT, Space: LEFT, Enter: LEFT, ArrowUp: LEFT, ArrowDown: LEFT };

const LionGame = ({ onBusy }) => {
  const { localize, t } = useLocale();
  const { mode } = useShopMode();
  const { isLoggedIn } = useContext(UserContext);
  const shopConfig = useGameConfig();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { status: asked, rival, reload } = useChallenge(params.get(PARAM));
  // Posts of another day are climbed for fun: nothing is promised for them.
  const isOld = Boolean(rival) && rival.seed !== seedOfDay();
  const config = isOld ? { ...shopConfig, rewardsEnabled: false } : shopConfig;
  const them = rival?.name || t("lionThem");
  const { outcome, screen, run, paused, isStarting, isPlaying, setPaused, start, finish, showResult, retry, quit } =
    useGameRun({ game: "lion", config, sendAll: isLoggedIn, onBusy, localSeed: seedOfDay });

  const [hasWebGL] = useState(isWebGLAvailable);
  const [isReady, setIsReady] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  const [album, setAlbum] = useState(readAlbum);
  const [board, setBoard] = useState(null);
  const [notice, setNotice] = useState(null); // { text, tone, id }
  const friend = useMemo(() => rival && { ...rival, name: withName("{name}", them) }, [rival, them]);
  const hand = useRef({ down: () => {}, up: () => {} });
  const calm = isCalm(album);
  const tet = daysToTet();
  const today = album.day === dayOf() ? album.today : 0;

  useEffect(() => {
    gameApi.board("lion").then(setBoard).catch(() => {});
  }, []);

  // A finished climb goes on the board as soon as the server has scored it.
  const result = outcome?.status === "ready" ? outcome.result : null;
  useEffect(() => {
    if (!result || !isLoggedIn) return;
    gameApi.saveScore(result).then(setBoard).catch(() => {});
  }, [result, isLoggedIn]);

  const say = (text, tone) => setNotice({ text, tone, id: Math.random() });
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), notice.tone === "stage" ? NOTICE_TIME * 1.8 : NOTICE_TIME);
    return () => clearTimeout(timer);
  }, [notice]);

  const begin = () => {
    playLion("stage");
    reached.current = 0;
    setNotice(null);
    start(rival?.seed);
  };
  const playToday = () => {
    navigate(localize("/game"), { replace: true });
    quit();
  };

  // These change too often for React, so they are written straight to the page.
  const scoreRef = useRef(null), comboRef = useRef(null), nextRef = useRef(null), railRef = useRef(null), reached = useRef(0);
  const wayRef = useRef(null), stageRef = useRef(null), livesRef = useRef(null), drumRef = useRef(null), coachRef = useRef(null), forkRef = useRef(null), tapsRef = useRef(null), countRef = useRef(null), popsRef = useRef(null), guardRef = useRef(null), beatsRef = useRef(null), head = useRef(null);
  const ghostRef = useRef(null), leadRef = useRef(null);
  const write = (ref, text) => {
    if (ref.current && ref.current.textContent !== text) ref.current.textContent = text;
  };
  const set = (ref, key, value) => {
    if (ref.current && ref.current.dataset[key] !== String(value)) ref.current.dataset[key] = value;
  };

  // A word that jumps out of the lion's head.
  const pop = (text, tone) => {
    if (!popsRef.current) return;
    const one = document.createElement("span");
    one.textContent = text;
    one.dataset.tone = tone;
    const { x, y } = head.current || { x: popsRef.current.clientWidth / 2, y: popsRef.current.clientHeight / 2 };
    one.style.left = `${Math.round(Math.min(Math.max(x, 90), popsRef.current.clientWidth - 90))}px`;
    one.style.top = `${Math.round(Math.max(y, 150))}px`;
    one.addEventListener("animationend", () => one.remove());
    popsRef.current.append(one);
  };

  const onEvent = ({ type, points, about, combo, isPerfect, stage, lives, isNew, isHit, isGood, beat }) => {
    if (type === "points" && about !== "top") pop(`+${points}`, about);
    else if (type === "land" && isPerfect && combo > 1) pop(t("lionCombo").replace("{n}", combo), "combo");
    else if (type === "party") say(t("lionParty"), "party");
    else if (type === "stage") say(`${t(`lionStage_${stage}`)}: ${t(`lionRule_${stage}`)}`, "stage");
    else if (type === "fall" && lives > 0) say(t("lionFell").replace("{n}", lives), "bad");
    else if (type === "hit") pop(t("lionHit"), "bad");
    else if (type === "guest" && isNew) say(t("lionGuest"), "stage");
    else if (type === "saved") say(t("lionSaved"), "stage");
    else if (type === "pass" || type === "above") say(withName(t(type === "pass" ? "lionPass" : "lionAbove"), them), "ghost");
    else if (type === "beaten") say(withName(t("lionBeaten"), them), "party");
    else if (type === "pluck") {
      beatsRef.current?.children[beat]?.setAttribute("data-hit", isGood ? "good" : isHit ? "ok" : "miss");
      if (isGood || !isHit) pop(t(isGood ? "lionOnBeat" : "lionOffBeat"), isGood ? "combo" : "bad");
    } else if (type === "bunch") say(t("lionBunch"), "party");
    else if (type === "tap") pop(t("lionTap"), "land");
  };

  // What to do now, for whoever is new to it.
  const lesson = (game) => {
    const { mode: does, jump, flight } = game;
    if (game.over) return "";
    if (does === "hang") return t("lionCoachHang");
    if (does === "pluck") return game.beat < PLUCKS - 1 ? t("lionCoachPluck") : "";
    const { hazard, stage, posts } = game.course[Math.min(jump, JUMPS - 1)];
    if (hazard && album.dodges + game.dodged < DODGES) {
      if (does === "charge") return t(wouldHit(game, game.tick) ? "lionCoachWait" : "lionCoachLetGo");
      if (does === "stand") return t(`lionCross_${stage}`);
    }
    if (posts[0].guest && !game.guard && album.guests + game.guests === 0 && (does === "stand" || does === "charge")) return t("lionCoachGuest");
    if (game.on?.sink && sinkLeft(game) < game.on.sink * 0.5 && does === "stand") return t("lionCoachSink");
    const hasBag = jump < JUMPS && targetOf(game).envelope > 0;
    if (hasBag && album.envelopes === 0 && game.envelopes === 0 && jump >= 2) {
      if (does === "charge") return t("lionCoachBag");
      if (does === "fly" && !flight.stretched) return t("lionCoachBite");
    }
    if (album.far >= LESSONS || jump >= LESSONS) return "";
    return does === "stand" ? t("lionCoachHold") : does === "charge" ? t("lionCoachLetGo") : "";
  };

  const onFrame = ({ game, ghost, head: at, count }) => {
    head.current = at;
    if (!scoreRef.current) return;
    write(scoreRef, game.score.toLocaleString("vi-VN"));
    write(comboRef, game.combo > 1 ? t("lionCombo").replace("{n}", game.combo) : "");
    write(countRef, count ? String(count) : "");
    write(coachRef, lesson(game));
    write(stageRef, t(`lionStage_${stageOf(Math.min(game.jump, JUMPS - 1))}`));
    wayRef.current.style.setProperty("--done", game.jump / JUMPS);
    if (ghost && ghostRef.current) {
      const lead = game.jump - ghost.jump, who = lead > 0 ? "me" : lead < 0 ? "them" : "even";
      ghostRef.current.style.left = `${(ghost.jump / JUMPS) * 100}%`;
      set(leadRef, "who", who);
      write(leadRef, withName(t(`lionLead_${who}`), them).replace("{n}", Math.abs(lead)));
    }
    if (livesRef.current.dataset.left !== String(game.lives)) {
      livesRef.current.dataset.left = game.lives;
      livesRef.current.setAttribute("aria-label", t("lionLives").replace("{n}", game.lives));
    }
    set(drumRef, "on", game.party > 0);
    drumRef.current.firstChild.style.transform = `scaleX(${game.party ? game.party / (PARTY_JUMPS + 1) : game.drum / PARTY_AT})`;
    const posts = game.course[game.jump]?.posts;
    set(forkRef, "hard", !game.over && game.mode === "stand" && posts?.length > 1 ? (posts[1].envelope === 2 ? "right" : "left") : "");
    set(guardRef, "on", game.guard);
    set(beatsRef, "on", game.mode === "pluck" && !game.over);
    set(tapsRef, "left", game.mode === "hang" ? CLIMB_TAPS - game.taps : 0);
    if (config.rewardsEnabled) {
      const got = fillTickets(railRef.current, config.tiers, game.score);
      if (got > reached.current) say(t("ticketGot").replace("{value}", rewardValue(config.tiers[got - 1])), "ticket");
      reached.current = got;
      const next = config.tiers[got];
      write(nextRef, next ? t("gameNext").replace("{points}", (next.score - game.score).toLocaleString("vi-VN")).replace("{reward}", rewardText(next, t)) : t("gameAllReached"));
    }
  };

  const onOver = (climb) => {
    const { album: next, isBest, opened } = addClimb({ ...climb, day: isOld ? 0 : dayOf() });
    setAlbum(next);
    if (!isOld) keepClimb({ ...climb, seed: run.seed, skin: album.skin });
    finish({ ...climb, seed: run.seed, skin: album.skin, rival, isBest, opened, wish: Math.floor(Math.random() * WISHES) });
    showResult();
  };

  const canPlay = isPlaying && !paused;
  useEffect(() => {
    if (!canPlay) return undefined;
    const isOurs = (event) => KEYS[event.code] && !event.target.closest?.("button, a, input");
    const onDown = (event) => {
      if (!isOurs(event)) return;
      event.preventDefault();
      if (!event.repeat) hand.current.down(KEYS[event.code]);
    };
    const onUp = (event) => isOurs(event) && hand.current.up();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [canPlay]);

  // The start button is gone while playing, so Space must not press whatever has the focus.
  useEffect(() => {
    if (isPlaying) document.activeElement?.blur?.();
  }, [isPlaying, paused]);

  const leave = () => navigate(localize(mode === SHOP_MODE.THREE_D ? "/shop3d" : "/"));
  const toggleSound = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  const failure = (
    <div className="grid size-full place-items-center p-6 text-center">
      <div role="alert">
        <p className="mb-5">{t("nightNoWebGL")}</p>
        <button type="button" className="brand-button" onClick={leave}>{t("gameLeave")}</button>
      </div>
    </div>
  );
  if (!hasWebGL) return <div className="game lion" data-theme="lion">{failure}</div>;

  const { ending, jump = 0, perfects, bestCombo, envelopes, dodged, plucks, opened } = outcome || {};
  const versus = outcome?.rival; // the friend this climb was against
  const best = screen === "menu" ? readClimb() : null; // to dare a friend with
  const isAsked = ["loading", "ready", "failed"].includes(asked);

  return (
    <div className="game lion" data-theme="lion" data-screen={screen}>
      <SceneBoundary fallback={failure}>
        <div className="game-stage">
          <LionCanvas run={isPlaying ? run : null} rival={friend} withRival={Boolean(params.get(PARAM))} paused={paused} muted={muted} calm={calm} skin={album.skin} flag={isOld ? 0 : today} handRef={hand} onFrame={onFrame} onEvent={onEvent} onOver={onOver} onReady={() => setIsReady(true)} />
        </div>
        <div className="lion-shade" aria-hidden="true" />

        <div className="game-bar">
          {isPlaying ? (
            <div className="pointer-events-none">
              <p className="game-score" aria-label={t("gameScore")} ref={scoreRef}>0</p>
              <p className="night-combo" ref={comboRef}></p>
              {rival && <p className="lion-goal">{withName(t("lionGoal"), them).replace("{points}", rival.score.toLocaleString("vi-VN"))}</p>}
              {config.rewardsEnabled && <p className="ticket-rail" ref={railRef} aria-hidden="true">{config.tiers.map((tier) => <i key={tier.score}>{rewardValue(tier)}</i>)}</p>}
              <p className="game-next" ref={nextRef}></p>
            </div>
          ) : (
            <button type="button" className="game-pill" onClick={leave}><ion-icon name="arrow-back-outline" aria-hidden="true"></ion-icon>{t("gameLeave")}</button>
          )}
          {isPlaying && (
            <div className="lion-status">
              <p ref={stageRef} className="lion-stage"></p>
              <p ref={wayRef} className="lion-way" aria-hidden="true"><i></i>{STAGES.slice(1).map((from) => <b key={from} style={{ left: `${(from / JUMPS) * 100}%` }}></b>)}{rival && <u ref={ghostRef}></u>}</p>
              {rival && <p ref={leadRef} className="lion-lead" data-who="even"></p>}
              <div>
                <p ref={livesRef} className="game-hearts" role="img" data-left={LIVES} aria-label={t("lionLives").replace("{n}", LIVES)}>
                  {Array.from({ length: LIVES }, (_, i) => <ion-icon key={i} name="heart" aria-hidden="true"></ion-icon>)}
                </p>
                <img ref={guardRef} className="lion-guard" data-on="false" src={earthGod} alt="" width="34" height="34" title={t("lionGuard")} />
                <p ref={drumRef} className="game-party" data-on="false" title={t("lionDrum")}><i></i></p>
              </div>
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
            <div ref={popsRef} className="lion-pops" aria-hidden="true"></div>
            <div ref={forkRef} className="lion-fork" data-hard="" aria-hidden="true">
              <p>{t("lionEasy")}</p>
              <p>{t("lionHard")}</p>
            </div>
            <p ref={tapsRef} className="lion-taps" data-left="0" aria-hidden="true">{Array.from({ length: CLIMB_TAPS }, (_, i) => <i key={i}></i>)}</p>
            <p ref={beatsRef} className="lion-beats" data-on="false" aria-hidden="true">{Array.from({ length: PLUCKS }, (_, i) => <i key={i}></i>)}</p>
            <p ref={coachRef} role="status" className="lion-coach"></p>
            <p ref={countRef} className="night-count" aria-hidden="true"></p>
            <p role="status" className="night-notice lion-notice" data-tone={notice?.tone} key={notice?.id}>{notice?.text}</p>
          </>
        )}

        {screen === "menu" && isAsked && config.enabled && (
          <LionInvite status={asked} rival={rival} isOld={isOld} isStarting={isStarting || !isReady} onStart={begin} onReload={reload} onLeave={playToday} />
        )}
        {screen === "menu" && !(isAsked && config.enabled) && (
          <main className="game-menu lion-menu">
            <div>
              <h1 className="game-title">{t("gameTitle_lion")}</h1>
              {(asked === "gone" || asked === "changed") && <p role="status" className="lion-sorry">{t(asked === "gone" ? "lionInviteGone" : "lionInviteChanged")}</p>}
              <p className="game-how">{t(config.enabled ? "lionHow" : "gameClosed")}</p>
              {config.enabled && config.rewardsEnabled && (
                <section className="game-tiers">
                  <h2>{t("gameWhy")}</h2>
                  <RewardTickets tiers={config.tiers} />
                </section>
              )}
            </div>
            {config.enabled && (
              <>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <button type="button" className="brand-button game-go" disabled={isStarting || !isReady} onClick={begin}>{t(isStarting || !isReady ? "gameStarting" : "lionStart")}</button>
                  {album.best > 0 && <p className="text-sm text-[var(--mist)]">{t("gameBest")} {album.best.toLocaleString("vi-VN")}</p>}
                </div>
                <section className="lion-menu-dare">
                  {best ? <LionShare climb={best} /> : null}
                  <p>{best ? t("lionDareToday").replace("{points}", best.score.toLocaleString("vi-VN")) : t("lionDareHow")}</p>
                </section>
                <LionSkins album={album} onChoose={(skin) => setAlbum(saveAlbum({ skin }))} />
                <label className="night-calm lion-calm">
                  <input type="checkbox" role="switch" className="size-5 flex-none accent-mainOrange" checked={calm} onChange={(event) => setAlbum(saveAlbum({ calm: event.target.checked }))} />
                  <span>{t("lionCalm")}</span>
                </label>
                <div className="lion-side">
                  <p className="lion-day">
                    {tet === null ? null : <b>{tet ? t("lionTet").replace("{n}", tet) : t("lionTetToday")}</b>}
                    <span>{t(today ? "lionToday" : "lionSame").replace("{n}", today)}</span>
                  </p>
                  <NightBoard board={board} title="lionBoard" />
                </div>
              </>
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
              theme="lion"
              config={config}
              onReplay={begin}
              onRetry={retry}
              again={versus ? "lionClimbAgain" : undefined}
              actions={outcome.presses && outcome.score > 0 && <LionShare climb={outcome} rival={versus} name={versus && (versus.name || t("lionThem"))} isMain={Boolean(versus)} />}
              heading={versus ? <LionVersus mine={outcome} theirs={versus} name={versus.name || t("lionThem")} /> : ending && (
                <header className="night-ending" data-ending={ending === "top" ? "won" : ending}>
                  <h2>{ending === "top" ? t("lionEnd_top") : `${t("lionEnd_fell")} ${t(`lionStage_${stageOf(Math.min(jump, JUMPS - 1))}`)}`}</h2>
                  <p>{ending === "top" ? t("lionTopHelp") : t("lionLeft").replace("{n}", JUMPS - jump)}</p>
                </header>
              )}
            >
              {ending && (
                <>
                  {versus && <LionCompare mine={outcome} theirs={versus} name={versus.name || t("lionThem")} />}
                  <section className="lion-wish" aria-labelledby="lion-wish">
                    <h2 id="lion-wish">{t("lionWishTitle")}</h2>
                    <p>{t(`lionWish_${outcome.wish}`)}</p>
                  </section>
                  {!versus && <dl className="lion-facts">
                    {[["lionPosts", `${jump}/${JUMPS}`], ["lionPerfects", perfects], ["lionBestCombo", bestCombo], ["lionEnvelopes", envelopes], ["lionDodged", dodged], ["lionPlucks", `${plucks}/${PLUCKS}`]].map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
                  </dl>}
                  {opened?.map((skin) => <p key={skin} role="status" className="lion-opened">{t(`lionOpened_${skin}`)}</p>)}
                </>
              )}
              <NightBoard board={board} title="lionBoard" invite={!isLoggedIn && "lionBoardInvite"} />
            </GameResult>
          </main>
        )}
      </SceneBoundary>
    </div>
  );
};

export default LionGame;
