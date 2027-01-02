import { useLocale } from "../../context/locale.context";

const Row = ({ label, children }) => <div className="grid gap-x-4 sm:grid-cols-[150px_1fr]"><dt className="text-sm text-soft sm:leading-6">{label}</dt><dd className="min-w-0 whitespace-pre-line [overflow-wrap:anywhere]">{children}</dd></div>;

// For the shop: this order is a gift. What the buyer wrote is shown as plain text.
const GiftNote = ({ gift }) => {
  const { t } = useLocale();
  const { to, from, wish, phone } = gift;
  return (
    <section className="rounded-[14px] bg-raise p-5">
      <h2 className="font-heading text-xl font-bold">{t("giftNote")}</h2>
      <p className="mb-4 mt-1 text-sm text-soft">{t("giftNoteBody")}</p>
      <dl className="grid gap-3">
        <Row label={t("cardToLabel")}>{to}</Row>
        <Row label={t("cardFromLabel")}>{from}</Row>
        {phone && <Row label={t("giftCall")}><b className="tabular-nums">{phone}</b></Row>}
        <Row label={t("cardWishLabel")}>{wish}</Row>
      </dl>
    </section>
  );
};

export default GiftNote;
