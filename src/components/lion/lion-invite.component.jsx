import { useLocale } from "../../context/locale.context";
import { JUMPS, stageOf } from "../../utils/lion/engine";
import { PHOTOS } from "./lion-skins.component";

// What a friend sees who has opened the link: who asks, how well they did, and one button.
// `status` is that of useChallenge: "loading", "ready" or "failed".
const LionInvite = ({ status, rival, isOld, isStarting, onStart, onReload, onLeave }) => {
  const { t } = useLocale();
  if (status !== "ready") {
    return (
      <main className="game-menu lion-invite">
        <h1 className="game-title">{t("gameTitle_lion")}</h1>
        <div className="lion-invite-end">
          <p role="status" className="game-how">{t(status === "loading" ? "lionInviteLoading" : "lionInviteFailed")}</p>
          {status === "failed" && (
            <div className="flex flex-wrap gap-3">
              <button type="button" className="brand-button" onClick={onReload}>{t("tryAgain")}</button>
              <button type="button" className="brand-button-outline" onClick={onLeave}>{t("lionPlayToday")}</button>
            </div>
          )}
        </div>
      </main>
    );
  }
  const { name, skin, score, jump, ending } = rival;
  const reached = ending === "top" ? t("lionInviteTop") : t("lionInviteAt").replace("{stage}", t(`lionStage_${stageOf(Math.min(jump, JUMPS - 1))}`)).replace("{n}", jump).replace("{all}", JUMPS);
  return (
    <main className="game-menu lion-invite">
      <h1 className="game-title">{(name ? t("lionInviteTitle") : t("lionInviteTitleNoName")).replace("{name}", name)}</h1>
      <div className="lion-invite-end">
        <div className="lion-rival">
          <img src={PHOTOS[skin]} alt="" width="192" height="192" />
          <p>
            <b>{score.toLocaleString("vi-VN")} <small>{t("gamePoints")}</small></b>
            <span>{reached}</span>
          </p>
        </div>
        <p className="game-how">{t("lionInviteHow")}</p>
        <button type="button" className="brand-button game-go" disabled={isStarting} onClick={onStart}>{t(isStarting ? "gameStarting" : "lionInviteStart")}</button>
        <p className="lion-invite-note">{t(isOld ? "lionInviteOld" : "lionInviteToday")}</p>
      </div>
    </main>
  );
};

export default LionInvite;
