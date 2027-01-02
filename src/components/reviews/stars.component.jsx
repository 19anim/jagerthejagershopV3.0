import { useLocale } from "../../context/locale.context";
import "./reviews.css";

const tag = (locale) => (locale === "vi" ? "vi-VN" : "en-US");
export const averageText = (average, locale) => average.toLocaleString(tag(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const Stars = ({ value, className = "" }) => {
  const { locale, t } = useLocale();
  return <span role="img" aria-label={t("reviewStarsOf").replace("{n}", value.toLocaleString(tag(locale)))} className={`stars ${className}`} style={{ "--fill": `${(value / 5) * 100}%` }} />;
};

// The small line on a product card. Only products with real reviews have a rating.
export const CardRating = ({ rating }) => {
  const { locale, t } = useLocale();
  if (!rating?.count) return null;
  return (
    <p className="card-rating">
      <span aria-hidden="true" className="stars stars-one" style={{ "--fill": "100%" }} />
      <b>{averageText(rating.average, locale)}</b>
      <span>({rating.count}<span className="sr-only"> {t("reviews").toLowerCase()}</span>)</span>
    </p>
  );
};

export default Stars;
