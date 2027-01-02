import { createContext, useEffect, useState } from "react";
import { offersApi } from "../services/offers.api";
import { clampQuantityToStock, getProductStock } from "../utils/product.utils";

const addCartItem = (cartItems, productToAdd, quantity) => {
  const stock = getProductStock(productToAdd);
  const safeQuantity = clampQuantityToStock(quantity, stock);
  if (safeQuantity === 0) return cartItems;
  const isProductExist = cartItems.find((cartItem) => {
    return cartItem._id === productToAdd._id;
  });
  if (isProductExist) {
    return cartItems.map((cartItem) => {
      if (cartItem._id === productToAdd._id) {
        return { ...cartItem, ...productToAdd, quantity: clampQuantityToStock(cartItem.quantity + safeQuantity, stock) };
      } else {
        return cartItem;
      }
    });
  }
  return [...cartItems, { ...productToAdd, quantity: safeQuantity }];
};

const modifyCartItem = (cartItems, productToModify, typeOfModify) => {
  const stock = getProductStock(productToModify);
  if (typeOfModify === "INCREASE_BUTTON") {
    if (stock <= 0 || productToModify.quantity >= stock) return cartItems;
    return cartItems.map((cartItem) => {
      if (cartItem._id === productToModify._id) {
        return { ...cartItem, quantity: clampQuantityToStock(cartItem.quantity + 1, stock) };
      } else {
        return cartItem;
      }
    });
  } else if (typeOfModify === "DECREASE_BUTTON") {
    if (productToModify.quantity > 1) {
      return cartItems.map((cartItem) => {
        if (cartItem._id === productToModify._id) {
          return { ...cartItem, quantity: cartItem.quantity - 1 };
        } else {
          return cartItem;
        }
      });
    } else {
      return cartItems.filter((cartItem) => {
        if (cartItem._id !== productToModify._id) return cartItem;
      });
    }
  }
};

const normalizeCartItemsWithStock = (cartItems) =>
  cartItems
    .map((cartItem) => ({ ...cartItem, quantity: clampQuantityToStock(cartItem.quantity, cartItem.stock) }))
    .filter((cartItem) => cartItem.quantity > 0);

// What the server says this cart costs. `key` tells which goods it is for.
const NO_PRICE = { key: "", offers: [], discount: 0, suggestion: null };

const NO_DELIVERY = { price: 0, quote: "", isPending: false, by: null, grams: null, slow: null, key: "" };

export const CartContext = createContext({
  isCartOpen: false,
  toggleIsCartOpen: () => {},
  cartItems: [],
  addItemToCart: () => {},
  addItemsToCart: () => {},
  setCartItems: () => {},
  modifyCartItemInCartDropdown: () => {},
  delivery: NO_DELIVERY,
  deliveryPrice: 0,
  deliveryQuote: "",
  isDeliveryPending: false,
  setDelivery: () => {},
  deliveryDay: null,
  setDeliveryDay: () => {},
  deliveryAsk: 0,
  askDeliveryAgain: () => {},
  voucher: null,
  setVoucher: () => {},
  total: 0,
  subtotal: 0,
  goodsTotal: 0,
  offers: [],
  suggestion: null,
  isPricing: false,
  cartValidationMessage: "",
  refreshCartItemsWithProducts: () => {},
});

