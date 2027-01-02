import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CardScene from "../components/card/card-scene.component";
import { useLocale } from "../context/locale.context";
import { cardApi } from "../services/card.api";
import { DESIGNS } from "../utils/card/card";

// The Tết card behind its private link (kept out of search engines by page-head). Whoever opens it has nothing to do with any order.
const CardPage = () => {
  const { key } = useParams();
  const { localize, t } = useLocale();
  const [card, setCard] = useState(null);
  const [error, setError] = useState("");
  const [ask, setAsk] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setCard(null);
    setError("");
    cardApi
      .open(key)
      .then((data) => isCurrent && setCard({ ...data, design: DESIGNS.includes(data.design) ? data.design : DESIGNS[0] }))
      .catch((failure) => isCurrent && setError(failure.response?.status === 404 ? "cardNotFound" : "cardLoadFailed"));
    return () => {
      isCurrent = false;
    };
  }, [key, ask]);

  if (card) return <CardScene card={card} reportKey={card.isFree ? key : undefined} />;
  return (
    <section className="card-wait">
      <h1 className="max-w-[20ch] font-heading text-2xl font-bold" role="status">{t(error || "cardLoading")}</h1>
      {error === "cardLoadFailed" && <button type="button" className="brand-button" onClick={() => setAsk(ask + 1)}>{t("retry")}</button>}
      {error && <Link className="brand-button-outline" to={localize()}>{t("cardShop")}</Link>}
    </section>
  );
};

export default CardPage;
