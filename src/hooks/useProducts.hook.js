import { useEffect, useState } from "react";
import axios from "axios";
import { apiUrl } from "../utils/api.utils";
import { rememberForHead } from "./usePageHead.hook";

export const useProducts = () => {
  const [state, setState] = useState({ products: [], isLoading: true, hasError: false });

  useEffect(() => {
    let alive = true;
    axios
      .get(apiUrl("/api/products/getAllProducts"))
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error("The product API returned an invalid response.");
        rememberForHead({ products: data, hasAllProducts: true });
        if (alive) setState({ products: data, isLoading: false, hasError: false });
      })
      .catch(() => alive && setState({ products: [], isLoading: false, hasError: true }));
    return () => {
      alive = false;
    };
  }, []);

  return state;
};
