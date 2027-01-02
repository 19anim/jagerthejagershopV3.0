import { useEffect, useRef, useState } from "react";
import { useLocale } from "../context/locale.context";
import { errorText, gameApi } from "../services/game.api";
import { clearAfterSignIn } from "../utils/after-sign-in";
import { clearPending, readPending, savePending } from "../utils/game/session";

const TICKET_LIFE = 40 * 60 * 1000; // the server accepts a run for an hour after handing it out
const TICKET_WAIT = 6000;

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// What every mini game shares: getting a run from the server, sending it back to be scored, and
// keeping a result while the player signs in. `game` is the server's name for the rules.
// `sendAll` also sends runs that reached no reward, for the weekly board. `onBusy(true)` says that the
// player is past the menu. `localSeed()` is the course to play when the server gives none.
export const useGameRun = ({ game, config, sendAll = false, onBusy, localSeed = () => Math.floor(Math.random() * 2 ** 31) }) => {
  const { t } = useLocale();
  const [outcome, setOutcome] = useState(() => {
    const pending = readPending();
    return pending && { ...pending, status: "ready" };
  });
  const [screen, setScreen] = useState(outcome ? "result" : "menu"); // menu, play, result
  const [run, setRun] = useState(null);
  const [paused, setPaused] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  // A run the server has signed, asked for early because the server may need a while to wake up.
  const ticket = useRef(null);
  const getTicket = () => {
    if (!ticket.current || Date.now() - ticket.current.at > TICKET_LIFE) {
      ticket.current = { at: Date.now(), answer: gameApi.start(game).catch(() => null) };
    }
    return ticket.current.answer;
  };
  useEffect(() => {
    clearAfterSignIn();
    getTicket();
  }, []);

  // `course` is the seed of a friend's climb. The server signs runs for its own course only, so a run on
  // any other one is for fun and counts for nothing.
  const start = async (course) => {
    setIsStarting(true);
    const isOwn = course === undefined || course === localSeed();
    const signed = isOwn && (config.isLoading || config.rewardsEnabled || sendAll) ? await Promise.race([getTicket(), wait(TICKET_WAIT)]) : null;
    const answer = course === undefined || signed?.seed === course ? signed : null;
    ticket.current = null;
    clearPending();
    setIsStarting(false);
    setOutcome(null);
    setPaused(false);
    setRun({ seed: answer?.seed ?? course ?? localSeed(), token: answer?.run });
    setScreen("play");
  };

  const isBusy = isStarting || screen !== "menu";
  useEffect(() => {
    onBusy?.(isBusy);
  }, [isBusy, onBusy]);

  const hasReward = (score) => config.rewardsEnabled && score >= config.tiers[0].score;

  const check = async (sent) => {
    setOutcome({ ...sent, status: "checking" });
    try {
      const { score, result } = await gameApi.finish(sent.token, sent.presses);
      if (hasReward(score)) savePending({ score, result });
      setOutcome({ ...sent, score, result, status: "ready" });
    } catch (error) {
      const canRetry = !error.response || error.response.status >= 500;
      setOutcome({ ...sent, status: "failed", canRetry, message: errorText(error, t("gameServerFailed")) });
    }
  };

  // `done` is { score, presses } and whatever the result screen of the game wants to show.
  const finish = (done) => {
    const sent = { ...done, token: run.token };
    if ((sendAll || hasReward(done.score)) && run.token) check(sent);
    else setOutcome({ ...sent, status: "local" });
    if (config.rewardsEnabled || sendAll) getTicket(); // for the next game
  };

  const isPlaying = screen === "play";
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

  return {
    outcome, screen, run, paused, isStarting, isPlaying, setPaused, start, finish,
    showResult: () => setScreen("result"),
    retry: outcome?.canRetry ? () => check(outcome) : undefined,
    quit: () => {
      setRun(null);
      setScreen("menu");
    },
  };
};
