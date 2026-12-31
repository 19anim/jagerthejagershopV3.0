import { useCallback, useEffect, useState } from "react";
import { deliveryApi } from "../services/delivery.api";

const EMPTY = { wards: [], provinces: [] };

// The city's wards and the country's provinces, with their fees. `retry` loads again after a failure.
export const useDeliveryConfig = () => {
  const [config, setConfig] = useState(EMPTY);
  const [hasFailed, setHasFailed] = useState(false);

  const retry = useCallback(() => {
    setHasFailed(false);
    deliveryApi.config().then((answer) => setConfig({ ...EMPTY, ...answer })).catch(() => setHasFailed(true));
  }, []);
  useEffect(retry, [retry]);

  return { ...config, hasFailed, retry };
};
