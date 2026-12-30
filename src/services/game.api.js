import axios from "axios";
import { apiUrl } from "../utils/api.utils";

const cookies = { withCredentials: true };
const get = (path) => axios.get(apiUrl(`/api/game/${path}`), cookies).then((response) => response.data);
const post = (path, body = {}) => axios.post(apiUrl(`/api/game/${path}`), body, cookies).then((response) => response.data);

export const gameApi = {
  config: () => get("config"),
  adminConfig: () => get("config/admin"),
  saveConfig: (config) => axios.put(apiUrl("/api/game/config"), config, cookies).then((response) => response.data),
  start: (game) => post("start", { game }),
  finish: (run, presses) => post("finish", { run, presses }),
  claim: (result, score) => post("claim", { result, score }),
  board: () => get("board"),
  saveScore: (result) => post("board", { result }),
  vouchers: () => get("vouchers"),
  vouchersForCart: (items, shippingFee) => post("vouchers/cart", { items: items.map(({ _id, quantity }) => ({ _id, quantity })), shippingFee }),
};

export const errorText = (error, fallback) => error.response?.data?.errorMessage || fallback;
