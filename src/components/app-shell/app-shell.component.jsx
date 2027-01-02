import { useLocation } from "react-router-dom";
import Navigator from "../navigator/navigator.component";
import Footer from "../footer/footer.component";
import GamePopup from "../game/game-popup.component";
import App from "../../App.jsx";
import { useShopMode, SHOP_MODE } from "../../hooks/useShopMode.hook";

// The 3D shop (in 3D mode or by a direct link), the mini game and an opened card fill the viewport. In 3D mode the
// other pages have no navbar/footer either, but they scroll: the checkout is longer than a screen. Otherwise, and
// always where a card is made, the usual navbar + footer wrap the routed content.
const AppShell = () => {
  const { mode } = useShopMode();
  const { pathname } = useLocation();

  const fillsScreen = /^\/(vi|en)\/(shop3d|game|thiep\/[^/]+)/.test(pathname);
  const isCardMaker = /^\/(vi|en)\/thiep\/?$/.test(pathname);

  if (fillsScreen || (mode === SHOP_MODE.THREE_D && !isCardMaker)) {
    return (
      <main className={`h-screen w-screen ${fillsScreen ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden"}`}>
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
