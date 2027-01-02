import { useLocation } from "react-router-dom";
import Navigator from "../navigator/navigator.component";
import Footer from "../footer/footer.component";
import GamePopup from "../game/game-popup.component";
import App from "../../App.jsx";
import { useShopMode, SHOP_MODE } from "../../hooks/useShopMode.hook";

// The 3D shop (in 3D mode or by a direct link) , the mini game and the cards fill the viewport with no
// navbar/footer; otherwise the usual navbar + footer wrap the routed content.
const AppShell = () => {
  const { mode } = useShopMode();
  const { pathname } = useLocation();

  if (mode === SHOP_MODE.THREE_D || /^\/(vi|en)\/(shop3d|game|thiep)/.test(pathname)) {
    return (
      <main className="h-screen w-screen overflow-hidden">
        <App />
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Navigator />
      <main className="flex-1">
        <App />
      </main>
      <Footer />
      <GamePopup />
    </div>
  );
};

export default AppShell;
