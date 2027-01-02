import { Link } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { fill, money } from "../../utils/overview/format";

const COLUMNS = [["given", "ovGiven", String], ["used", "ovUsed", String], ["money", "ovUsedMoney", money], ["discount", "ovDiscount", money]];

// On a phone every row turns into a small block, with the column names in front of the numbers.
const Facts = ({ title, rows, extra }) => {
  const { t } = useLocale();
  const columns = [...COLUMNS.map(([key, label, show]) => ({ key, label: t(label), cell: (row) => show(row[key]) })), ...(extra ? [extra] : [])];
  return (
    <table className="ov-table ov-facts">
      <thead><tr><th scope="col">{title}</th>{columns.map(({ key, label }) => <th key={key} scope="col">{label}</th>)}</tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name}>
            <th scope="row">{row.name}</th>
            {columns.map(({ key, label, cell }) => <td key={key} data-label={label}>{cell(row)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

// What the codes of the mini games brought in. Only facts: the reward tiers are changed on the page of the game.
const GameFacts = ({ game }) => {
  const { t } = useLocale();
  const { all, games, rewards, waiting } = game;
  const hasPlayers = games.some(({ players }) => players > 0);
  const rewardName = ({ type, amount, percent, maxDiscount }) =>
    (type === "SHIPPING" ? fill(t("ovRewardShipping"), { amount: money(amount) }) : fill(t("ovRewardBill"), { percent }) + (maxDiscount ? fill(t("ovRewardMax"), { amount: money(maxDiscount) }) : ""));
  return (
    <div className="brand-panel grid gap-6 p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="ov-title">{t("ovGame")}</h2>
          <p className="max-w-[72ch]">
            {all.given + all.used === 0 ? t("ovGameNone") : fill(t("ovGameSum"), { ...all, money: money(all.money), discount: money(all.discount) })}
            {" "}{waiting > 0 && fill(t("ovGameWaiting"), { n: waiting })}
          </p>
        </div>
        <Link className="ov-link" to="/admin/game">{t("ovEditRewards")}</Link>
      </div>
      {(all.given + all.used > 0 || hasPlayers) && (
        <Facts
          title={t("ovGameName")}
          rows={games.map((row) => ({ ...row, name: row.game ? t(`ovGame_${row.game}`) : t("ovGameUnknown") }))}
          extra={{ key: "players", label: t("ovPlayers"), cell: ({ game: name, players }) => players ?? (name ? t("ovNoBoard") : "–") }}
        />
      )}
      {rewards.length > 0 && <Facts title={t("ovReward")} rows={rewards.map((row) => ({ ...row, name: rewardName(row) }))} />}
      {all.used > 0 && <p className="text-sm text-soft">{t("ovGameHow")}</p>}
    </div>
  );
};

export default GameFacts;
