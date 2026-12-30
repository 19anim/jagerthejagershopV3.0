import { useLocale } from "../../context/locale.context";

const BUTTON = "grid size-11 place-items-center text-xl disabled:cursor-not-allowed disabled:opacity-40";

// `onStep(-1 | 1)`. With `removable`, going below one removes the item, so the minus becomes a bin.
const QuantityStepper = ({ quantity, max, onStep, removable = false }) => {
  const { t } = useLocale();
  const isLast = quantity <= 1;
  const removes = removable && isLast;

  return (
    <div className="inline-flex items-center rounded-full border border-edge bg-night">
      <button
        type="button"
        className={BUTTON}
        aria-label={removes ? t("remove") : t("decrease")}
        disabled={isLast && !removable}
        onClick={() => onStep(-1)}
      >
        <ion-icon name={removes ? "trash-outline" : "remove-outline"}></ion-icon>
      </button>
      <span className="min-w-7 text-center font-semibold tabular-nums" aria-live="polite">{quantity}</span>
      <button type="button" className={BUTTON} aria-label={t("increase")} disabled={quantity >= max} onClick={() => onStep(1)}>
        <ion-icon name="add-outline"></ion-icon>
      </button>
    </div>
  );
};

export default QuantityStepper;
