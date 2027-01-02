import axios from "axios";
import { apiUrl } from "../utils/api.utils";

const cookies = { withCredentials: true };
const get = (path) => axios.get(apiUrl(`/api/game/${path}`), cookies).then((response) => response.data);
const post = (path, body = {}) => axios.post(apiUrl(`/api/game/${path}`), body, cookies).then((response) => response.data);
const toLines = (items) => items.map(({ _id, quantity }) => ({ _id, quantity }));

export const gameApi = {
  config: () => get("config"),
  adminConfig: () => get("config/admin"),
  saveConfig: (config) => axios.put(apiUrl("/api/game/config"), config, cookies).then((response) => response.data),
  start: (game) => post("start", { game }),
  finish: (run, presses) => post("finish", { run, presses }),
  claim: (result, score) => post("claim", { result, score }),
  board: (game) => get(`board?game=${game}`),
  saveScore: (result) => post("board", { result }),
  shareClimb: (climb) => post("challenges", climb),
  challenge: (key) => get(`challenges/${encodeURIComponent(key)}`),
  vouchers: () => get("vouchers"),
  vouchersForCart: (items, shippingFee) => post("vouchers/cart", { items: toLines(items), shippingFee }),
  voucherByCode: (code, items, shippingFee) => post("vouchers/code", { code, items: toLines(items), shippingFee }),
};

export const errorText = (error, fallback) => error.response?.data?.errorMessage || fallback;
