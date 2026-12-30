import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CategoriesContext } from "../../context/categories.context";
import { useLocale } from "../../context/locale.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { gameApi } from "../../services/game.api";
import { categoryTitle } from "../../utils/category.utils";
import { rewardTerms, rewardText } from "../../utils/game/rewards";

const MyVouchers = () => {
  const { localize, t } = useLocale();
  const { categories } = useContext(CategoriesContext);
  const { enabled, rewardsEnabled } = useGameConfig();
  const [vouchers, setVouchers] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  const names = Object.fromEntries(categories.map((category) => [category._id, categoryTitle(category)]));

  useEffect(() => {
    gameApi.vouchers().then(setVouchers).catch(() => setHasFailed(true));
  }, []);

  const state = ({ usedAt, expiresAt }) => {
    if (usedAt) return t("voucherUsed");
    if (new Date(expiresAt) < new Date()) return t("voucherExpired");
    return t("voucherUntil").replace("{date}", new Date(expiresAt).toLocaleDateString("vi-VN"));
  };

  return (
    <>
      <h2 className="mb-5 font-heading text-3xl font-bold">{t("myVouchers")}</h2>
      {hasFailed && <p role="alert" className="text-soft">{t("vouchersLoadFailed")}</p>}
      {vouchers?.length === 0 && (
        <>
          <p className="mb-5 text-soft">{t(rewardsEnabled ? "vouchersEmptyRewards" : "vouchersEmpty")}</p>
          {enabled && <Link className="brand-button" to={localize("/game")}>{t("gamePlay")}</Link>}
        </>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        {vouchers?.map((voucher) => {
          const isOver = voucher.usedAt || new Date(voucher.expiresAt) < new Date();
          return (
            <li key={voucher._id} className={`rounded-[20px] border p-5 ${isOver ? "border-edge text-soft" : "border-mainOrange"}`}>
              <p className="select-all font-heading text-2xl font-extrabold">{voucher.code}</p>
              <p className="mt-1">{rewardText(voucher, t)}</p>
              {rewardTerms(voucher, t, names) && <p className="text-sm text-soft">{rewardTerms(voucher, t, names)}</p>}
              <p className="mt-2 text-sm text-soft">{state(voucher)}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
};

export default MyVouchers;
