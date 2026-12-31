import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "../../context/locale.context";
import { formatPrice } from "../../utils/product.utils";
import { searchWards } from "../../utils/ward.utils";

// A searchable list of the city's wards. The buyer may type the new name, an old name or the old district.
// `value` is a ward's name, or whatever was typed into the address before this list existed.
const WardPicker = ({ value = "", wards, hasFailed, retry, onPick }) => {
  const { t } = useLocale();
  const id = useId();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [typed, setTyped] = useState(null); // null: not typing, so the field shows `value`
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const isKnown = wards.some(({ name }) => name === value);
  // On opening, a picked ward shows the whole list and an old name shows its matches.
  const found = searchWards(wards, typed ?? (isKnown ? "" : value));
  const options = found.length === 0 && typed === null ? searchWards(wards, "") : found;
  const isListed = isOpen && wards.length > 0;

  useEffect(() => {
    if (isListed) listRef.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
  }, [isListed, active]);

  // Typing starts a new search instead of adding to the ward that is there.
  useEffect(() => {
    if (typed === null && document.activeElement === inputRef.current) inputRef.current.select();
  }, [typed, value, isOpen]);

  const feeText = ({ fee, by }) => {
    if (fee === null) return t("deliveryFeeLater");
    return by === "GHN" ? t("deliveryFrom").replace("{price}", formatPrice(fee)) : formatPrice(fee);
  };

  const open = () => {
    if (isOpen) return;
    setIsOpen(true);
    setActive(isKnown ? options.findIndex(({ name }) => name === value) : 0);
  };
  const close = () => {
    setIsOpen(false);
    setTyped(null);
  };
  const pick = (ward) => {
    close();
    if (ward.name !== value) onPick(ward);
  };
  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) return open();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + options.length) % (options.length || 1));
    } else if (event.key === "Enter" && isListed) {
      event.preventDefault();
      if (options[active]) pick(options[active]);
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      close();
    }
    return undefined;
  };

  return (
    <div className="relative flex w-full flex-col gap-2 text-left">
      <label htmlFor={id} className="text-sm font-medium text-soft">{t("ward")}</label>
      <div className="relative">
        <input
          ref={inputRef} id={id} type="text" name="ward" className="field w-full pr-11" autoComplete="off" placeholder={t("wardPlaceholder")}
          role="combobox" aria-autocomplete="list" aria-expanded={isListed} aria-controls={`${id}-list`} aria-describedby={`${id}-help`}
          aria-activedescendant={isListed && options[active] ? `${id}-${active}` : undefined}
          value={typed ?? value}
          onChange={(event) => { setTyped(event.target.value); setActive(0); setIsOpen(true); }}
          onFocus={(event) => event.target.select()}
          onClick={open} onBlur={close} onKeyDown={handleKeyDown}
        />
        <ion-icon class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-soft" name="chevron-down-outline" aria-hidden="true"></ion-icon>
        {isListed && (
          <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-[14px] border border-edge bg-raise shadow-2xl">
            <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={t("ward")} className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
              {options.map((ward, i) => (
                // The mouse must not take the focus, or the list would close before the click.
                <li
                  key={ward.name} id={`${id}-${i}`} role="option" aria-selected={ward.name === value}
                  className={`flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-[10px] px-3 py-2 ${i === active ? "bg-white/10" : ""}`}
                  onMouseDown={(event) => event.preventDefault()} onMouseMove={() => i !== active && setActive(i)} onClick={() => pick(ward)}
                >
                  <span className="min-w-0">
                    <b className="font-semibold">{ward.name}</b>
                    <span className="block text-sm text-soft">{t("wardOld")}: {ward.old}, {ward.district}</span>
                  </span>
                  <span className="flex-none text-sm tabular-nums text-soft">{feeText(ward)}</span>
                </li>
              ))}
            </ul>
            {options.length === 0 && <p role="status" className="px-4 py-3 text-sm text-soft">{t("wardNotFound")}</p>}
          </div>
        )}
      </div>
      <p id={`${id}-help`} className="text-sm text-soft">
        {hasFailed
          ? <>{t("wardLoadFailed")} <button type="button" className="min-h-11 px-1 font-semibold text-cream underline underline-offset-4" onClick={retry}>{t("retry")}</button></>
          : t(value && wards.length > 0 && !isKnown ? "wardRenamed" : "wardHelp")}
      </p>
    </div>
  );
};

export default WardPicker;
