import { Link } from "react-router-dom";
import lionBand from "../../assets/lion/band.webp";
import lionBandSmall from "../../assets/lion/band-small.webp";
import { useLocale } from "../../context/locale.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { useGameTheme } from "../../hooks/useGameTheme.hook";
import { LION, NIGHT } from "../../utils/game/choice";
import { SKINS } from "../../utils/game/skins";
import { RewardTickets } from "../game/reward-ticket.component";
import RunnerImage from "../game/runner-image.component";
import NightTrial from "./night-trial.component";

const bandLook = ({ skies, paving }) => ({ "--top": skies[0][0], "--middle": skies[0][1], "--low": skies[0][2], "--edge": paving.edge[0], "--ground": paving.stones[2] });

const RunnerBandArt = ({ skin: { scene, art } }) => (
  <div className="game-band-art" aria-hidden="true">
    <div className="game-band-village"><img src={scene} alt="" /><img src={scene} alt="" /></div>
    <img className="game-band-envelope" src={art.small[0]} alt="" />
    <img className="game-band-envelope" src={art.small[0]} alt="" />
    <img className="game-band-envelope" src={art.small[0]} alt="" />
    <img className="game-band-jar" src={art.low[0]} alt="" />
    <RunnerImage name="deer" running />
    <RunnerImage name="goat" running />
  </div>
);

const LionBandArt = () => (
  <picture className="game-band-lion-art">
    <source media="(max-width: 899px)" srcSet={lionBandSmall} width="800" height="800" />
    <img src={lionBand} alt="" width="2000" height="900" loading="lazy" decoding="async" />
  </picture>
);

// The words of the games that are not a run with the deer.
const WORDS = { [LION]: "lionBand", [NIGHT]: "nightBand" };

// The way into the mini game, right under the hero: what there is to win, and a taste of the game itself.
const GameBand = () => {
  const { localize, t } = useLocale();
  const { enabled, rewardsEnabled, tiers } = useGameConfig();
  const theme = useGameTheme();
  if (!enabled) return null;
  const words = WORDS[theme];
  const runner = !words && SKINS[theme];
  const body = words ? `${words}Body` : `gameBandBody_${theme}`;

  return (
    <section className={words ? `game-band game-band-${theme}` : "game-band"} style={runner ? bandLook(runner) : undefined} aria-labelledby="game-band-title">
      {runner && <RunnerBandArt skin={runner} />}
      {theme === LION && <LionBandArt />}
      <div className="wrap game-band-copy">
        <h2 id="game-band-title" className="section-title">{t(`gameTitle_${theme}`)}</h2>
        <p>{t(!rewardsEnabled ? body : words ? `${words}Rewards` : "gameBandRewards")}</p>
        {rewardsEnabled && <RewardTickets tiers={tiers} />}
        <Link className="brand-button" to={localize("/game")}>{t("gamePlay")}</Link>
      </div>
      {theme === NIGHT && <NightTrial firstTicket={rewardsEnabled ? tiers[0] : null} />}
    </section>
  );
};

export default GameBand;
