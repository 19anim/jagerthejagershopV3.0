import { UserContext } from "../../context/user.context";
import { useContext, useState } from "react";
import FloattingInput from "../floatting-input/floatting-input.component";
import WardPicker from "../ward-picker/ward-picker.component";
import Button from "../button/button.component";
import { useLocale } from "../../context/locale.context";
import { CITY } from "../../utils/ward.utils";

const UpdateUserInfor = () => {
  const { userInfor, updateUserInfor } = useContext(UserContext);
  const { t } = useLocale();
  const [newUserInfor, setNewUserInfor] = useState(userInfor);
  const { receipentName, address, ward, email, phoneNumber } = newUserInfor;
  const handleChange = (event) => {
    const { name, value } = event.target;
    setNewUserInfor({ ...newUserInfor, [name]: value });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    updateUserInfor(newUserInfor);
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <h2 className="mb-4 self-start font-heading text-2xl font-extrabold text-cream">{t("updateInformation")}</h2>
      <form
        onSubmit={handleSubmit}
        className="w-full flex flex-col gap-3 items-center"
      >
        <FloattingInput
          labelName={t("recipientName")}
          inputOption={{
            type: "text",
            name: "receipentName",
            onChange: handleChange,
            value: receipentName,
          }}
        />
        <div className="flex w-full flex-col gap-4 md:flex-row md:gap-5">
          <FloattingInput
            labelName={t("streetAddress")}
            inputOption={{
              type: "text",
              name: "address",
              onChange: handleChange,
              value: address,
            }}
          />
          <WardPicker value={ward} onPick={({ name }) => setNewUserInfor({ ...newUserInfor, ward: name, district: "", city: CITY })} />
        </div>
        <div className="flex w-full flex-col gap-4 md:flex-row md:gap-5">
          <FloattingInput
            labelName={t("phoneNumber")}
            inputOption={{
              type: "text",
              name: "phoneNumber",
              onChange: handleChange,
              value: phoneNumber,
            }}
          />
          <FloattingInput
            labelName="Email"
            inputOption={{
              type: "text",
              name: "email",
              onChange: handleChange,
              value: email,
            }}
          />
        </div>
        <Button type="submit">{t("saveInformation")}</Button>
      </form>
    </div>
  );
};

export default UpdateUserInfor;