export const CartProvider = ({ children }) => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState(() => normalizeCartItemsWithStock(JSON.parse(localStorage.getItem("cart_items")) || []));
  // `quote` is the server's signed fee; the order sends it back. Without one the fee is not known. `isPending`: the
  // shop tells the buyer the fee afterwards. `key` says which place and goods it is for. `fast` and `slow` are the
  // two answers it was chosen from; `slow` is only there where the shop offers delivery within 4 hours.
  const [delivery, setDeliveryState] = useState(NO_DELIVERY);
  const setDelivery = (next = NO_DELIVERY) => setDeliveryState(next);
  // The day and the part of it the buyer wants, null for as soon as possible. It only counts where Grab goes.
  const [deliveryDay, setDeliveryDay] = useState(null);
  const [deliveryAsk, setDeliveryAsk] = useState(0);
  const askDeliveryAgain = () => {
    setDelivery();
    setDeliveryAsk((count) => count + 1);
  };
  const deliveryPrice = delivery.price;
  const [voucher, setVoucher] = useState(null); // a discount code with what it takes off this cart
  const [subtotal, setSubtotal] = useState(0);

  useEffect(() => {
    setSubtotal(
      cartItems.reduce((acc, cartItem) => {
        return acc + cartItem.quantity * cartItem.priceInInteger;
      }, 0)
    );
  }, [cartItems]);

  // Combos and quantity prices: the server finds them in the cart. Without an answer the goods cost their own prices,
  // and the order is refused if that is wrong.
  const itemsKey = cartItems.map((item) => `${item._id}:${item.quantity}:${item.priceInInteger}`).join();
  const [pricing, setPricing] = useState(NO_PRICE);
  useEffect(() => {
    if (!itemsKey) {
      setPricing(NO_PRICE);
      return undefined;
    }
    let isCurrent = true;
    const show = ({ offers, discount, suggestion } = {}) => {
      if (isCurrent) setPricing(Array.isArray(offers) ? { key: itemsKey, offers, discount, suggestion } : { ...NO_PRICE, key: itemsKey });
    };
    offersApi.price(cartItems).then(show).catch(() => show());
    return () => {
      isCurrent = false;
    };
  }, [itemsKey, deliveryAsk]);
  const isPricing = pricing.key !== itemsKey;
  const { offers, discount, suggestion } = isPricing ? NO_PRICE : pricing;
  const goodsTotal = subtotal - discount;

  // What a code takes off depends on the goods and the fee, so any change there starts over.
  const cartKey = [deliveryPrice, ...cartItems.map((item) => `${item._id}:${item.quantity}:${item.priceInInteger}`)].join();
  useEffect(() => setVoucher(null), [cartKey]);
  const total = goodsTotal + deliveryPrice - (voucher?.discount || 0);

  const toggleIsCartOpen = () => setIsCartOpen((currentValue) => !currentValue);

  const addItemToCart = (productToAdd, quantity) => {
    setCartItems(addCartItem(cartItems, productToAdd, quantity));
  };

  // Several products at once, as [[product, quantity], ...].
  const addItemsToCart = (list) => {
    setCartItems((items) => list.reduce((all, [product, quantity]) => addCartItem(all, product, quantity), items));
  };

  const modifyCartItemInCartDropdown = (productToModify, typeOfModify) => {
    setCartItems(modifyCartItem(cartItems, productToModify, typeOfModify));
  };

  const refreshCartItemsWithProducts = (products) => {
    const productsById = new Map(products.map((product) => [product._id, product]));
    let changedItemsCount = 0;
    setCartItems((currentItems) =>
      currentItems
        .map((cartItem) => {
          const freshProduct = productsById.get(cartItem._id);
          if (!freshProduct) {
            changedItemsCount += 1;
            return null;
          }
          const nextQuantity = clampQuantityToStock(cartItem.quantity, freshProduct.stock);
          if (nextQuantity !== cartItem.quantity) changedItemsCount += 1;
          if (nextQuantity === 0) return null;
          return { ...cartItem, ...freshProduct, quantity: nextQuantity };
        })
        .filter(Boolean)
    );
    return changedItemsCount;
  };

  useEffect(() => {
    localStorage.setItem("cart_items", JSON.stringify(cartItems));
  }, [cartItems]);

  const value = {
    isCartOpen,
    toggleIsCartOpen,
    cartItems,
    setCartItems,
    addItemToCart,
    addItemsToCart,
    modifyCartItemInCartDropdown,
    delivery,
    deliveryPrice,
    deliveryQuote: delivery.quote,
    isDeliveryPending: delivery.isPending,
    setDelivery,
    deliveryDay,
    setDeliveryDay,
    deliveryAsk,
    askDeliveryAgain,
    cartKey,
    voucher,
    setVoucher,
    total,
    subtotal,
    goodsTotal,
    offers,
    suggestion,
    isPricing,
    refreshCartItemsWithProducts,
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
