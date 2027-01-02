import { Suspense, lazy, useEffect, useRef, useState } from "react";
import RunnerGame from "../components/game/runner-game.component";
import LoadingSpinner from "../components/loading-spinner/loading-spinner.component";
import { useGameTheme } from "../hooks/useGameTheme.hook";
import { rememberForHead } from "../hooks/usePageHead.hook";
import { LION, NIGHT } from "../utils/game/choice";

const LionGame = lazy(() => import("../components/lion/lion-game.component"));
const NightGame = lazy(() => import("../components/night/night-game.component"));

// The mini game the shop has chosen. Settings may arrive late, but nothing changes under a player's feet.
const GamePage = () => {
  const wanted = useGameTheme();
  const shown = useRef(wanted);
  const [isBusy, setIsBusy] = useState(false);
  if (!isBusy) shown.current = wanted;
  useEffect(() => rememberForHead({ game: wanted }), [wanted]);
  const Game = { [LION]: LionGame, [NIGHT]: NightGame }[shown.current];
  if (Game) return <Suspense fallback={<LoadingSpinner />}><Game onBusy={setIsBusy} /></Suspense>;
  return <RunnerGame theme={shown.current} onBusy={setIsBusy} />;
};

export default GamePage;
