import axios from "axios";
import { apiUrl } from "../utils/api.utils";

export const orderApi = {
  // By the key of the private link, without signing in.
  track: (key) => axios.get(apiUrl(`/api/orders/track/${encodeURIComponent(key)}`)).then((response) => response.data),
  setStatus: (orderId, change) => axios.put(apiUrl(`/api/orders/${orderId}/status`), change, { withCredentials: true }).then((response) => response.data),
};
