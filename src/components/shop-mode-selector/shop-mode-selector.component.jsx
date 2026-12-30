import { useNavigate } from "react-router-dom";
import Logo from "../../assets/logo.png";
import { useLocale } from "../../context/locale.context";
import { useShopMode, SHOP_MODE } from "../../hooks/useShopMode.hook";

const ShopModeSelector = () => {
  const { mode, setMode } = useShopMode();
  const { t, locale } = useLocale();
  const navigate = useNavigate();

  if (mode !== null) return null;

  const chooseClassic = () => setMode(SHOP_MODE.CLASSIC);
  const choose3D = () => {
    setMode(SHOP_MODE.THREE_D);
    navigate(`/${locale}/shop3d`);
  };
  const choices = [
    { icon: "grid-outline", title: "classicMode", body: "classicModeBody", action: "enterClassic", onClick: chooseClassic },
    { icon: "cube-outline", title: "threeDMode", body: "threeDModeBody", action: "enter3D", onClick: choose3D },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-mode-title"
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-night/95 p-5"
    >
      <div className="brand-panel w-full max-w-2xl p-6 text-center md:p-10">
        <img src={Logo} alt="JagerTheJager Shop" className="mx-auto mb-4 w-40" />
        <h2 id="shop-mode-title" className="font-heading text-3xl font-bold">{t("chooseExperience")}</h2>
        <p className="mb-7 mt-2 text-soft">{t("chooseExperienceBody")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {choices.map(({ icon, title, body, action, onClick }) => (
            <button
              key={title}
              onClick={onClick}
              className="flex flex-col items-start rounded-[20px] border border-edge bg-night p-5 text-left transition-colors hover:border-mainOrange"
            >
              <span className="text-3xl text-mainOrange"><ion-icon name={icon}></ion-icon></span>
              <span className="mt-3 font-heading text-xl font-bold">{t(title)}</span>
              <span className="mb-5 mt-1 text-sm text-soft">{t(body)}</span>
              <span className="brand-button mt-auto w-full">{t(action)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShopModeSelector;
