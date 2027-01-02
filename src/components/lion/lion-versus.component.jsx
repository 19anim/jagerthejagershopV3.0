import { useLocale } from "../../context/locale.context";
import { verdictOf, withName } from "../../utils/lion/challenge";
import { JUMPS, PLUCKS } from "../../utils/lion/engine";
import { PHOTOS } from "./lion-skins.component";

// The prize of the better lion.
const Blossom = () => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true">
    {[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cy="-6" r="5.2" transform={`rotate(${turn})`} />)}
    <circle r="3" className="heart" />
  </svg>
);

const number = (n) => n.toLocaleString("vi-VN");

// Who won, with both lions and their points. `mine` and `theirs` are { score, skin }.
export const LionVersus = ({ mine, theirs, name }) => {
  const { t } = useLocale();
  const verdict = verdictOf(mine, theirs);
  return (
    <header className="lion-versus" data-verdict={verdict}>
      <h2>{withName(t(`lionVersus_${verdict}`), name)}</h2>
      <p>{t(`lionVersusHelp_${verdict}`).replace("{n}", number(Math.abs(mine.score - theirs.score)))}</p>
      <ul>
        {[["me", t("nightMe"), mine], ["them", withName("{name}", name), theirs]].map(([who, label, { score, skin }]) => (
          <li key={who} data-who={who} data-best={verdict === (who === "me" ? "won" : "lost")}>
            <img src={PHOTOS[skin]} alt="" width="192" height="192" />
            {verdict === (who === "me" ? "won" : "lost") && <Blossom />}
            <span>{label}</span>
            <b>{number(score)}</b>
          </li>
        ))}
      </ul>
    </header>
  );
};

// The two climbs next to each other in a few facts. The better number of each is marked.
export const LionCompare = ({ mine, theirs, name }) => {
  const { t } = useLocale();
  const rows = [["lionPosts", "jump", JUMPS], ["lionPerfects", "perfects"], ["lionBestCombo", "bestCombo"], ["lionEnvelopes", "envelopes"], ["lionDodged", "dodged"], ["lionPlucks", "plucks", PLUCKS]];
  return (
    <table className="lion-compare">
      <thead><tr><th scope="col"><span className="sr-only">{t("lionCompare")}</span></th><th scope="col">{t("nightMe")}</th><th scope="col">{withName("{name}", name)}</th></tr></thead>
      <tbody>
        {rows.map(([label, key, all]) => (
          <tr key={key}>
            <th scope="row">{t(label)}</th>
            {[[mine, theirs], [theirs, mine]].map(([own, other], i) => <td key={i} data-best={own[key] > other[key]}>{own[key]}{all && <small>/{all}</small>}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
