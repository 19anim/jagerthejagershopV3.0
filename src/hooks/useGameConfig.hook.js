import { useEffect, useState } from "react";
import { gameApi } from "../services/game.api";

// Until the answer is here, or if it never comes, the game can be played but promises nothing.
const UNKNOWN = { isLoading: true, enabled: true, theme: "", rewardsEnabled: false, voucherDays: 0, tiers: [] };
let request; // one for the whole visit: the menu, the home page, the cart and the game all ask

export const useGameConfig = () => {
  const [config, setConfig] = useState(UNKNOWN);
  useEffect(() => {
    let alive = true;
    request ||= gameApi.config().catch(() => {
      request = undefined; // ask again next time
      return null;
    });
    request.then((answer) => alive && setConfig({ ...UNKNOWN, ...(Array.isArray(answer?.tiers) && answer), isLoading: false }));
    return () => {
      alive = false;
    };
  }, []);
  return config;
};

// After the admin saves new settings.
export const forgetGameConfig = () => {
  request = undefined;
};
