import { useState } from "react";
import Logo from "../../assets/logo.png";
import { useLocale } from "../../context/locale.context";
import { getOptimizedImageUrl } from "../../utils/image.utils";
import "./product-photo.css";

// A real photo that fills its frame. When it is missing or fails to load it shows
// `fallback`, or the shop logo with a short note (logo only when `compact`).
const ProductPhoto = ({ image, alt = "", variant = "card", compact = false, fallback }) => {
  const [failedImage, setFailedImage] = useState(null);
  const { t } = useLocale();

  if (image && failedImage !== image) {
    return (
      <img
        className="size-full object-cover"
        src={getOptimizedImageUrl(image, variant)}
        onError={() => setFailedImage(image)}
        alt={alt}
        loading="lazy"
      />
    );
  }
  return (
    fallback || (
      <span className="grid size-full place-content-center justify-items-center gap-2 bg-raise p-2 text-center text-sm text-soft">
        <img className={compact ? "w-full opacity-55" : "w-36 opacity-55"} src={Logo} alt={compact ? alt : ""} />
        {!compact && t("imagePending")}
      </span>
    )
  );
};

export default ProductPhoto;
