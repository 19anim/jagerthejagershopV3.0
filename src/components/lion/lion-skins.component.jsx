import gold from "../../assets/lion/lion-gold.webp";
import red from "../../assets/lion/lion-red.webp";
import teal from "../../assets/lion/lion-teal.webp";
import { useLocale } from "../../context/locale.context";
import { TEAL_ENVELOPES, isOpen } from "../../utils/lion/album";

export const PHOTOS = { red, gold, teal };

// The three lions. Two of them have to be earned, and say how.
const LionSkins = ({ album, onChoose }) => {
  const { t } = useLocale();
  return (
    <fieldset className="lion-skins">
      <legend className="sr-only">{t("lionSkins")}</legend>
      {Object.entries(PHOTOS).map(([skin, photo]) => {
        const open = isOpen(skin, album);
        return (
          <label key={skin} data-locked={!open}>
            <input type="radio" name="lion-skin" className="sr-only" checked={album.skin === skin} disabled={!open} onChange={() => onChoose(skin)} />
            <img src={photo} alt="" width="160" height="160" />
            <span>
              {t(`lionSkin_${skin}`)}
              {!open && <small>{t(`lionLock_${skin}`).replace("{n}", album.envelopes).replace("{all}", TEAL_ENVELOPES)}</small>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
};

export default LionSkins;
