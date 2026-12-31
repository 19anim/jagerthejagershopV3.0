import { useContext, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import FitButton from "../button/fitButton.component";
import { CartContext } from "../../context/cart.context";
import axios from "axios";
import { UserContext } from "../../context/user.context";
import Momo from "../../assets/momo.jpg";
import Techcombank from "../../assets/techcombank.jpg";
import { useLocale } from "../../context/locale.context";
import { useShopMode, SHOP_MODE } from "../../hooks/useShopMode.hook";
import { apiUrl } from "../../utils/api.utils";
import { formatPrice } from "../../utils/product.utils";

const paymentOptions = [
  {
    method: "CASH",
    labelKey: "cashPayment",
    imageSrc: null,
    defaultChecked: true,
  },
  {
    method: "TRANSFER_TECHCOMBANK",
    labelKey: "techcombankPayment",
    imageSrc: Techcombank,
    defaultChecked: false,
  },
  {
    method: "TRANSFER_MOMO",
    labelKey: "momoPayment",
    imageSrc: Momo,
    defaultChecked: false,
  },
];

const PlaceOrder = () => {
  const PLACEORDER_API_URL = apiUrl("/api/orders/placeOrder");
  const modalRef = useRef();
  const navigate = useNavigate();
  const [paymentMethodValue, setPaymentMethodValue] = useState(
    paymentOptions[0]
  );
  const {
    deliveryQuote,
    isDeliveryPending,
    voucher,
    setVoucher,
    total,
    cartItems,
    setCartItems,
    setDelivery,
    refreshCartItemsWithProducts,
  } = useContext(CartContext);
  const { userInfor, isLoggedIn, updateUserInfor } = useContext(UserContext);
  const [orderDetailId, setOrderDetailId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const { localize, t, locale } = useLocale();
  const { mode } = useShopMode();
  const is3D = mode === SHOP_MODE.THREE_D;

  const handleOnChange = (event) => {
    const chosenOption = paymentOptions.find((paymentOption) => {
      return paymentOption.method == event.target.value;
    });
    setPaymentMethodValue(chosenOption);
  };

  const handleOnSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    if (cartItems.length === 0) {
      setErrorMessage(t("emptyCart"));
      return;
    }
    if (!deliveryQuote) {
      setErrorMessage(t("deliveryRequired"));
      return;
    }
    try {
      const productResponses = await Promise.all(
        cartItems.map((cartItem) => axios.get(apiUrl(`/api/products/getProductById/${cartItem._id}`)))
      );
      const changedItemsCount = refreshCartItemsWithProducts(productResponses.map((response) => response.data));
      if (changedItemsCount > 0) {
        setErrorMessage(t("cartRevalidated"));
        return;
      }
      const result = await axios.post(
        PLACEORDER_API_URL,
        {
          order: {
            userInfor: userInfor,
            items: cartItems,
            total: total.toLocaleString(),
            deliveryQuote,
            voucherId: voucher?._id,
            paymentMethod: paymentMethodValue.method,
          },
        },
        { withCredentials: true }
      );
      if (result.status === 200) {
        localStorage.removeItem("cart_items");
        setCartItems([]);
        setDelivery();
        if (isLoggedIn) updateUserInfor(userInfor, false); // the next order starts with this address
        handleModalTemp();
        setOrderDetailId(result.data._id);
      }
    } catch (error) {
      setErrorMessage(error.response?.data?.errorMessage || t("orderFailed"));
    }
  };

  const handleModal = () => {
    const classList = modalRef.current.classList;
    classList.toggle("flex");
    classList.toggle("hidden");
    if (isLoggedIn) {
      navigate(localize(`/user/orders/orderDetail/${orderDetailId}`));
    } else if (is3D) {
      navigate(`/${locale}/shop3d`);
    } else {
      navigate(localize("/"));
    }
  };
  const handleModalTemp = () => {
    const classList = modalRef.current.classList;
    classList.toggle("flex");
    classList.toggle("hidden");
  };
  return (
    <div className="wrap grid items-start gap-5 py-10 lg:grid-cols-[1fr_440px]">
      <div className="brand-panel p-5 md:p-8">
        {/* This is to do the modal */}
        <div
          ref={modalRef}
          className="fixed inset-0 z-50 hidden items-center justify-center bg-black/60"
        >
          <div className="brand-panel flex min-h-[220px] w-[min(500px,calc(100vw-32px))] flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="font-heading text-2xl font-extrabold md:text-3xl">{t("orderSuccess")}</p>
            <p className="text-soft">{t("orderSuccessBody")}</p>
            <FitButton onClick={handleModal}>{t("close")}</FitButton>
          </div>
        </div>
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <h1 className="font-heading text-2xl font-bold md:text-3xl">{t("selectPayment")}</h1>
          {is3D ? (
            <button
              onClick={() => navigate(`/${locale}/shop3d`)}
              className="inline-flex min-h-11 items-center font-medium text-soft hover:text-cream"
            >
              <ion-icon name="arrow-back-outline"></ion-icon>
              <p className="ml-2">{t("returnToShop")}</p>
            </button>
          ) : (
            <Link
              to={localize("/products")}
              className="inline-flex min-h-11 items-center font-medium text-soft hover:text-cream"
            >
              <ion-icon name="arrow-back-outline"></ion-icon>
              <p className="ml-2">{t("continueShopping")}</p>
            </Link>
          )}
        </div>
        <div className="mb-5 text-xl font-semibold">
          {t("total")}: {formatPrice(total)}
          {isDeliveryPending && <p className="mt-1 text-base font-normal text-soft">{t("deliveryNotIncluded")}. {t("deliveryPendingBody")}</p>}
          {voucher?.discount > 0 && (
            <p className="mt-1 text-base font-normal text-soft">
              {voucher.code}: -{formatPrice(voucher.discount)}{" "}
              <button type="button" className="min-h-11 px-2 font-semibold text-[var(--warn)] underline underline-offset-4" onClick={() => setVoucher(null)}>{t("voucherRemove")}</button>
            </p>
          )}
        </div>
        <form onSubmit={handleOnSubmit} className="flex flex-col gap-3">
          {paymentOptions.map((paymentOption) => {
            return (
              <div
                key={paymentOption.method}
                className="flex items-center gap-3"
              >
                <input
                  className="size-5 accent-mainOrange"
                  type="radio"
                  name="paymentMethod"
                  id={paymentOption.method}
                  value={paymentOption.method}
                  onChange={handleOnChange}
                  defaultChecked={paymentOption.defaultChecked}
                />
                <label className="flex min-h-11 flex-1 cursor-pointer items-center text-lg" htmlFor={paymentOption.method}>
                  {t(paymentOption.labelKey)}
                </label>
              </div>
            );
          })}
          {errorMessage && <p className="text-sm text-red-300">{errorMessage}</p>}
          <FitButton type="submit">{t("placeOrder")}</FitButton>
        </form>
      </div>
      <div className="brand-panel flex min-h-[280px] items-center justify-center p-5">
        {paymentMethodValue && paymentMethodValue.imageSrc && (
          <img
            className="w-full max-w-[360px] rounded-[20px]"
            src={paymentMethodValue.imageSrc}
            alt="QR Code"
          />
        )}
        {paymentMethodValue && !paymentMethodValue.imageSrc && (
          <p className="text-center text-lg text-soft">
            {t("cashPaymentBody")}
          </p>
        )}
      </div>
    </div>
  );
};

export default PlaceOrder;
