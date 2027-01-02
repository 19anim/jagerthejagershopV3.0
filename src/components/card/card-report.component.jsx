import { useState } from "react";
import { useLocale } from "../../context/locale.context";
import { cardApi } from "../../services/card.api";

const QUIET = "min-h-8 px-1 underline underline-offset-4";

// Under a card that somebody made without an order: its receiver can tell the shop that something is wrong with it.
const CardReport = ({ cardKey }) => {
  const { t } = useLocale();
  const [step, setStep] = useState(""); // "", "ask", "sending", "done" or "failed"
  const send = () => {
    setStep("sending");
    cardApi.report(cardKey).then(() => setStep("done"), () => setStep("failed"));
  };
  if (step === "done") return <span role="status">{t("cardReported")}</span>;
  if (!step) return <button type="button" className={QUIET} onClick={() => setStep("ask")}>{t("cardReport")}</button>;
  return (
    <span role="group" aria-label={t("cardReport")} className="flex flex-wrap items-center justify-center gap-x-3">
      {t(step === "failed" ? "cardReportFailed" : "cardReportAsk")}
      <button type="button" className={QUIET} disabled={step === "sending"} onClick={send}>{t("cardReportSend")}</button>
      <button type="button" className={QUIET} onClick={() => setStep("")}>{t("cardReportNo")}</button>
    </span>
  );
};

export default CardReport;
