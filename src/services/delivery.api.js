import axios from "axios";
import { apiUrl } from "../utils/api.utils";

export const deliveryApi = {
  config: () => axios.get(apiUrl("/api/delivery/config")).then((response) => response.data),
  saveConfig: (rates) => axios.put(apiUrl("/api/delivery/config"), rates, { withCredentials: true }).then((response) => response.data),
  // Beyond the city's nearer wards the fee depends on the weight of the goods too.
  estimate: ({ city, ward }, items) =>
    axios.post(apiUrl("/api/delivery/estimate"), { city, ward, items: items.map(({ _id, quantity }) => ({ _id, quantity })) }).then((response) => response.data),
};
