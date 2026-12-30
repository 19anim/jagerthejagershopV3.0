import showroom from "../../assets/home/shop3d.webp";
import { useLocale } from "../../context/locale.context";
import { useEnterShop3d } from "../../hooks/useEnterShop3d.hook";

const ShowroomBanner = () => {
  const { t } = useLocale();
  const enterShop3d = useEnterShop3d();
  return (
    <section className="wrap home-section">
      <div className="showroom-banner">
        <img src={showroom} alt="" loading="lazy" />
        <div>
          <h2 className="section-title">{t("visit3D")}</h2>
          <p>{t("visit3DBody")}</p>
          <button type="button" className="brand-button" onClick={enterShop3d}>{t("enter3D")}</button>
        </div>
      </div>
    </section>
  );
};

export default ShowroomBanner;
