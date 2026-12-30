import { useContext } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";

const AccountLayout = () => {
  const { localize, t } = useLocale();
  const { isAdmin } = useContext(UserContext);

  return (
    <section className="wrap py-10 md:py-14">
      <h1 className="section-title mb-7">{t("account")}</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[240px_1fr]">
        <nav aria-label={t("account")} className="brand-panel flex gap-1 overflow-x-auto p-2 lg:flex-col">
          <NavLink className="account-nav-link" to={localize("/user/userInformation")}>{t("accountOverview")}</NavLink>
          {!isAdmin && (
            <>
              <NavLink className="account-nav-link" to={localize("/user/orders")}>{t("orders")}</NavLink>
              <NavLink className="account-nav-link" to={localize("/user/vouchers")}>{t("myVouchers")}</NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink className="account-nav-link" to={localize("/user/linkTelegram")}>{t("linkTelegram")}</NavLink>
          )}
        </nav>
        <div className="brand-panel min-w-0 p-5 md:p-8">
          <Outlet />
        </div>
      </div>
    </section>
  );
};

export default AccountLayout;
