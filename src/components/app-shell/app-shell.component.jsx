import { useLocation } from "react-router-dom";
import Navigator from "../navigator/navigator.component";
import Footer from "../footer/footer.component";
import App from "../../App.jsx";
import { useShopMode, SHOP_MODE } from "../../hooks/useShopMode.hook";

// The 3D shop fills the viewport with no navbar/footer, in 3D mode and when opened by a direct
// link; otherwise the usual navbar + footer wrap the routed content.
const AppShell = () => {
  const { mode } = useShopMode();
  const { pathname } = useLocation();

  if (mode === SHOP_MODE.THREE_D || /^\/(vi|en)\/shop3d/.test(pathname)) {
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
    </div>
  );
};

export default AppShell;
