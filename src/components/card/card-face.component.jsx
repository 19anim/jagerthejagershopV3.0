import { Fragment } from "react";
import { useLocale } from "../../context/locale.context";
import { INKS, artOf } from "../../utils/card/art";
import { nameSize, wishLines, wishSize, yearName } from "../../utils/card/card";
import "@fontsource/charm/latin-700.css";
import "@fontsource/charm/latin-ext-700.css";
import "@fontsource/charm/vietnamese-700.css";
import "./card.css";

const STEP = 0.14, LONGEST = 5.5; // seconds from one word to the next, and for the whole card

// The words one after the other, each in its own span, so that they can appear as they are written.
const Written = ({ text, from, step }) => text.split(" ").map((word, i) => (
  <Fragment key={i}><span className="card-word" style={{ "--wait": `${((from + i) * step).toFixed(2)}s` }}>{word}</span>{" "}</Fragment>
));

/** The written card. `children` may take the place of the wish, and `isWriting` lets the words appear one by one. */
const CardFace = ({ card, isWriting = false, children }) => {
  const { t } = useLocale();
  const { to, from, wish, design, year } = card;
  const lines = wishLines(wish), count = (text) => text.split(" ").length;
  const before = count(to) + 1, all = before + lines.reduce((sum, line) => sum + count(line), 0) + count(from);
  const step = Math.min(STEP, LONGEST / all);
  let word = before;
  return (
    <div className="card-face" data-design={design} data-writing={isWriting} style={{ color: INKS[design] }}>
      <img className="card-paper" src={artOf(design).paper} alt="" width="864" height="1440" />
      <div className="card-text">
        <p className="card-to" style={{ "--size": nameSize(to) }}><small>{t("cardTo")}</small> <Written text={to} from={1} step={step} /></p>
        {children || (
          <p className="card-wish" style={{ "--size": wishSize(card) }}>
            {lines.map((line, i) => {
              const start = word;
              word += count(line);
              return <span key={i} className="card-line"><Written text={line} from={start} step={step} /></span>;
            })}
          </p>
        )}
        <p className="card-from" style={{ "--size": nameSize(from) * 0.9 }}><Written text={from} from={all - count(from)} step={step} /></p>
        <p className="card-year">{t("cardYear").replace("{name}", yearName(year)).replace("{year}", year)}</p>
      </div>
    </div>
  );
};

export default CardFace;
