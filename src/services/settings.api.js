import axios from "axios";
import { apiUrl } from "../utils/api.utils";

const save = (path, body) => axios.put(apiUrl(path), body, { withCredentials: true }).then((response) => response.data);

export const settingsApi = {
  getShop3dTheme: () => axios.get(apiUrl("/api/settings/shop3d")).then((response) => response.data),
  setShop3dTheme: (shop3dTheme) => save("/api/settings/shop3d", { shop3dTheme }),
  setSeasonProducts: (theme, productIds) => save("/api/settings/shop3d/products", { theme, productIds }),
};
