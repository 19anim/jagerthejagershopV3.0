import { Link } from "react-router-dom";
import Logo from "../../assets/logo.png";
import { useLocale } from "../../context/locale.context";
import { SHOP_LINKS } from "../../utils/shop-links";

const Footer = () => {
  const { localize, t } = useLocale();
  return (
    <footer className="border-t border-edge bg-[var(--deep)]">
      <div className="wrap grid justify-items-start gap-3 pb-24 pt-7 md:grid-cols-[auto_1fr_auto] md:items-center md:gap-8 md:pb-7">
        <img className="-ml-1.5 h-36 w-auto" src={Logo} alt="JagerTheJager Shop" />
        <div>
          <p className="max-w-[44ch] text-soft">{t("responsible")}</p>
          <Link className="mt-1 inline-block py-2 font-semibold underline underline-offset-4" to={localize("/so-luong-lon")}>{t("bulkLink")}</Link>
        </div>
        <div className="-ml-3 flex text-2xl md:ml-0">
          {SHOP_LINKS.map(({ name, icon, href }) => (
            <a
              key={name}
              className="grid size-12 place-items-center transition-colors hover:text-mainOrange"
              href={href}
              aria-label={name === "phone" ? t("callShop") : name}
              {...(name !== "phone" && { target: "_blank", rel: "noreferrer" })}
            >
              <ion-icon name={icon}></ion-icon>
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
