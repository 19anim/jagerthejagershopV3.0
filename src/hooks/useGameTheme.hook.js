import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { THEMES } from "../utils/shop3d/themes";
import { useGameConfig } from "./useGameConfig.hook";
import { useShop3dSettings } from "./useShop3dTheme.hook";

const KEY = "game_theme"; // the last answer, because the server may need a while to wake up
export const FALLBACK = "tet";

const remembered = () => {
  const saved = localStorage.getItem(KEY);
  return THEMES.includes(saved) ? saved : FALLBACK;
};

// Which season the mini game wears: ?theme= to try one, else the admin's choice, which may be to
// follow the shop. When the shop wears nothing, the game stays with Tết.
export const useGameTheme = () => {
  const { search } = useLocation();
  const config = useGameConfig();
  const shop = useShop3dSettings();
  const override = new URLSearchParams(search).get("theme");
  const follows = config.theme === "season";
  const isKnown = !config.isLoading && Boolean(config.theme) && !(follows && shop.isLoading);
  const chosen = follows ? shop.theme || FALLBACK : config.theme;
  const theme = isKnown && THEMES.includes(chosen) ? chosen : remembered();
  const isTrying = THEMES.includes(override);
  useEffect(() => {
    if (isKnown && !isTrying) localStorage.setItem(KEY, theme);
  }, [isKnown, isTrying, theme]);
  return isTrying ? override : theme;
};
