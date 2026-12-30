import { Link } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { useGameTheme } from "../../hooks/useGameTheme.hook";
import { rewardText } from "../../utils/game/rewards";
import { SKINS } from "../../utils/game/skins";
import RunnerImage from "../game/runner-image.component";

// The way into the mini game, right under the hero: the real art, already running.
const GameBand = () => {
  const { localize, t } = useLocale();
  const { enabled, rewardsEnabled, tiers } = useGameConfig();
  const theme = useGameTheme();
  if (!enabled) return null;
  const { scene, art, skies, paving } = SKINS[theme];
  const colours = { "--top": skies[0][0], "--middle": skies[0][1], "--low": skies[0][2], "--edge": paving.edge[0], "--ground": paving.stones[2] };

  return (
    <section className="game-band" style={colours} aria-labelledby="game-band-title">
      <div className="game-band-art" aria-hidden="true">
        <div className="game-band-village"><img src={scene} alt="" /><img src={scene} alt="" /></div>
        <img className="game-band-envelope" src={art.small[0]} alt="" />
        <img className="game-band-envelope" src={art.small[0]} alt="" />
        <img className="game-band-envelope" src={art.small[0]} alt="" />
        <img className="game-band-jar" src={art.low[0]} alt="" />
        <RunnerImage name="deer" running />
        <RunnerImage name="goat" running />
      </div>
      <div className="wrap game-band-copy">
        <h2 id="game-band-title" className="section-title">{t(`gameTitle_${theme}`)}</h2>
        <p>{t(rewardsEnabled ? "gameBandRewards" : `gameBandBody_${theme}`)}</p>
        {rewardsEnabled && (
          <ul>
            {tiers.map((tier) => (
              <li key={tier.score}><b>{tier.score.toLocaleString("vi-VN")}</b> {rewardText(tier, t)}</li>
            ))}
          </ul>
        )}
        <Link className="brand-button" to={localize("/game")}>{t("gamePlay")}</Link>
      </div>
    </section>
  );
};

export default GameBand;
