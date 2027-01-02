import { useEffect, useState } from "react";
import { useLocale } from "../../context/locale.context";

const copy = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Some browsers inside chat apps have no clipboard of their own.
    const field = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
    field.style.cssText = "position:fixed;opacity:0";
    document.body.append(field);
    field.select();
    const isCopied = Boolean(document.execCommand?.("copy"));
    field.remove();
    return isCopied;
  }
};

// On a phone: the phone's own share sheet (Zalo, Messenger...). Elsewhere, or when there is none: copies the link.
const ShareButton = ({ title, path }) => {
  const { localize, t } = useLocale();
  const [said, setSaid] = useState("");

  useEffect(() => {
    if (!said) return undefined;
    const timer = setTimeout(() => setSaid(""), 2400);
    return () => clearTimeout(timer);
  }, [said]);

  const share = async () => {
    const url = `${window.location.origin}${localize(path)}`;
    if (navigator.share && window.matchMedia?.("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return; // the buyer closed the sheet
      }
    }
    setSaid((await copy(url)) ? "linkCopied" : "linkNotCopied");
  };

  return (
    <>
      <button type="button" className="brand-button-outline gap-2" onClick={share}>
        <ion-icon name={said === "linkCopied" ? "checkmark-outline" : "share-social-outline"} aria-hidden="true"></ion-icon>
        {t(said || "share")}
      </button>
      <span role="status" className="sr-only">{said && t(said)}</span>
    </>
  );
};

export default ShareButton;
