import { useLocale } from "../../context/locale.context";
import { STARS_FOR_GOLD } from "../../utils/game/missions";

// Today's three goals. `missions` come from missions.js; after a run the new ones are marked.
const GameMissions = ({ missions, stars, theme }) => {
  const { t } = useLocale();
  const text = ({ goal, target }) =>
    t(`mission_${goal}`)
      .replace("{n}", target.toLocaleString("vi-VN"))
      .replace("{small}", t(`gameSmall_${theme}`))
      .replace("{big}", t(`gameBig_${theme}`));

  return (
    <section className="game-missions" aria-labelledby="game-missions-title">
      <h2 id="game-missions-title">{t("gameMissions")}</h2>
      <ul>
        {missions.map((mission) => (
          <li key={mission.goal} data-done={mission.isDone} data-new={mission.isNew}>
            <ion-icon name={mission.isDone ? "star" : "star-outline"} role="img" aria-label={t(mission.isDone ? "missionDone" : "missionOpen")}></ion-icon>
            {text(mission)}
          </li>
        ))}
      </ul>
      {stars < STARS_FOR_GOLD && <p>{t("gameStarsLeft").replace("{n}", STARS_FOR_GOLD - stars)}</p>}
    </section>
  );
};

export default GameMissions;
