// Where to go after signing in. Only a path of this site that the code itself asked for.
const KEY = "after_sign_in";
const DEFAULT = "/user/userInformation";
const ALLOWED = ["/game", "/cartCheckout"];

export const returnAfterSignIn = (path) => sessionStorage.setItem(KEY, path);
export const clearAfterSignIn = () => sessionStorage.removeItem(KEY);
export const afterSignIn = () => {
  const path = sessionStorage.getItem(KEY);
  return ALLOWED.includes(path) ? path : DEFAULT;
};
