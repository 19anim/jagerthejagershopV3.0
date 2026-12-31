import { useContext } from "react";
import { CategoriesContext } from "../../context/categories.context";
import { useLocale } from "../../context/locale.context";
import { categoryTitle } from "../../utils/category.utils";
import { rewardTerms, rewardValue, rewardWhat } from "../../utils/game/rewards";
import "./reward-ticket.css";

export const useCategoryNames = () => {
  const { categories } = useContext(CategoriesContext);
  return Object.fromEntries(categories.map((category) => [category._id, categoryTitle(category)]));
};

// One discount as a paper ticket. `note` is the small line, by default how many points it takes.
const RewardTicket = ({ reward, note, isPicked }) => {
  const { t } = useLocale();
  const terms = rewardTerms(reward, t, useCategoryNames());
  return (
    <span className="ticket" data-type={reward.type}>
      <span className="ticket-value">{rewardValue(reward)}</span>
      <span className="ticket-text">
        <strong>{rewardWhat(reward, t)}</strong>
        <span>{note ?? t("ticketPoints").replace("{points}", reward.score.toLocaleString("vi-VN"))}</span>
        {terms && <span>{terms}</span>}
      </span>
      {isPicked && <span className="ticket-stamp">{t("ticketPicked")}</span>}
    </span>
  );
};

export const RewardTickets = ({ tiers }) => (
  <ul className="tickets">
    {tiers.map((tier) => <li key={tier.score}><RewardTicket reward={tier} /></li>)}
  </ul>
);

export default RewardTicket;
