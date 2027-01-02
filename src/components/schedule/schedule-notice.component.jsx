import { useLocale } from "../../context/locale.context";
import { useSchedule } from "../../hooks/useSchedule.hook";
import { closedText, lastOrderText } from "../../utils/schedule/days";

// What a buyer should know about the coming days: the owner's own words, days off and the last order day, each only
// while it is near. Nothing when the owner has set nothing.
const ScheduleNotice = ({ className = "" }) => {
  const { t, locale } = useLocale();
  const schedule = useSchedule();
  if (!schedule) return null;
  const { notice, closed, lastOrder } = schedule;
  const lines = [
    notice?.[locale],
    ...closed.filter(({ isNear }) => isNear).map((range) => closedText(range, t, locale)),
    lastOrder?.isNear && lastOrderText("dayLastOrderNotice", lastOrder, t, locale),
  ].filter(Boolean);
  if (lines.length === 0) return null;
  return (
    <div className={`flex gap-3 text-sm leading-6 text-soft ${className}`}>
      <ion-icon class="mt-0.5 flex-none text-xl" name="calendar-outline" aria-hidden="true"></ion-icon>
      <div className="grid min-w-0 gap-1 [overflow-wrap:anywhere]">{lines.map((line) => <p key={line}>{line}</p>)}</div>
    </div>
  );
};

export default ScheduleNotice;
