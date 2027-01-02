import { useLocale } from "../../context/locale.context";
import { comboTitle } from "../../utils/offers/offers";
import { fill, money } from "../../utils/overview/format";
import { shopText } from "../../utils/product.utils";
import DayChart from "./day-chart.component";

// The difference as a plain amount: with a handful of orders a percentage says little.
const Change = ({ now, before, show, isGoodUp = true }) => {
  const { t } = useLocale();
  const change = now - before;
  if (change === 0) return <span className="ov-change">{t("ovSame")}</span>;
  return <span className="ov-change" data-mood={change > 0 === isGoodUp ? "good" : "bad"}>{change > 0 ? "▲" : "▼"} {show(Math.abs(change))}</span>;
};

const Stat = ({ label, value, note, now, before, show = String, isGoodUp }) => {
  const { t } = useLocale();
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <b>{value}</b>
        {note && <small>{note}</small>}
        {typeof now === "number" && typeof before === "number" && (
          <small><Change now={now} before={before} show={show} isGoodUp={isGoodUp} /> {now !== before && <span className="inline-block">{fill(t("ovWas"), { value: show(before) })}</span>}</small>
        )}
      </dd>
    </div>
  );
};

// Names with a bar each, longest first. A single line needs no bar: there is nothing to compare it with.
const BarList = ({ title, unit, rows }) => {
  const most = Math.max(...rows.map(({ value }) => value));
  return (
    <div className="min-w-0">
      <h3 className="ov-subtitle">{title}{unit && <small>{unit}</small>}</h3>
      <ul className="ov-bars">
        {rows.map(({ key, name, value, text, note, isPlain }) => (
          <li key={key} data-plain={isPlain || undefined}>
            <span className="ov-bar-name">{name}</span>
            <span className="ov-bar-value"><b>{text}</b>{note && <small>{note}</small>}</span>
            {rows.length > 1 && <i style={{ width: `${(value / most) * 100}%` }} />}
          </li>
        ))}
      </ul>
    </div>
  );
};

// Orders with a combo or a quantity price. Nothing while there are none.
const Offers = ({ offers }) => {
  const { t } = useLocale();
  if (!offers?.orders) return null;
  const rows = offers.rows.map(({ kind, name, count, discount }) => ({
    key: kind + name, name: kind === "COMBO" ? comboTitle(name, t) : shopText(name), value: discount,
    text: fill(t(kind === "COMBO" ? "ovOfferCombo" : "ovOfferQuantity"), { n: count }), note: `-${money(discount)}`,
  }));
  return (
    <div className="grid gap-4">
      <p className="max-w-[72ch] text-soft">{fill(t("ovOffersSum"), { used: offers.orders, money: money(offers.money), discount: money(offers.discount) })}</p>
      <div className="max-w-2xl"><BarList title={t("ovOffers")} rows={rows} /></div>
    </div>
  );
};

const Sales = ({ sales, period }) => {
  const { t } = useLocale();
  const { orders, average, cancelled, completed, before, days, products, areas, methods, missing, shipping } = sales;
  const hasBefore = before.orders + before.cancelled.orders > 0;
  const was = (value) => (hasBefore ? value : undefined);
  const beforeText = t(period.key === "month" && period.isOpen ? "ovBefore_monthOpen" : `ovBefore_${period.key}`);
  const ordersText = (n) => fill(t("ovOrderCount"), { n });
  const split = (rows, nameOf) => rows.map((row, i) => ({ key: i, name: nameOf(row), value: row.orders, text: ordersText(row.orders), note: money(row.money), isPlain: row.kind ? row.kind !== "PLACE" : !["GRAB", "GRAB_4H", "GHN"].includes(row.method) }));
  const areaName = ({ kind, name, places }) => ({ PLACE: name, REST: fill(t("ovRestAreas"), { n: places }), TELEGRAM: t("ovFromTelegram"), UNKNOWN: t("ovUnknownArea") })[kind];
  const methodName = ({ method }) => ({ TELEGRAM: t("ovFromTelegram"), UNKNOWN: t("ovMethodUnknown") })[method] || t(`ovMethod_${method}`);
  const best = [
    ...products.top.map(({ id, name, quantity }) => ({ key: id, name: name || t("ovGoneProduct"), value: quantity, text: quantity })),
    ...(products.rest.products ? [{ key: "rest", name: fill(t("ovRestProducts"), { n: products.rest.products }), value: products.rest.quantity, text: products.rest.quantity, isPlain: true }] : []),
  ];
  const notes = [
    t("ovHowSale"),
    orders > 0 && fill(t("ovHowMoney"), { amount: money(shipping) }),
    t("ovHowDay"),
    orders > 0 && t("ovHowProducts"),
    methods.some(({ method }) => method === "TELEGRAM") && t("ovHowTelegram"),
    missing.fee > 0 && fill(t("ovMissingFee"), { n: missing.fee }),
    missing.method > 0 && fill(t("ovMissingMethod"), { n: missing.method }),
    missing.total > 0 && fill(t("ovMissingTotal"), { n: missing.total }),
  ].filter(Boolean);

  return (
    <div className="brand-panel grid gap-8 p-5 md:p-7">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[auto_1fr] lg:items-end">
        <div>
          <p className="text-soft">{t("ovMoney")}</p>
          <p className="ov-hero">{money(sales.money)}</p>
          <p className="text-sm text-soft">
            {hasBefore && <><Change now={sales.money} before={before.money} show={money} />{" "}</>}
            {beforeText}: {hasBefore ? money(before.money) : t("ovNoBefore")}
          </p>
        </div>
        <dl className="ov-stats">
          <Stat label={t("ovOrders")} value={orders} now={orders} before={was(before.orders)} />
          <Stat label={t("ovAverage")} value={average === null ? "–" : money(average)} now={average ?? undefined} before={was(before.average ?? undefined)} show={money} />
          <Stat label={t("ovCompleted")} value={completed.orders} note={completed.orders > 0 && money(completed.money)} />
          <Stat label={t("ovCancelled")} value={cancelled.orders} note={cancelled.orders > 0 && money(cancelled.money)} now={cancelled.orders} before={was(before.cancelled.orders)} isGoodUp={false} />
        </dl>
      </div>
      {orders === 0 ? <p className="ov-nothing">{t("ovNoSales")}</p> : (
        <>
          {days.length > 1 && <DayChart key={`${period.key}${period.month || ""}`} days={days} isOpen={period.isOpen} />}
          <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3 xl:gap-12">
            <BarList title={t("ovBest")} unit={t("ovBestUnit")} rows={best} />
            <BarList title={t("ovAreas")} rows={split(areas, areaName)} />
            <BarList title={t("ovMethods")} rows={split(methods, methodName)} />
          </div>
          <Offers offers={sales.offers} />
        </>
      )}
      <div className="border-t border-edge pt-5 text-sm text-soft">
        <h3 className="font-semibold text-cream">{t("ovHow")}</h3>
        <ul className="mt-2 grid list-disc gap-1 pl-5 lg:max-w-[90ch]">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
      </div>
    </div>
  );
};

export default Sales;
