"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";

export function CartInitializer() {
  const { isInitialized } = useAuthStore();
  const { items, refreshStockStatus } = useCartStore();

  useEffect(() => {
    const initializeCart = async () => {
      // Wait for auth to initialize first
      if (!isInitialized) return;

      // If there are items in cart, refresh their stock status
      if (items.length > 0) {
        try {
          await refreshStockStatus();
        } catch (error) {
          console.error("Failed to refresh stock status:", error);
        }
      }
    };

    initializeCart();
  }, [isInitialized, items.length]);

  return null;
}
