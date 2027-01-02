import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import RunnerGame from "../components/game/runner-game.component";
import LoadingSpinner from "../components/loading-spinner/loading-spinner.component";
import { useGameTheme } from "../hooks/useGameTheme.hook";
import { rememberForHead } from "../hooks/usePageHead.hook";
import { LION, NIGHT } from "../utils/game/choice";

const LionGame = lazy(() => import("../components/lion/lion-game.component"));
const NightGame = lazy(() => import("../components/night/night-game.component"));

const CHALLENGE = "thach"; // ?thach=<key>: a friend's climb of the lion game

// The mini game the shop has chosen, or the lion for a friend's challenge. Settings may arrive late, but nothing changes under a player's feet.
const GamePage = () => {
  const chosen = useGameTheme();
  const [params] = useSearchParams();
  const wanted = params.get(CHALLENGE) ? LION : chosen;
  const shown = useRef(wanted);
  const [isBusy, setIsBusy] = useState(false);
  if (!isBusy) shown.current = wanted;
  useEffect(() => rememberForHead({ game: chosen }), [chosen]);
  const Game = { [LION]: LionGame, [NIGHT]: NightGame }[shown.current];
  if (Game) return <Suspense fallback={<LoadingSpinner />}><Game onBusy={setIsBusy} /></Suspense>;
  return <RunnerGame theme={shown.current} onBusy={setIsBusy} />;
};

export default GamePage;
