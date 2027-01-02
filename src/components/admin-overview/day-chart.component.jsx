import { useState } from "react";
import { useLocale } from "../../context/locale.context";
import { fill, money, niceTop, shortMoney } from "../../utils/overview/format";

const dayText = (day) => day.slice(5).split("-").reverse().join("/"); // "2027-01-02" -> "02/01"

// Money for each day as columns. One day can be read by pointing, touching, or with the arrow keys; the table below has all.
const DayChart = ({ days, isOpen }) => {
  const { t } = useLocale();
  const [active, setActive] = useState(null);
  const last = days.length - 1;
  const top = niceTop(Math.max(...days.map((day) => day.money)));
  const best = days.reduce((found, day, i) => (day.money > days[found].money ? i : found), 0);
  const isLong = days.length > 7;
  const every = isLong ? Math.ceil(days.length / 6) : 1;
  const shown = active === null ? null : days[Math.min(active, last)];
  const name = (day, i) => (isOpen && i === last ? t("ovTodayShort") : dayText(day));
  const middle = (i) => ((i + 0.5) / days.length) * 100;
  // The last day is always named; on a phone a name too close to it would run into it.
  const isNamed = (i) => i === last || (i % every === 0 && (!isLong || last - i >= every * 1.5));

  const point = ({ currentTarget, clientX }) => {
    const { left, width } = currentTarget.getBoundingClientRect();
    setActive(Math.min(Math.max(Math.floor(((clientX - left) / width) * days.length), 0), last));
  };
  const onKeyDown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((now) => Math.min(Math.max((now ?? last + 1) + step, 0), last));
  };

  return (
    <figure className="ov-chart">
      <figcaption className="ov-subtitle">{t("ovByDay")}</figcaption>
      <div className="ov-plot">
        <div className="ov-axis" aria-hidden="true">{[top, top / 2, 0].map((value) => <span key={value}>{shortMoney(value, t)}</span>)}</div>
        <div
          className="ov-columns" role="group" tabIndex={0} aria-label={`${t("ovByDay")}. ${t("ovByDayHelp")}`}
          onPointerMove={point} onPointerDown={point} onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)} onKeyDown={onKeyDown}
        >
          {days.map((day, i) => (
            <span key={day.day} className="ov-column" data-active={active === i || undefined}><i style={{ height: top ? `${(day.money / top) * 100}%` : 0 }} /></span>
          ))}
          {active === null && top > 0 && (
            <span className="ov-peak" aria-hidden="true" style={{ bottom: `${(days[best].money / top) * 100}%`, left: `clamp(26px, ${middle(best)}%, calc(100% - 26px))` }}>{shortMoney(days[best].money, t)}</span>
          )}
          {shown && (
            <span className="ov-tip" style={{ left: `clamp(74px, ${middle(Math.min(active, last))}%, calc(100% - 74px))` }}>
              <b>{money(shown.money)}</b>{fill(t("ovOrderCount"), { n: shown.orders })}<br />{dayText(shown.day)}
            </span>
          )}
        </div>
        <div className="ov-days" aria-hidden="true">
          {days.map((day, i) => isNamed(i) && <span key={day.day} style={{ left: `${middle(i)}%` }} data-end={i === last ? (isLong ? "always" : "phone") : undefined} data-spare={(!isLong && (last - i) % 2 === 1) || undefined}>{name(day.day, i)}</span>)}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{shown && `${dayText(shown.day)}: ${money(shown.money)}, ${fill(t("ovOrderCount"), { n: shown.orders })}`}</p>
      <details className="ov-more">
        <summary>{t("ovTable")}</summary>
        <table className="ov-table">
          <thead><tr><th scope="col">{t("ovDay")}</th><th scope="col">{t("ovOrders")}</th><th scope="col">{t("ovMoney")}</th></tr></thead>
          <tbody>{[...days].reverse().map((day) => <tr key={day.day}><th scope="row">{dayText(day.day)}</th><td>{day.orders}</td><td>{money(day.money)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
};

export default DayChart;
