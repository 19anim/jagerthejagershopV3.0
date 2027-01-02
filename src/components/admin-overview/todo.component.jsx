import { Link } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { clock, dayMonth, fill, fullDate, money, span } from "../../utils/overview/format";
import { bookedText } from "../../utils/schedule/days";
import { statusText } from "../../utils/order.utils";

const areaText = ({ kind, name }, t) => ({ PLACE: name, TELEGRAM: t("ovFromTelegram"), UNKNOWN: t("ovUnknownArea") })[kind];

const reasonText = (reason, { since, createdAt, dueAt, status }, now, t) => {
  if (reason === "SLOW") {
    const left = new Date(dueAt) - now;
    return fill(t(left > 0 ? "ovSlowLeft" : "ovSlowLate"), { time: span(Math.abs(left), t), clock: clock(dueAt) });
  }
  if (reason === "CALL") return fill(t("ovCall"), { time: span(now - new Date(createdAt), t) });
  if (reason === "FEE") return t("ovFee");
  return since
    ? fill(t("ovStuck"), { status: statusText(status, t), time: span(now - new Date(since), t) })
    : fill(t("ovStuckUnknown"), { status: statusText(status, t) });
};

// The router keeps how far the page was scrolled, and what the shop needs is at the top of the next one.
const toTop = () => window.scrollTo(0, 0);

const OrderRow = ({ order, now, isOld }) => {
  const { t } = useLocale();
  const { id, code, reasons, isUrgent, area, pieces, money: total, createdAt, status } = order;
  const main = isOld ? statusText(status, t) : reasons.map((reason) => reasonText(reason, order, now, t)).join(". ");
  const facts = [`#${code}`, areaText(area, t), fill(t("ovPieces"), { n: pieces }), total !== null && money(total), fill(t("ovPlaced"), { date: isOld ? fullDate(createdAt) : `${clock(createdAt)} ${dayMonth(createdAt)}` })];
  return (
    <li>
      <Link className="ov-row" to={`/admin/orders/${id}`} onClick={toTop}>
        <span className="min-w-0">
          <b>{main}</b>
          <small>{facts.filter(Boolean).map((fact) => fact.replaceAll(" ", "\u00a0")).join(" · ")}</small>
        </span>
        {isUrgent && !isOld && <span className="ov-tag" data-level="urgent"><ion-icon name="alert-circle" aria-hidden="true"></ion-icon>{t("ovUrgent")}</span>}
        <ion-icon class="ov-go" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
      </Link>
    </li>
  );
};

// Orders for a day the buyer chose: today, tomorrow, and those whose day has passed. Only there when there are any.
export const Due = ({ due }) => {
  const { t, locale } = useLocale();
  return (
    <section aria-labelledby="ov-due" className="brand-panel min-w-0 p-5 md:p-7">
      <h2 id="ov-due" className="ov-title">{t("ovDue")}<span className="ov-count">{due.length}</span></h2>
      <ul className="ov-list">
        {due.map(({ id, code, when, deliveryDay, status, area, pieces, isUrgent }) => (
          <li key={id}>
            <Link className="ov-row" to={`/admin/orders/${id}`} onClick={toTop}>
              <span className="min-w-0">
                <b>{t(`ovDue_${when}`)}: {bookedText(deliveryDay, t, locale)}</b>
                <small>{[`#${code}`, statusText(status, t), areaText(area, t), fill(t("ovPieces"), { n: pieces })].map((fact) => fact.replaceAll(" ", "\u00a0")).join(" · ")}</small>
              </span>
              {isUrgent && <span className="ov-tag" data-level="urgent"><ion-icon name="alert-circle" aria-hidden="true"></ion-icon>{t("ovUrgent")}</span>}
              <ion-icon class="ov-go" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Nothing = ({ children }) => <p className="ov-nothing"><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon>{children}</p>;

// What the shop has to do now. Every line opens the order or the product.
const Todo = ({ todo, now }) => {
  const { t } = useLocale();
  const { orders, count, old, stock } = todo;
  return (
    <section aria-labelledby="ov-todo" className="grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
      <div className="brand-panel min-w-0 p-5 md:p-7">
        <h2 id="ov-todo" className="ov-title">{t("ovTodo")}{count > 0 && <span className="ov-count">{count}</span>}</h2>
        {orders.length === 0
          ? <Nothing>{t("ovTodoNone")}</Nothing>
          : <ul className="ov-list">{orders.map((order) => <OrderRow key={order.id} order={order} now={now} />)}</ul>}
        {count > orders.length && <Link className="ov-link" to="/admin/orders">{fill(t("ovTodoMore"), { n: count - orders.length })}</Link>}
        {old.count > 0 && (
          <details className="ov-more">
            <summary>{fill(t("ovOld"), { n: old.count })}</summary>
            <p className="text-sm text-soft">{t("ovOldBody")}</p>
            <ul className="ov-list">{old.orders.map((order) => <OrderRow key={order.id} order={order} now={now} isOld />)}</ul>
            {old.count > old.orders.length && <Link className="ov-link" to="/admin/orders">{fill(t("ovTodoMore"), { n: old.count - old.orders.length })}</Link>}
          </details>
        )}
      </div>
      <div className="brand-panel min-w-0 p-5 md:p-7">
        <h2 className="ov-title">{t("ovStock")}{stock.length > 0 && <span className="ov-count">{stock.length}</span>}</h2>
        {stock.length === 0 ? <Nothing>{t("ovStockNone")}</Nothing> : (
          <ul className="ov-list">
            {stock.map(({ id, name, stock: left }) => (
              <li key={id}>
                <Link className="ov-row" to={`/admin/products/${id}/edit`} onClick={toTop}>
                  <span className="min-w-0"><b>{name}</b></span>
                  <span className="ov-tag" data-level={left ? undefined : "urgent"}>
                    {left === 0 && <ion-icon name="alert-circle" aria-hidden="true"></ion-icon>}
                    {left ? fill(t("ovStockLeft"), { n: left }) : t("ovStockOut")}
                  </span>
                  <ion-icon class="ov-go" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default Todo;
