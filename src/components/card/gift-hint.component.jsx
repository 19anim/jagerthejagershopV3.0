import { Link } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { isCardSeason } from "../../utils/card/card";

// Next to a product, in the weeks around Tết: a gift can bring a card along.
const GiftHint = ({ className = "" }) => {
  const { localize, t } = useLocale();
  if (!isCardSeason()) return null;
  return (
    <p className={`flex gap-3 text-sm leading-6 text-soft ${className}`}>
      <ion-icon class="mt-0.5 flex-none text-xl" name="gift-outline" aria-hidden="true"></ion-icon>
      <span>{t("cardHintProduct")} <Link className="font-semibold text-cream underline underline-offset-4" to={localize("/thiep")}>{t("cardHintSee")}</Link></span>
    </p>
  );
};

export default GiftHint;
