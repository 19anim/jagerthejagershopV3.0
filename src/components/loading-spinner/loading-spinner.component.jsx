import "./loading-spinner.styles.css";
import { useLocale } from "../../context/locale.context";

const LoadingSpinner = () => {
  const { t } = useLocale();
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-soft">
      <div className="loading-spinner" aria-hidden="true" />
      <p>{t("loading")}</p>
    </div>
  );
};

export default LoadingSpinner;
