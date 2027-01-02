import axios from "axios";
import { apiUrl } from "../utils/api.utils";

export const overviewApi = {
  // `period` is "today", "7d", "30d" or "month", with `month` as "2026-12".
  get: (params) => axios.get(apiUrl("/api/overview"), { params, withCredentials: true }).then((response) => response.data),
};
