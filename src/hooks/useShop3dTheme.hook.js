import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { settingsApi } from "../services/settings.api";
import { resolveTheme } from "../utils/shop3d/themes";

// The season to show (?theme= override, else the admin setting, else by date) and the products
// the admin picked for each season. A failed request (e.g. an older backend without the route)
// just means "auto" with no picks.
export const useShop3dSettings = (now) => {
  const { search } = useLocation();
  const override = new URLSearchParams(search).get("theme") || undefined;
  const [settings, setSettings] = useState({ setting: "auto", seasonProducts: {}, isLoading: true });
  useEffect(() => {
    let alive = true;
    const done = (data) =>
      alive && setSettings({ setting: data?.shop3dTheme || "auto", seasonProducts: data?.seasonProducts || {}, isLoading: false });
    settingsApi.getShop3dTheme().then(done).catch(() => done());
    return () => {
      alive = false;
    };
  }, []);
  const { setting, ...rest } = settings;
  return { ...rest, theme: resolveTheme(setting, now || new Date(), override) };
};

export const useShop3dTheme = (now) => useShop3dSettings(now).theme;
