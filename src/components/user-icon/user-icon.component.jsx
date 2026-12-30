import { UserContext } from "../../context/user.context";
import { useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { CartContext } from "../../context/cart.context";
import Menu from "../menu/menu.component";
import { useLocale } from "../../context/locale.context";
import { apiUrl } from "../../utils/api.utils";

const UserIcon = () => {
  const LOGOUT_API_URL = apiUrl("/api/users/logout");
  const { setIsLoggedIn, setIsAdmin, isAdmin, email, userInfor, setUserInfor, defaultUserInfor } =
    useContext(UserContext);
  const { userName } = userInfor;
  const { setDeliveryPrice } = useContext(CartContext);
  const navigate = useNavigate();
  const { localize, t } = useLocale();
  const handleLogOut = () => {
    axios.get(LOGOUT_API_URL, {
      withCredentials: true,
    });
    navigate(localize("/"));
    setIsLoggedIn(false);
    setIsAdmin(false);
    setUserInfor(defaultUserInfor);
    setDeliveryPrice(0);
    localStorage.removeItem("isAdmin");
  };
  return (
    <Menu label={<ion-icon name="person-outline"></ion-icon>} ariaLabel={`${t("account")}: ${userName}`}>
      <p className="menu-note">
        {userName}
        <small>{email}</small>
      </p>
      <Link to={localize("/user/userInformation")}>{t("manageAccount")}</Link>
      {!isAdmin && <Link to={localize("/user/orders")}>{t("myOrders")}</Link>}
      <button type="button" onClick={handleLogOut}>{t("logout")}</button>
    </Menu>
  );
};

export default UserIcon;
