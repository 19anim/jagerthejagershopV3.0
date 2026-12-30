import { Link } from "react-router-dom";
import envelope from "../../assets/game/envelope.webp";
import jar from "../../assets/game/jar.webp";
import village from "../../assets/game/village.webp";
import { useLocale } from "../../context/locale.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { rewardText } from "../../utils/game/rewards";
import RunnerImage from "../game/runner-image.component";

// The way into the mini game, right under the hero: the real art, already running.
const GameBand = () => {
  const { localize, t } = useLocale();
  const { enabled, rewardsEnabled, tiers } = useGameConfig();
  if (!enabled) return null;

  return (
    <section className="game-band" aria-labelledby="game-band-title">
      <div className="game-band-art" aria-hidden="true">
        <div className="game-band-village"><img src={village} alt="" /><img src={village} alt="" /></div>
        <img className="game-band-envelope" src={envelope} alt="" />
        <img className="game-band-envelope" src={envelope} alt="" />
        <img className="game-band-envelope" src={envelope} alt="" />
        <img className="game-band-jar" src={jar} alt="" />
        <RunnerImage name="deer" running />
        <RunnerImage name="goat" running />
      </div>
      <div className="wrap game-band-copy">
        <h2 id="game-band-title" className="section-title">{t("gameTitle")}</h2>
        <p>{t(rewardsEnabled ? "gameBandRewards" : "gameBandBody")}</p>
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
