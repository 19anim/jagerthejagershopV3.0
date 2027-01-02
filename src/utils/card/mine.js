// The links of the cards made on this device, so that nobody loses one by closing the page. Only kept here.
const KEY = "my_cards";
const MOST = 12;

export const myCards = (now = Date.now()) => {
  try {
    const cards = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(cards) ? cards.filter((card) => typeof card?.key === "string" && typeof card.to === "string" && Date.parse(card.expiresAt) > now) : [];
  } catch (_error) {
    return [];
  }
};

export const keepCard = ({ key, to, design, expiresAt }) => {
  const cards = [{ key, to, design, expiresAt }, ...myCards().filter((card) => card.key !== key)].slice(0, MOST);
  try {
    localStorage.setItem(KEY, JSON.stringify(cards));
  } catch (_error) {
    // Private windows may refuse: the link is still on the screen.
  }
  return cards;
};
