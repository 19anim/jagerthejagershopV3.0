import { Link } from "react-router-dom";
import heroBottle from "../../assets/home/hero-bottle.webp";
import { useLocale } from "../../context/locale.context";
import { useEnterShop3d } from "../../hooks/useEnterShop3d.hook";
import { useShop3dTheme } from "../../hooks/useShop3dTheme.hook";
import { HeroDecor } from "../season/season-decor.component";

const LINES = { tet: "heroLine_tet", christmas: "heroLine_christmas", midautumn: "heroLine_midautumn", halloween: "heroLine_halloween" };

const Hero = () => {
  const { localize, t } = useLocale();
  const theme = useShop3dTheme();
  const enterShop3d = useEnterShop3d();

  return (
    <section className="hero" data-season={theme || "none"}>
      <HeroDecor theme={theme} />
      <div className="wrap hero-grid">
        <h1><small>{t("heroSay")}</small> <span>{t("heroLeft")}</span> <span>{t("heroRight")}</span></h1>
        <div className="hero-copy">
          <p>{t(LINES[theme] || "heroLine")}</p>
          <div className="flex flex-wrap gap-3">
            <Link className="brand-button" to={localize("/products/all")}>{t("viewProducts")}</Link>
            <button type="button" className="brand-button-outline" onClick={enterShop3d}>{t("enter3D")}</button>
          </div>
        </div>
        <img className="hero-bottle" src={heroBottle} width="772" height="1816" alt={t("heroBottleAlt")} />
      </div>
    </section>
  );
};

export default Hero;
