import { Link, Outlet } from "react-router-dom";
import HeroBottle from "../../assets/home/hero-bottle.webp";
import { useLocale } from "../../context/locale.context";

const AuthLayout = () => {
  const BACKGROUND_IMAGE = import.meta.env.VITE_AUTH_BACKGROUND_IMAGE;
  const { localize, t } = useLocale();

  return (
    <section className="wrap grid gap-5 py-10 lg:grid-cols-2 lg:py-14">
      <div className="relative hidden min-h-[640px] overflow-hidden rounded-[20px] border border-edge bg-[radial-gradient(70%_60%_at_60%_40%,var(--glow),var(--hero))] lg:block">
        <img
          className={
            BACKGROUND_IMAGE
              ? "absolute inset-0 size-full object-cover object-[88%_center]"
              : "absolute left-1/2 top-12 w-[52%] -translate-x-1/2"
          }
          src={BACKGROUND_IMAGE || HeroBottle}
          alt=""
        />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,var(--bg)_18%,transparent_60%)]" />
        <div className="absolute inset-x-0 bottom-0 p-8">
          <p className="font-heading text-4xl font-extrabold leading-tight">{t("heroTitle")}</p>
          <p className="mt-3 text-soft">{t("responsible")}</p>
        </div>
      </div>
      <div className="brand-panel flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-md">
          <Link className="inline-flex min-h-11 items-center gap-2 font-medium text-soft hover:text-cream" to={localize("/")}>
            <ion-icon name="arrow-back-outline"></ion-icon>
            {t("backToShop")}
          </Link>
          <Outlet />
        </div>
      </div>
    </section>
  );
};

export default AuthLayout;
