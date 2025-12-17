import { useEffect, useState } from "react";
import { useCartStore } from "@/store/cart.store";
import { useStockUpdates } from "./useStockUpdates";

export function useCartStockUpdates() {
  const { items } = useCartStore();
  const [productIds, setProductIds] = useState<string[]>([]);

  useEffect(() => {
    // Extract unique product IDs
    const ids = [...new Set(items.map((item) => item.product._id))];
    setProductIds(ids);
  }, [items]);

  return useStockUpdates(productIds);
}
