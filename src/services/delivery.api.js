import axios from "axios";
import { apiUrl } from "../utils/api.utils";

export const deliveryApi = {
  config: () => axios.get(apiUrl("/api/delivery/config")).then((response) => response.data),
  saveConfig: (rates) => axios.put(apiUrl("/api/delivery/config"), rates, { withCredentials: true }).then((response) => response.data),
  // On which days the shop delivers: as buyers see it now, and as the owner has typed it in.
  schedule: () => axios.get(apiUrl("/api/delivery/schedule")).then((response) => response.data),
  scheduleSettings: () => axios.get(apiUrl("/api/delivery/schedule/settings"), { withCredentials: true }).then((response) => response.data),
  saveScheduleSettings: (settings) => axios.put(apiUrl("/api/delivery/schedule/settings"), settings, { withCredentials: true }).then((response) => response.data),
  // Beyond the city's nearer wards the fee depends on the weight of the goods too.
  estimate: ({ city, ward }, items) =>
    axios.post(apiUrl("/api/delivery/estimate"), { city, ward, items: items.map(({ _id, quantity }) => ({ _id, quantity })) }).then((response) => response.data),
};
