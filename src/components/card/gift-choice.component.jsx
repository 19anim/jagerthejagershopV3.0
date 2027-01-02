import { Suspense, lazy } from "react";
import { useLocale } from "../../context/locale.context";
import { useGiftDraft } from "../../hooks/useGiftDraft.hook";
import { isCardSeason } from "../../utils/card/card";

const CardMaker = lazy(() => import("./card-maker.component"));

// "Buy as a gift" on the checkout page. Ticked, it opens the place where the card is written.
const GiftChoice = () => {
  const { t } = useLocale();
  const [gift, setGift] = useGiftDraft();
  if (!isCardSeason()) return null;
  return (
    <div className="brand-panel p-5 md:p-8">
      <label className="flex min-h-11 cursor-pointer items-start gap-4">
        <input type="checkbox" className="mt-1 size-6 flex-none accent-mainOrange" checked={gift.isOn} onChange={({ target }) => setGift({ ...gift, isOn: target.checked })} />
        <span><b className="font-heading text-2xl">{t("cardGift")}</b><span className="mt-1 block text-soft">{t("cardGiftBody")}</span></span>
      </label>
      {gift.isOn && <Suspense fallback={<p className="mt-6 text-soft">{t("cardLoading")}</p>}><CardMaker gift={gift} onChange={setGift} /></Suspense>}
    </div>
  );
};

export default GiftChoice;
