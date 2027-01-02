import { useEffect, useState } from "react";
import { offersApi } from "../services/offers.api";

const FRESH_MS = 60000;
let request; // shared for a minute: the home page and the product pages ask for the same list
let askedAt = 0;

// The combos on sale now. An empty list until the answer is here, or if it never comes: the shop then looks as it
// does without combos.
export const useCombos = () => {
  const [combos, setCombos] = useState([]);
  useEffect(() => {
    let alive = true;
    if (!request || Date.now() - askedAt > FRESH_MS) {
      askedAt = Date.now();
      request = offersApi.live().catch(() => {
        request = undefined;
        return null;
      });
    }
    request.then((answer) => alive && setCombos(Array.isArray(answer?.combos) ? answer.combos.filter(({ items }) => items?.length > 0) : []));
    return () => {
      alive = false;
    };
  }, []);
  return combos;
};

// After the owner changed them.
export const forgetCombos = () => {
  request = undefined;
};
