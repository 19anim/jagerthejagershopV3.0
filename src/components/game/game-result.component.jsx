import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { errorText, gameApi } from "../../services/game.api";
import { returnAfterSignIn } from "../../utils/after-sign-in";
import { rewardTerms, rewardValue, rewardWhat } from "../../utils/game/rewards";
import { clearPending } from "../../utils/game/session";
import GameMissions from "./game-missions.component";
import RewardTicket, { useCategoryNames } from "./reward-ticket.component";
import RunnerImage from "./runner-image.component";

const formatDate = (date) => new Date(date).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

const Claimed = ({ voucher }) => {
  const { localize, t } = useLocale();
  const [isCopied, setIsCopied] = useState(false);
  const terms = rewardTerms(voucher, t, useCategoryNames());
  const copy = () => navigator.clipboard?.writeText(voucher.code).then(() => setIsCopied(true)).catch(() => {});
  return (
    <div role="status">
      <div className="ticket ticket-won" data-type={voucher.type}>
        <p className="ticket-value">{rewardValue(voucher)}</p>
        <p className="ticket-what">{rewardWhat(voucher, t)}{terms && `. ${terms}`}</p>
        <p className="ticket-code" aria-label={`${t("voucherYours")}: ${voucher.code}`}>{voucher.code}</p>
        <button type="button" onClick={copy}>{t(isCopied ? "voucherCopied" : "voucherCopy")}</button>
      </div>
      <p className="mt-4 text-sm text-soft">{t("voucherHowTo").replace("{date}", formatDate(voucher.expiresAt))}</p>
      <Link className="brand-button mt-5 w-full" to={localize("/products/all")}>{t("viewProducts")}</Link>
    </div>
  );
};

// After a run: the score, and the rewards it reached when the shop is giving any.
// `outcome.status`: "ready" has a result the server accepted, "checking" is waiting for it,
// "failed" can be sent again, "local" is a run the server does not know. `heading` and `children` are
// for what one game has to tell, `actions` for buttons before the one to play again, which is then called
// `again`; `progress` is only there in the running game.
const GameResult = ({ outcome, progress, theme, config, heading, actions, again = "gameReplay", children, onReplay, onRetry, onClaimed }) => {
  const { localize, t } = useLocale();
  const { isLoggedIn, isAuthLoading } = useContext(UserContext);
  const navigate = useNavigate();
  const { score, isBest, status, result } = outcome;
  const reached = config.rewardsEnabled ? config.tiers.filter((tier) => score >= tier.score) : [];
  const [chosen, setChosen] = useState(null);
  const [voucher, setVoucher] = useState(null);
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const picked = chosen ?? reached.at(-1)?.score;
  const missing = config.rewardsEnabled && config.tiers.find((tier) => score < tier.score);

  const claim = async () => {
    if (!isLoggedIn) {
      returnAfterSignIn("/game");
      return navigate(localize("/authentication/sign-in"));
    }
    setIsSending(true);
    setError("");
    try {
      const won = await gameApi.claim(result, picked);
      setVoucher(won);
      onClaimed?.(won);
      clearPending();
    } catch (failure) {
      setError(errorText(failure, t("gameServerFailed")));
    } finally {
      setIsSending(false);
    }
    return undefined;
  };

  return (
    <section className="brand-panel game-panel" aria-labelledby="game-score">
      <div>
        {heading}
        <h1 id="game-score" className="game-points tabular-nums">{score.toLocaleString("vi-VN")} <small>{t("gamePoints")}</small></h1>
        {isBest && <p className="mt-1 font-semibold text-[var(--gold)]">{t("gameNewBest")}</p>}

        <div className="mt-5">
          {voucher ? (
            <Claimed voucher={voucher} />
          ) : reached.length > 0 ? (
            <>
              {status === "local" && <p className="text-soft">{t("gamePractice")}</p>}
              {status === "failed" && (
                <p role="alert" className="text-soft">
                  {outcome.message}{" "}
                  {onRetry && <button type="button" className="font-semibold text-[var(--warn)] underline underline-offset-4" onClick={onRetry}>{t("tryAgain")}</button>}
                </p>
              )}
              {(status === "ready" || status === "checking") && (
                <>
                  <fieldset className="grid gap-2">
                    <legend className="mb-2 font-semibold">{t(reached.length > 1 ? "gamePickReward" : "gameYourReward")}</legend>
                    {reached.map((tier) => (
                      <label key={tier.score} className="ticket-pick">
                        <input type="radio" name="reward" className="sr-only" checked={picked === tier.score} onChange={() => setChosen(tier.score)} />
                        <RewardTicket reward={tier} isPicked={picked === tier.score} />
                      </label>
                    ))}
                  </fieldset>
                  <p className="mt-3 text-sm text-soft">{t("gameWeekly").replace("{days}", config.voucherDays)}{config.orderBonus && ` ${t("gameOrderBonus")}`}</p>
                  {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
                  <button type="button" className="brand-button mt-4 w-full" disabled={status === "checking" || isSending || isAuthLoading} onClick={claim}>
                    {t(status === "checking" ? "gameChecking" : isLoggedIn || isAuthLoading ? "gameClaim" : "gameSignInToClaim")}
                  </button>
                </>
              )}
            </>
          ) : (
            missing && (
              <RewardTicket reward={missing} note={t("ticketMissing").replace("{points}", (missing.score - score).toLocaleString("vi-VN"))} />
            )
          )}
        </div>

        {progress?.openedGold && (
          <p role="status" className="mt-5 flex items-center gap-3 rounded-[14px] bg-white/5 px-4 py-2 font-semibold text-[var(--gold)]">
            <RunnerImage name="gold" running className="h-14 flex-none" />
            {t("gameGoldOpened")}
          </p>
        )}
        {progress && <GameMissions {...progress} theme={theme} />}

        {actions && <div className="mt-5">{actions}</div>}
        <button type="button" className={`${reached.length > 0 || again !== "gameReplay" ? "brand-button-outline" : "brand-button"} mt-3 w-full`} onClick={onReplay}>{t(again)}</button>
      </div>
      {children && <div className="game-side">{children}</div>}
    </section>
  );
};

export default GameResult;
