// frontend/hooks/useStockUpdates.ts
import { useEffect, useRef, useCallback } from "react";
import io, { Socket } from "socket.io-client";
import { useCartStore } from "@/store/cart.store";
import toast from "react-hot-toast";

let socketInstance: Socket | null = null;

export function useStockUpdates(productIds: string[]) {
  const { updateItemStockInfo } = useCartStore();
  const subscribedProductsRef = useRef<Set<string>>(new Set());

  const handleStockUpdate = useCallback(
    (data: any) => {
      console.log("Stock update received:", data);

      // Update stock info in cart
      updateItemStockInfo(data.productId, {
        totalStock: data.newStock,
        isValid: data.newStock > 0,
        message: data.newStock === 0 ? "Out of stock" : undefined,
      });

      // Show notification for significant changes
      if (data.type === "stockUpdated" && data.newStock === 0) {
        toast.error("This product is now out of stock");
      }
    },
    [updateItemStockInfo]
  );

  useEffect(() => {
    if (productIds.length === 0) return;

    if (!socketInstance || !socketInstance.connected) {
      const socketUrl =
        process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";

      socketInstance = io(socketUrl, {
        transports: ["websocket", "polling"],
        reconnection: true,
      });
    }

    const socket = socketInstance;

    // Subscribe to products
    const newProducts = productIds.filter(
      (id) => !subscribedProductsRef.current.has(id)
    );

    newProducts.forEach((productId) => {
      socket.on(`stock:${productId}`, handleStockUpdate);
      subscribedProductsRef.current.add(productId);
    });

    return () => {
      // Cleanup subscriptions
      newProducts.forEach((productId) => {
        socket.off(`stock:${productId}`);
        subscribedProductsRef.current.delete(productId);
      });

      if (subscribedProductsRef.current.size === 0 && socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
      }
    };
  }, [productIds.join(","), handleStockUpdate]);

  return { isConnected: socketInstance?.connected || false };
}
