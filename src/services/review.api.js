import axios from "axios";
import { apiUrl } from "../utils/api.utils";

const cookies = { withCredentials: true };
const url = (path) => apiUrl(`/api/reviews/${path}`);
const data = (response) => response.data;
const seg = encodeURIComponent;
// An order is known by the key of its private link, or by its id in the account that placed it.
const ofOrder = ({ trackingKey, orderId }) => (orderId ? `mine/${seg(orderId)}` : `order/${seg(trackingKey)}`);

export const reviewApi = {
  product: (productId, skip = 0) => axios.get(url(`product/${seg(productId)}`), { params: { skip } }).then(data),
  order: (source) => axios.get(url(ofOrder(source)), cookies).then(data),
  save: (source, productId, review) => axios.put(url(`${ofOrder(source)}/${seg(productId)}`), review, cookies).then(data),
  list: (status, page) => axios.get(url("admin"), { ...cookies, params: { status, page } }).then(data),
  moderate: (id, change) => axios.put(url(`admin/${seg(id)}`), change, cookies).then(data),
  reply: (id, text) => axios.put(url(`admin/${seg(id)}/reply`), { text }, cookies).then(data),
};
