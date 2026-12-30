import { useEffect, useRef, useState } from "react";
import mai from "../../assets/season/mai.webp";
import baubleRed from "../../assets/season/bauble-red.webp";
import starRed from "../../assets/season/star-red.webp";
import pumpkin from "../../assets/season/pumpkin.webp";
import { useLocale } from "../../context/locale.context";
import { settingsApi } from "../../services/settings.api";
import { THEME_SETTINGS, themeByDate } from "../../utils/shop3d/themes";
import SeasonChoice from "../season/season-choice.component";

const ART = { tet: mai, christmas: baubleRed, midautumn: starRed, halloween: pumpkin };
const ICONS = { auto: "calendar-outline", none: "ban-outline" };

// Admin control for the seasonal decor of the whole shop, 2D and 3D. A click saves.
const Shop3dThemeSelect = () => {
  const { t } = useLocale();
  const [value, setValue] = useState("auto");
  const [status, setStatus] = useState("");
  const touched = useRef(false); // a slow initial load must not overwrite the admin's choice

  useEffect(() => {
    settingsApi
      .getShop3dTheme()
      .then((data) => !touched.current && setValue(data?.shop3dTheme || "auto"))
      .catch(() => {});
  }, []);

  const change = async (next) => {
    touched.current = true;
    const previous = value;
    setValue(next);
    setStatus("");
    try {
      await settingsApi.setShop3dTheme(next);
      setStatus(t("shop3dThemeSaved"));
    } catch (_error) {
      setValue(previous);
      setStatus(t("shop3dThemeSaveFailed"));
    }
  };

  const today = themeByDate(new Date());
  return (
    <div className="brand-panel p-5 md:p-7">
      <SeasonChoice
        name="shop-theme"
        legend={t("shop3dTheme")}
        help={t("shop3dThemeHelp").replace("{today}", t(`shop3dTheme_${today || "none"}`))}
        options={THEME_SETTINGS.map((option) => ({ value: option, label: t(`shop3dTheme_${option}`), art: ART[option], icon: ICONS[option] }))}
        value={value}
        onChange={change}
      />
      <p role="status" className="mt-3 min-h-6 text-sm text-soft">{status}</p>
    </div>
  );
};

export default Shop3dThemeSelect;
