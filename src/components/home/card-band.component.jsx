import { Link } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { SEAL, artOf, viewOf } from "../../utils/card/art";
import { isCardSeason } from "../../utils/card/card";
import "./card-band.css";

const VIEW = viewOf("mai", true);

// The way to the free Tết cards, in the weeks around Tết.
const CardBand = () => {
  const { localize, t } = useLocale();
  if (!isCardSeason()) return null;
  return (
    <section className="card-band" aria-labelledby="card-band-title">
      <picture>
        <source media="(max-width: 767px)" srcSet={VIEW.tall} />
        <img className="card-band-view" src={VIEW.wide} alt="" loading="lazy" decoding="async" />
      </picture>
      <div className="wrap card-band-inside">
        <div>
          <h2 id="card-band-title" className="section-title">{t("cardMakeTitle")}</h2>
          <p>{t("cardBandBody")}</p>
          <Link className="brand-button" to={localize("/thiep")}>{t("cardBandGo")}</Link>
          <p className="card-band-gift"><ion-icon name="gift-outline" aria-hidden="true"></ion-icon>{t("cardBandGift")}</p>
        </div>
        <div className="card-band-fan" aria-hidden="true">
          {["song", "lan", "mai"].map((design) => (
            <span key={design} data-design={design}>
              <img src={artOf(design).envelope} alt="" width="720" height="1152" loading="lazy" />
              <img src={artOf(design).flap} alt="" width="720" height="416" loading="lazy" />
              <img src={SEAL} alt="" width="240" height="240" loading="lazy" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CardBand;
