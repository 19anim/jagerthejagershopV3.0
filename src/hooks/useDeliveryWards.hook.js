import { useCallback, useEffect, useState } from "react";
import { deliveryApi } from "../services/delivery.api";

// Every ward the shop delivers to, with its fee. `retry` loads again after a failure.
export const useDeliveryWards = () => {
  const [wards, setWards] = useState([]);
  const [hasFailed, setHasFailed] = useState(false);

  const retry = useCallback(() => {
    setHasFailed(false);
    deliveryApi.config().then((config) => setWards(config.wards)).catch(() => setHasFailed(true));
  }, []);
  useEffect(retry, [retry]);

  return { wards, hasFailed, retry };
};
