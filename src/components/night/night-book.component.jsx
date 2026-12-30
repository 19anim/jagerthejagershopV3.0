import { useLocale } from "../../context/locale.context";
import { PAGES } from "../../utils/night/book";

const PORTRAITS = import.meta.glob("../../assets/night/sign-*.webp", { query: "?url", import: "default", eager: true });
const portrait = (page) => PORTRAITS[`../../assets/night/sign-${page}.webp`];

// The signs to look for. Those not met yet stay dark. `only` shows just the new ones after a shift.
const NightBook = ({ known, only }) => {
  const { t } = useLocale();
  return (
    <section className="night-book" aria-labelledby="night-book">
      <h2 id="night-book">{only ? t("nightBookNew") : `${t("nightBook")} ${known.length}/${PAGES.length}`}</h2>
      <ul>
        {(only || PAGES).map((page) => {
          const isKnown = known.includes(page);
          return (
            <li key={page} data-known={isKnown}>
              <img src={portrait(page)} alt="" loading="lazy" />
              <span>{isKnown ? t(`nightSign_${page}`) : t("nightUnknown")}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default NightBook;
