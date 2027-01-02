import axios from "axios";
import { apiUrl } from "../utils/api.utils";

const cookies = { withCredentials: true };
const data = (response) => response.data;

export const offersApi = {
  live: () => axios.get(apiUrl("/api/offers")).then(data),
  price: (items) => axios.post(apiUrl("/api/offers/price"), { items: items.map(({ _id, quantity }) => ({ _id, quantity })) }).then(data),
  sendBulk: (enquiry) => axios.post(apiUrl("/api/enquiries/bulk"), enquiry).then(data),
  combos: () => axios.get(apiUrl("/api/offers/admin/combos"), cookies).then(data),
  saveCombo: ({ _id, ...combo }) => (_id ? axios.put(apiUrl(`/api/offers/admin/combos/${_id}`), combo, cookies) : axios.post(apiUrl("/api/offers/admin/combos"), combo, cookies)).then(data),
  deleteCombo: (id) => axios.delete(apiUrl(`/api/offers/admin/combos/${id}`), cookies).then(data),
  saveQuantityPrices: (productId, quantityPrices) => axios.put(apiUrl(`/api/offers/admin/quantity-prices/${productId}`), { quantityPrices }, cookies).then(data),
};
