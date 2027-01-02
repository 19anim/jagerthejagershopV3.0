import { useEffect, useRef, useState } from "react";
import { useLocale } from "../../context/locale.context";
import { cardPath } from "../../utils/card/card";
import { paintQrCard } from "../../utils/card/qr-card";
import "@fontsource/charm/latin-700.css";
import "@fontsource/charm/latin-ext-700.css";
import "@fontsource/charm/vietnamese-700.css";

// After ordering, or after making a card without an order (`isFree`): the link of the card and a picture with its code, to send by Zalo or Messenger.
const CardShare = ({ gift, isFree = false }) => {
  const { locale, t } = useLocale();
  const canvas = useRef(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isPainted, setIsPainted] = useState(false);
  const { key, to, design } = gift;
  const url = `${window.location.origin}${cardPath(locale, key)}`;
  const title = `${t("cardTo")} ${to}`, help = t("cardScan");

  useEffect(() => {
    paintQrCard(canvas.current, { url, design, title, help }).then(() => setIsPainted(true), () => {});
  }, [url, design, title, help]);

  const copy = () => navigator.clipboard?.writeText(url).then(() => setIsCopied(true), () => {});
  const send = () => navigator.share({ title: t("cardTitle"), text: t("cardShareText"), url }).catch(() => {}); // closed without sending
  const save = () => canvas.current.toBlob((blob) => {
    if (!blob) return;
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "thiep-tet.png" });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });

  return (
    <section id="thiep" className="brand-panel grid min-w-0 scroll-mt-28 gap-7 p-6 md:grid-cols-[1fr_220px] md:p-10">
      <div className="min-w-0">
        <h2 className="font-heading text-2xl font-bold md:text-3xl">{t("cardShareTitle").replace("{name}", to)}</h2>
        <p className="mt-2 max-w-[52ch] text-soft">{t(isFree ? "cardShareFree" : "cardShareBody")}</p>
        <label className="mt-6 block text-sm text-soft" htmlFor="card-link">{t("cardLink")}</label>
        <input id="card-link" className="field mt-2 w-full text-base" readOnly value={url} onFocus={({ target }) => target.select()} />
        <div className="mt-4 flex flex-wrap gap-3">
          {navigator.share && <button type="button" className="brand-button" onClick={send}>{t("cardSend")}</button>}
          <button type="button" className={navigator.share ? "brand-button-outline" : "brand-button"} onClick={copy}>{t(isCopied ? "orderLinkCopied" : "orderLinkCopy")}</button>
          {isPainted && <button type="button" className="brand-button-outline" onClick={save}>{t("cardSave")}</button>}
          <a className="brand-button-outline" href={cardPath(locale, key)} target="_blank" rel="noreferrer">{t("cardSee")}</a>
        </div>
      </div>
      <canvas ref={canvas} role="img" aria-label={t("cardCode")} className="mx-auto w-full max-w-[220px] rounded-md" width="864" height="1440" />
    </section>
  );
};

export default CardShare;
