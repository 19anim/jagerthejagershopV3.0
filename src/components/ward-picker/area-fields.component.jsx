import { useEffect, useId } from "react";
import FloattingInput from "../floatting-input/floatting-input.component";
import WardPicker from "./ward-picker.component";
import { useLocale } from "../../context/locale.context";
import { useDeliveryConfig } from "../../hooks/useDeliveryConfig.hook";
import { CITY, findProvince, isCity } from "../../utils/ward.utils";

// Province and ward. Inside the city the ward comes from a list, because the fee depends on it; elsewhere it
// is only a line of the address. `onChange` gets the changed fields.
const AreaFields = ({ city = "", ward = "", onChange }) => {
  const { t } = useLocale();
  const id = useId();
  const { wards, provinces, hasFailed, retry } = useDeliveryConfig();
  const isInCity = isCity(city);
  const shown = isInCity ? CITY : city;

  // Addresses from before the list say "ha noi" or a province that has since been merged.
  useEffect(() => {
    if (provinces.length === 0 || isInCity || provinces.some(({ name }) => name === city)) return;
    onChange({ city: findProvince(provinces, city)?.name || CITY });
  }, [provinces, city]);

  return (
    <>
      <div className="flex w-full flex-col gap-2 text-left">
        <label htmlFor={id} className="text-sm font-medium text-soft">{t("province")}</label>
        <div className="relative">
          <select id={id} name="city" className="field w-full appearance-none text-ellipsis pr-11" value={shown} onChange={({ target }) => onChange({ city: target.value, ward: "", district: "" })}>
            {!provinces.some(({ name }) => name === shown) && <option value={shown}>{shown}</option>}
            {provinces.map(({ name, old }) => <option key={name} value={name}>{old ? `${name} (${t("provinceOld")} ${old})` : name}</option>)}
          </select>
          <ion-icon class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-soft" name="chevron-down-outline" aria-hidden="true"></ion-icon>
        </div>
      </div>
      {isInCity ? (
        <WardPicker value={ward} wards={wards} hasFailed={hasFailed} retry={retry} onPick={({ name }) => onChange({ ward: name, district: "", city: CITY })} />
      ) : (
        <FloattingInput labelName={t("ward")} inputOption={{ type: "text", name: "ward", value: ward, onChange: ({ target }) => onChange({ ward: target.value }) }} />
      )}
    </>
  );
};

export default AreaFields;
