import axios from "axios";
import { apiUrl } from "../utils/api.utils";

const cookies = { withCredentials: true };
const url = (path = "") => apiUrl(`/api/cards${path && `/${path}`}`);
const data = (response) => response.data;
const seg = encodeURIComponent;

// Tết cards: those of an order and those made without one have the same kind of link.
export const cardApi = {
  open: (key) => axios.get(url(seg(key))).then(data),
  create: (card) => axios.post(url(), card).then(data),
  report: (key) => axios.post(url(`${seg(key)}/report`)).then(data),
  list: (tab, page) => axios.get(url("admin"), { ...cookies, params: { tab, page } }).then(data),
  find: (key) => axios.get(url(`admin/${seg(key)}`), cookies).then(data),
  moderate: (key, status) => axios.put(url(`admin/${seg(key)}`), { status }, cookies).then(data),
};
