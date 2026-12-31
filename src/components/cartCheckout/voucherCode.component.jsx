import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { CartContext } from "../../context/cart.context";
import { useLocale } from "../../context/locale.context";
import { UserContext } from "../../context/user.context";
import { errorText, gameApi } from "../../services/game.api";
import { returnAfterSignIn } from "../../utils/after-sign-in";

// A box to type a discount code. Codes belong to the account that won them, so a guest is asked to sign in.
const VoucherCode = ({ onFound }) => {
  const { cartItems, deliveryPrice } = useContext(CartContext);
  const { isLoggedIn } = useContext(UserContext);
  const { localize, t } = useLocale();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const mustSignIn = message === "voucherSignIn";

  const submit = async (event) => {
    event.preventDefault();
    if (!code.trim()) return setMessage("voucherCodeEmpty");
    if (!isLoggedIn) return setMessage("voucherSignIn");
    setMessage("");
    setIsChecking(true);
    try {
      setMessage(onFound(await gameApi.voucherByCode(code, cartItems, deliveryPrice)) || "");
      setCode("");
    } catch (error) {
      setMessage(errorText(error, t("voucherCodeFailed")));
    } finally {
      setIsChecking(false);
    }
    return undefined;
  };

  return (
    <form className="mb-5" onSubmit={submit} noValidate>
      <label className="mb-2 block font-semibold" htmlFor="voucher-code">{t("voucherCodeLabel")}</label>
      <div className="flex gap-2">
        <input id="voucher-code" className="field w-0 min-w-0 flex-1 text-base uppercase placeholder:normal-case" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} placeholder="HUOU-XXXXXX" aria-describedby="voucher-code-message" value={code} onChange={({ target }) => { setCode(target.value); setMessage(""); }} />
        <button className="brand-button-outline flex-none disabled:opacity-60" disabled={isChecking || cartItems.length === 0}>{t("voucherApply")}</button>
      </div>
      <p id="voucher-code-message" role="status" className={message ? "mt-2 text-sm text-[var(--warn)]" : ""}>
        {message && t(message)}
        {mustSignIn && <> <Link className="inline-block py-2 font-semibold underline underline-offset-4" to={localize("/authentication")} onClick={() => returnAfterSignIn("/cartCheckout")}>{t("signIn")}</Link></>}
      </p>
    </form>
  );
};

export default VoucherCode;
