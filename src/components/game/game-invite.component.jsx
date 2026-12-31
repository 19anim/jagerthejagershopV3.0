import { Link } from "react-router-dom";
import RewardTicket from "./reward-ticket.component";
import { useLocale } from "../../context/locale.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { useGameTheme } from "../../hooks/useGameTheme.hook";

// Next to a price: the best discount the game gives. Nothing while the shop gives none.
const GameInvite = () => {
  const { localize, t } = useLocale();
  const { enabled, rewardsEnabled, tiers } = useGameConfig();
  const theme = useGameTheme();
  if (!enabled || !rewardsEnabled || !tiers.length) return null;
  return (
    <div className="game-invite">
      <p>{t("gameInvite").replace("{game}", t(`gameTitle_${theme}`))}</p>
      <Link to={localize("/game")}><RewardTicket reward={tiers.at(-1)} /></Link>
    </div>
  );
};

export default GameInvite;
