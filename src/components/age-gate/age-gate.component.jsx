import { useState } from "react";
import { useLocation } from "react-router-dom";
import Logo from "../../assets/logo.png";
import { useLocale } from "../../context/locale.context";
import { isCardPage } from "../../utils/card/card";

const AgeGate = () => {
  const [isConfirmed, setIsConfirmed] = useState(
    () => localStorage.getItem("age_confirmed") === "true"
  );
  const { t } = useLocale();
  const { pathname } = useLocation();

  // A card shows a wish and no goods. The question comes as soon as its reader goes on to the shop.
  if (isConfirmed || isCardPage(pathname)) return null;

  const confirmAge = () => {
    localStorage.setItem("age_confirmed", "true");
    setIsConfirmed(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-night/95 p-5"
    >
      <div className="brand-panel w-full max-w-lg p-7 text-center md:p-10">
        <img src={Logo} alt="JagerTheJager Shop" className="mx-auto mb-5 w-44" />
        <h2 id="age-gate-title" className="font-heading text-3xl font-bold">{t("ageTitle")}</h2>
        <p className="mx-auto mt-4 max-w-sm text-soft">{t("ageBody")}</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="brand-button" onClick={confirmAge}>{t("enter")}</button>
          <a className="brand-button-outline" href="https://www.google.com">{t("leave")}</a>
        </div>
      </div>
    </div>
  );
};

export default AgeGate;
