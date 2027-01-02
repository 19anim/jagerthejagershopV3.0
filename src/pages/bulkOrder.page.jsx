import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "../context/locale.context";
import { UserContext } from "../context/user.context";
import { errorText } from "../services/game.api";
import { offersApi } from "../services/offers.api";
import { fill } from "../utils/offers/offers";
import { phoneText } from "../utils/order.utils";
import { SHOP_LINKS } from "../utils/shop-links";

// The day in Vietnam, where the shop is.
const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

const Field = ({ label, children }) => <label className="grid gap-1.5 text-sm text-soft">{label}{children}</label>;

// A company or a party that needs many bottles. It goes to the shop's chat; the shop calls back.
const BulkOrderPage = () => {
  const { userInfor } = useContext(UserContext);
  const { localize, t } = useLocale();
  const [form, setForm] = useState({ quantity: "", day: "", name: "", phone: "", note: "" });
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sentPhone, setSentPhone] = useState("");

  // Someone signed in need not type again what the shop knows.
  useEffect(() => {
    setForm((current) => ({ ...current, name: current.name || userInfor?.receipentName || "", phone: current.phone || phoneText(userInfor?.phoneNumber) }));
  }, [userInfor?.receipentName, userInfor?.phoneNumber]);

  const field = (name) => ({ name, className: "field w-full text-base", value: form[name], onChange: ({ target }) => setForm({ ...form, [name]: target.value }) });
  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    setIsSending(true);
    try {
      await offersApi.sendBulk({ ...form, quantity: Number(form.quantity) });
      setSentPhone(form.phone);
      document.documentElement.scrollTop = 0;
    } catch (error) {
      setMessage(errorText(error, t("bulkFailed")));
    } finally {
      setIsSending(false);
    }
  };
  const call = <a className="brand-button-outline" href={SHOP_LINKS.find(({ name }) => name === "phone").href}>{t("callShop")}</a>;

  if (sentPhone) {
    return (
      <section className="wrap max-w-3xl py-10">
        <div className="brand-panel p-6 md:p-10" role="status">
          <h1 className="font-heading text-3xl font-bold md:text-4xl">{t("bulkDoneTitle")}</h1>
          <p className="mt-3 text-lg text-soft">{fill(t("bulkDoneBody"), { phone: sentPhone })}</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link className="brand-button" to={localize("/products")}>{t("continueShopping")}</Link>{call}</div>
        </div>
      </section>
    );
  }

  return (
    <section className="wrap max-w-3xl py-10">
      <h1 className="section-title">{t("bulkLink")}</h1>
      <p className="mt-4 max-w-[56ch] text-lg text-soft">{t("bulkBody")}</p>
      <form className="brand-panel mt-8 grid gap-5 p-5 md:p-8" onSubmit={submit}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("bulkQuantity")}><input {...field("quantity")} type="number" inputMode="numeric" min={1} max={10000} step={1} required /></Field>
          <Field label={t("bulkDay")}><input {...field("day")} type="date" min={today()} required /></Field>
          <Field label={t("bulkName")}><input {...field("name")} autoComplete="name" maxLength={60} required /></Field>
          <Field label={t("phoneNumber")}><input {...field("phone")} type="tel" autoComplete="tel" maxLength={20} required /></Field>
        </div>
        <Field label={t("bulkNote")}><textarea {...field("note")} rows={3} maxLength={300} placeholder={t("bulkNoteHint")} /></Field>
        {message && <p role="alert" className="text-[color:var(--warn)]">{message}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button className="brand-button disabled:opacity-60" disabled={isSending}>{t(isSending ? "bulkSending" : "bulkSend")}</button>
          {call}
        </div>
        <p className="text-sm text-soft">{t("bulkNotOrder")}</p>
      </form>
    </section>
  );
};

export default BulkOrderPage;
