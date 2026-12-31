import axios from "axios";
import { apiUrl } from "../utils/api.utils";

export const deliveryApi = {
  config: () => axios.get(apiUrl("/api/delivery/config")).then((response) => response.data),
  saveConfig: (rates) => axios.put(apiUrl("/api/delivery/config"), rates, { withCredentials: true }).then((response) => response.data),
  estimate: (ward) => axios.post(apiUrl("/api/delivery/estimate"), { ward }).then((response) => response.data),
};
