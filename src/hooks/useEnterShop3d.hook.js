import { useNavigate } from "react-router-dom";
import { useLocale } from "../context/locale.context";
import { SHOP_MODE, useShopMode } from "./useShopMode.hook";

export const useEnterShop3d = () => {
  const { setMode } = useShopMode();
  const { localize } = useLocale();
  const navigate = useNavigate();
  return () => {
    setMode(SHOP_MODE.THREE_D);
    navigate(localize("/shop3d"));
  };
};
