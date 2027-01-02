import { useContext } from "react";
import { Link, NavLink } from "react-router-dom";
import CartDropdown from "../cart-dropdown/cart-dropdown.component";
import Menu from "../menu/menu.component";
import UserIcon from "../user-icon/user-icon.component";
import Logo from "../../assets/logo.png";
import { UserContext } from "../../context/user.context";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { rewardValue } from "../../utils/game/rewards";
import { useEnterShop3d } from "../../hooks/useEnterShop3d.hook";
import "./navigator.css";

const Navigator = () => {
  const { isLoggedIn, isAdmin } = useContext(UserContext);
  const { cartItems, toggleIsCartOpen } = useContext(CartContext);
  const { locale, localize, setLocale, t } = useLocale();
  const enterShop3d = useEnterShop3d();
  const { enabled: hasGame, theme: isGameKnown, rewardsEnabled, tiers } = useGameConfig();
  const givesCodes = rewardsEnabled && tiers.length > 0;
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const otherLocale = locale === "vi" ? "en" : "vi";

  return (
    <>
      <p className="site-notice">{t("shipping")}</p>
      <header className="site-header">
        <div className="wrap site-bar">
          <Link to={localize("/")} className="site-logo"><img src={Logo} alt="JagerTheJager Shop" /></Link>
          {/* On phones this row becomes a bar at the bottom of the screen. */}
          <nav className="site-nav" aria-label={t("mainMenu")}>
            <NavLink end to={localize("/")}>{t("home")}</NavLink>
            <NavLink to={localize("/products")}>{t("products")}</NavLink>
            <button type="button" onClick={enterShop3d}>{t("threeDMode")}</button>
            {hasGame && (
              <NavLink className="site-nav-game" to={localize("/game")}>
                {t("gameNav")}
                {givesCodes && <b>{t("gameTag").replace("{value}", rewardValue(tiers.at(-1)))}</b>}
                {!givesCodes && isAdmin && isGameKnown && <b data-off="true">{t("gameTagOff")}</b>}
              </NavLink>
            )}
            {isAdmin && (
              <Menu label={t("adminShort")}>
                <Link to="/admin">{t("adminOverview")}</Link>
                <Link to="/admin/products">{t("adminCatalog")}</Link>
                <Link to="/admin/product-details">{t("adminProductDetails")}</Link>
                <Link to="/admin/orders">{t("adminOrders")}</Link>
                <Link to="/admin/offers">{t("adminOffers")}</Link>
                <Link to="/admin/reviews">{t("adminReviews")}</Link>
                <Link to="/admin/cards">{t("adminCards")}</Link>
                <Link to="/admin/delivery">{t("adminDelivery")}</Link>
                <Link to="/admin/schedule">{t("adminSchedule")}</Link>
                <Link to="/admin/assets">{t("adminAssets")}</Link>
                <Link to="/admin/game">{t("adminGame")}</Link>
              </Menu>
            )}
          </nav>
          <div className="site-tools">
            <button type="button" className="text-sm font-semibold" aria-label={t("switchLanguage")} onClick={() => setLocale(otherLocale)}>{otherLocale.toUpperCase()}</button>
            {isLoggedIn ? <UserIcon /> : <Link aria-label={t("signIn")} to={localize("/authentication/sign-in")}><ion-icon name="person-outline"></ion-icon></Link>}
            <button type="button" onClick={toggleIsCartOpen} aria-label={`${t("cart")}, ${cartCount} ${t("productsUnit")}`}>
              <ion-icon name="bag-outline"></ion-icon>
              {cartCount > 0 && <b>{cartCount}</b>}
            </button>
          </div>
        </div>
      </header>
      <CartDropdown />
    </>
  );
};

export default Navigator;
