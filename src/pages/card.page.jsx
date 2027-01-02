import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CardScene from "../components/card/card-scene.component";
import { useLocale } from "../context/locale.context";
import { orderApi } from "../services/order.api";
import { DESIGNS } from "../utils/card/card";

// The Tết card behind its private link. Whoever opens it has nothing to do with the order.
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
    orderApi
      .card(key)
      .then((data) => isCurrent && setCard({ ...data, design: DESIGNS.includes(data.design) ? data.design : DESIGNS[0] }))
      .catch((failure) => isCurrent && setError(failure.response?.status === 404 ? "cardNotFound" : "cardLoadFailed"));
    return () => {
      isCurrent = false;
    };
  }, [key, ask]);

  // Private: not for search engines.
  useEffect(() => {
    const robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" });
    document.head.append(robots);
    return () => robots.remove();
  }, []);
  useEffect(() => {
    document.title = t("cardTitle");
  }, [t]);

  if (card) return <CardScene card={card} />;
  return (
    <section className="card-wait">
      <h1 className="max-w-[20ch] font-heading text-2xl font-bold" role="status">{t(error || "cardLoading")}</h1>
      {error === "cardLoadFailed" && <button type="button" className="brand-button" onClick={() => setAsk(ask + 1)}>{t("retry")}</button>}
      {error && <Link className="brand-button-outline" to={localize()}>{t("cardShop")}</Link>}
    </section>
  );
};

export default CardPage;
