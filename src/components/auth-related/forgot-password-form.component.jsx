import FloattingInput from "../floatting-input/floatting-input.component";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useLocale } from "../../context/locale.context";

const ForgotPasswordForm = () => {
  const [email, setEmail] = useState("");
  const { localize, t } = useLocale();
  const handleChange = (event) => {
    setEmail(event.target.value);
  };
  return (
    <div className="mt-5 flex w-full flex-col items-center gap-6">
      <h1 className="self-start font-heading text-4xl font-bold">{t("recoverPassword")}</h1>
      <form action="" className="flex w-full flex-col items-center gap-4">
        <FloattingInput
          labelName="Email"
          inputOption={{
            type: "text",
            name: "email",
            required: true,
            onChange: handleChange,
            value: email,
          }}
        />
        <div className="w-full flex justify-between text-mainOrange">
          <Link to={localize("/authentication/sign-in")}>
            <p>{t("rememberAccount")}</p>
          </Link>
        </div>
        <button
          className="brand-button w-full"
          type="submit"
        >
          {t("recoveryEmail")}
        </button>
      </form>
    </div>
  );
};

export default ForgotPasswordForm;
