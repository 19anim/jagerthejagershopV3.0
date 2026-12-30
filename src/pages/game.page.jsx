import { Suspense, lazy, useRef, useState } from "react";
import RunnerGame from "../components/game/runner-game.component";
import LoadingSpinner from "../components/loading-spinner/loading-spinner.component";
import { useGameTheme } from "../hooks/useGameTheme.hook";
import { NIGHT } from "../utils/game/choice";

const NightGame = lazy(() => import("../components/night/night-game.component"));

// The mini game the shop has chosen. Settings may arrive late, but nothing changes under a player's feet.
const GamePage = () => {
  const wanted = useGameTheme();
  const shown = useRef(wanted);
  const [isBusy, setIsBusy] = useState(false);
  if (!isBusy) shown.current = wanted;
  if (shown.current === NIGHT) return <Suspense fallback={<LoadingSpinner />}><NightGame onBusy={setIsBusy} /></Suspense>;
  return <RunnerGame theme={shown.current} onBusy={setIsBusy} />;
};

export default GamePage;
