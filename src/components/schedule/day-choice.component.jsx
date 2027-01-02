import { useLocale } from "../../context/locale.context";
import { WEEK, bookedSlot, closedText, dayText, hoursText, shortDay, weekPlace, withDay } from "../../utils/schedule/days";

const NOT_CHOSEN = { day: "", part: "" };
const CHOICE = "flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] border border-edge px-4 py-2 has-[:checked]:border-mainOrange has-[:checked]:bg-white/5";

const Day = ({ day, reason, isFirst, isChosen, place, onChoose }) => {
  const { t, locale } = useLocale();
  const isOff = reason === "OFF";
  const number = Number(day.slice(8));
  const why = reason && t(isOff ? "dayOff" : "dayLate");
  return (
    <label
      style={isFirst ? { gridColumnStart: place } : undefined}
      className="relative grid min-h-12 cursor-pointer place-content-center rounded-[10px] text-center leading-tight tabular-nums hover:bg-raise has-[:checked]:bg-mainOrange has-[:checked]:font-bold has-[:checked]:text-onAccent has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-transparent has-[:disabled]:text-soft/70 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mainOrange"
    >
      <input type="radio" name="deliveryDay" className="absolute inset-0 m-0 cursor-[inherit] opacity-0" aria-label={[dayText(day, locale), why].filter(Boolean).join(", ")} disabled={Boolean(reason)} checked={isChosen} onChange={onChoose} />
      {/* The month is only said where it begins. */}
      <span aria-hidden="true" className={reason ? "line-through" : ""}>{isFirst || number === 1 ? shortDay(day, "vi") : number}</span>
      {isOff && <span aria-hidden="true" className="text-xs">{t("dayOffShort")}</span>}
    </label>
  );
};

// As soon as possible, or a day and a part of it. `chosen` is null for as soon as possible. Days the shop cannot
// deliver on cannot be chosen, and the lines below the days say why.
const DayChoice = ({ schedule, chosen, onChange }) => {
  const { t, locale } = useLocale();
  const { days, parts, closed, reopensOn } = schedule;
  const last = days.at(-1).day;
  const day = days.find((one) => one.day === chosen?.day && !one.reason);
  const reasons = [
    days[0].reason === "LATE" && t("dayLateBody"),
    ...closed.filter(({ from }) => from <= last).map((range) => closedText(range, t, locale)),
  ].filter(Boolean);
  const pickDay = (next) => {
    const keep = next.parts.includes(chosen?.part) ? chosen.part : "";
    onChange({ day: next.day, part: next.parts.length === 1 ? next.parts[0] : keep });
  };
  const isGone = Boolean(chosen?.day && chosen.part) && !bookedSlot(schedule, chosen);

  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 font-semibold">{t("dayWhen")}</legend>
      <label className={CHOICE}>
        <input type="radio" name="deliveryWhen" className="size-5 flex-none accent-mainOrange" checked={!chosen} onChange={() => onChange(null)} />
        <span><b>{t("daySoon")}</b><span className="block text-sm text-soft">{reopensOn ? withDay("dayReopens", reopensOn, t, locale) : t("daySoonBody")}</span></span>
      </label>
      <label className={CHOICE}>
        <input type="radio" name="deliveryWhen" className="size-5 flex-none accent-mainOrange" checked={Boolean(chosen)} onChange={() => onChange(NOT_CHOSEN)} />
        <span><b>{t("dayChoose")}</b><span className="block text-sm text-soft">{withDay("dayChooseBody", last, t, locale)}</span></span>
      </label>
      {chosen && (
        <div className="grid min-w-0 gap-4 pt-3">
          {isGone && <p role="alert" className="text-sm text-red-300">{t("dayGone")}</p>}
          <fieldset className="min-w-0">
            <legend className="sr-only">{t("dayPick")}</legend>
            <div aria-hidden="true" className="grid grid-cols-7 pb-1 text-center text-sm text-soft">{WEEK[locale].map((name) => <span key={name}>{name}</span>)}</div>
            <div className="grid grid-cols-7 gap-0.5">
              {days.map((one, index) => <Day key={one.day} {...one} isFirst={index === 0} place={weekPlace(one.day) + 1} isChosen={one.day === day?.day} onChoose={() => pickDay(one)} />)}
            </div>
          </fieldset>
          {reasons.length > 0 && <div className="grid gap-1 text-sm text-soft">{reasons.map((reason) => <p key={reason}>{reason}</p>)}</div>}
          {day && (
            <fieldset className="min-w-0">
              <legend className="mb-2 font-semibold">{dayText(day.day, locale)}. {t("dayPickPart")}</legend>
              <div className="grid gap-2">
                {parts.map(({ key, ...hours }) => {
                  const isOpen = day.parts.includes(key);
                  return (
                    <label key={key} className={`${CHOICE} has-[:disabled]:cursor-not-allowed has-[:disabled]:text-soft`}>
                      <input type="radio" name="deliveryPart" className="size-5 flex-none accent-mainOrange" disabled={!isOpen} checked={isOpen && chosen.part === key} onChange={() => onChange({ day: day.day, part: key })} />
                      <b className="flex-1">{t(`dayPart_${key}`)}</b>
                      <span className="text-sm tabular-nums text-soft">{isOpen ? hoursText(hours, t) : t("dayPartLate")}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
        </div>
      )}
    </fieldset>
  );
};

export default DayChoice;
