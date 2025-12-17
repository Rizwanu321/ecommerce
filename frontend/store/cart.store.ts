// frontend/store/cart.store.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import { useAuthStore } from "./auth.store";

interface CartItemVariant {
  variantId: string;
  attributes: Record<string, string>; // Proper type for attributes
  sku: string;
  price?: number;
  comparePrice?: number; // Added this property
}

interface CartItem {
  _id: string;
  product: {
    _id: string;
    name: string;
    price: number;
    comparePrice?: number;
    images: string[];
    category?: string;
    hasVariants?: boolean;
  };
  quantity: number;
  variant?: CartItemVariant;
  // Add effective price for variant products
  effectivePrice?: number;
  effectiveComparePrice?: number;
  stockInfo?: {
    totalStock: number | null;
    isValid: boolean;
    message?: string;
    canPurchase?: boolean;
  };
}

interface CartSummary {
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  savings: number;
}

interface CartState {
  items: CartItem[];
  savedForLater: CartItem[];
  isLoading: boolean;
  cartSummary: CartSummary;

  // Actions
  fetchCart: () => Promise<void>;
  addToCart: (
    productId: string,
    quantity: number,
    variant?: {
      attributes: Record<string, string>;
      sku: string;
      price?: number;
      comparePrice?: number;
      variantId?: string; // Optional
    }
  ) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  saveForLater: (itemId: string) => Promise<void>;
  moveToCart: (itemId: string) => Promise<void>;
  clearCart: () => void;
  checkStockForItem: (productId: string, quantity: number) => Promise<any>;
  updateItemStockInfo: (productId: string, stockInfo: Partial<any>) => void;
  syncCartAfterAuth: () => Promise<void>;
  checkVariantStock: (
    productId: string,
    variantAttributes: Record<string, string> | null,
    quantity: number
  ) => Promise<any>;
  refreshStockStatus: () => Promise<void>;
  updateCartSummary: () => void;

  // Computed values
  getCartTotal: () => number;
  getCartCount: () => number;
  getValidItems: () => CartItem[];
  hasStockIssues: () => boolean;
}

const hasCompleteVariantInfo = (item: CartItem): boolean => {
  if (!item.product.hasVariants) return true; // Regular product
  if (!item.variant) return false; // Variant product but no variant data
  if (!item.variant.attributes) return false; // No attributes
  return Object.keys(item.variant.attributes).length > 0; // Has attributes
};

const normalizeAttributes = (attributes: any): Record<string, string> => {
  if (!attributes) return {};

  if (attributes instanceof Map) {
    return Object.fromEntries(attributes);
  }

  if (typeof attributes === "object") {
    return attributes;
  }

  return {};
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      savedForLater: [],
      isLoading: false,
      cartSummary: {
        subtotal: 0,
        tax: 0,
        shipping: 0,
        total: 0,
        savings: 0,
      },

      fetchCart: async () => {
        const user = useAuthStore.getState().user;
        if (!user) {
          return;
        }

        set({ isLoading: true });
        try {
          const { data } = await api.get("/cart");
          if (data.cart) {
            set({
              items: data.cart.items || [],
              savedForLater: data.cart.savedForLater || [],
            });
            get().updateCartSummary();
          }
        } catch (error: any) {
          if (error.response?.status !== 401) {
            console.error("Failed to fetch cart:", error);
          }
        } finally {
          set({ isLoading: false });
        }
      },

      addToCart: async (productId, quantity, variant) => {
        set({ isLoading: true });
        try {
          // Normalize variant attributes before sending
          const normalizedVariant = variant
            ? {
                ...variant,
                attributes: normalizeAttributes(variant.attributes),
              }
            : null;

          console.log("Adding to cart:", {
            productId,
            quantity,
            variant: normalizedVariant,
          });

          const { data } = await api.post("/cart/add", {
            productId,
            quantity,
            variant: normalizedVariant,
          });

          set({ items: data.cart.items });
          get().updateCartSummary();
          toast.success("Added to cart");
        } catch (error: any) {
          console.error("Add to cart error:", error.response?.data || error);
          const message =
            error.response?.data?.message || "Failed to add to cart";
          toast.error(message);
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      updateCartSummary: () => {
        const items = get().items;

        const subtotal = items.reduce((sum, item) => {
          // Use effective price for variants, otherwise use product price
          const price =
            item.effectivePrice || item.variant?.price || item.product.price;
          return sum + price * item.quantity;
        }, 0);

        const savings = items.reduce((sum, item) => {
          const comparePrice =
            item.effectiveComparePrice ||
            item.variant?.comparePrice ||
            item.product.comparePrice ||
            0;
          const price =
            item.effectivePrice || item.variant?.price || item.product.price;

          if (comparePrice > price) {
            return sum + (comparePrice - price) * item.quantity;
          }
          return sum;
        }, 0);

        const taxRate = 0.18;
        const tax = subtotal * taxRate;
        const shipping = subtotal > 500 ? 0 : 50;
        const total = subtotal + tax + shipping;

        set({
          cartSummary: {
            subtotal,
            tax,
            shipping,
            total,
            savings,
          },
        });
      },

      refreshStockStatus: async () => {
        const items = get().items;
        if (items.length === 0) return;

        const stockChecks = items.map(async (item) => {
          try {
            // Check if this is a variant product with complete variant info
            const isVariantProduct = item.product.hasVariants;
            const hasValidVariantInfo = hasCompleteVariantInfo(item);

            if (isVariantProduct && !hasValidVariantInfo) {
              console.warn("Cart item missing variant info:", {
                productId: item.product._id,
                productName: item.product.name,
                hasVariants: item.product.hasVariants,
                variant: item.variant,
              });

              // Mark as invalid
              get().updateItemStockInfo(item.product._id, {
                totalStock: 0,
                isValid: false,
                message: "Incomplete variant selection",
                canPurchase: false,
              });
              return;
            }

            if (isVariantProduct && item.variant?.attributes) {
              // Check variant stock
              const { data } = await api.post("/products/check-variant-stock", {
                productId: item.product._id,
                variantAttributes: item.variant.attributes,
                quantity: item.quantity,
              });

              get().updateItemStockInfo(item.product._id, {
                totalStock: data.availableStock,
                isValid: data.isValid,
                message: data.message,
                canPurchase: data.canPurchase,
              });
            } else {
              // Check regular stock
              const { data } = await api.post("/cart/check-stock", {
                productId: item.product._id,
                quantity: item.quantity,
              });

              get().updateItemStockInfo(item.product._id, {
                totalStock: data.availableStock,
                isValid: data.isValid,
                message: data.message,
                canPurchase: data.canPurchase,
              });
            }
          } catch (error: any) {
            console.error("Failed to check stock for item:", error);
            // Don't throw - just mark item as problematic
          }
        });

        await Promise.all(stockChecks);
      },

      checkVariantStock: async (productId, variantAttributes, quantity) => {
        try {
          // ✅ Add validation
          if (
            !variantAttributes ||
            Object.keys(variantAttributes).length === 0
          ) {
            console.warn(
              "checkVariantStock called without attributes for",
              productId
            );
            return null;
          }

          const { data } = await api.post("/products/check-variant-stock", {
            productId,
            variantAttributes,
            quantity,
          });
          return data;
        } catch (error) {
          console.error("Failed to check variant stock:", error);
          return null;
        }
      },

      updateQuantity: async (itemId, quantity) => {
        if (quantity === 0) {
          get().removeFromCart(itemId);
          return;
        }

        // Optimistic update
        set((state) => ({
          items: state.items.map((item) =>
            item._id === itemId ? { ...item, quantity } : item
          ),
        }));

        try {
          const item = get().items.find((i) => i._id === itemId);
          if (!item) return;

          const { data } = await api.put(`/cart/items/${itemId}`, {
            quantity,
            productId: item.product._id,
          });

          set({ items: data.cart.items });
        } catch (error: any) {
          // Revert optimistic update
          await get().fetchCart();

          const message =
            error.response?.data?.message || "Failed to update quantity";
          toast.error(message);
        }
      },

      removeFromCart: async (itemId) => {
        try {
          const { data } = await api.delete(`/cart/items/${itemId}`);
          set({ items: data.cart.items });
          toast.success("Item removed from cart");
        } catch (error) {
          toast.error("Failed to remove item");
        }
      },

      saveForLater: async (itemId) => {
        try {
          const { data } = await api.post(`/cart/save-for-later/${itemId}`);
          set({
            items: data.cart.items,
            savedForLater: data.cart.savedForLater,
          });
          toast.success("Saved for later");
        } catch (error) {
          toast.error("Failed to save for later");
        }
      },

      moveToCart: async (itemId) => {
        try {
          const { data } = await api.post(`/cart/move-to-cart/${itemId}`);
          set({
            items: data.cart.items,
            savedForLater: data.cart.savedForLater,
          });
          toast.success("Moved to cart");
        } catch (error: any) {
          toast.error(
            error.response?.data?.message || "Failed to move to cart"
          );
        }
      },

      clearCart: async () => {
        try {
          await api.delete("/cart/clear");
          set({ items: [], savedForLater: [] });
          toast.success("Cart cleared");
        } catch (error) {
          console.error("Failed to clear cart:", error);
        }
      },

      checkStockForItem: async (productId, quantity) => {
        try {
          const { data } = await api.post("/cart/check-stock", {
            productId,
            quantity,
          });
          return data;
        } catch (error) {
          console.error("Failed to check stock:", error);
          return null;
        }
      },

      // frontend/store/cart.store.ts

      updateItemStockInfo: (productId, stockInfo) => {
        set((state) => ({
          items: state.items.map((item) => {
            if (item.product._id === productId) {
              return {
                ...item,
                stockInfo: {
                  ...item.stockInfo,
                  ...stockInfo,
                } as CartItem["stockInfo"],
              } as CartItem;
            }
            return item;
          }),
        }));
      },

      syncCartAfterAuth: async () => {
        await get().fetchCart();
      },

      getCartTotal: () => {
        return get().cartSummary.total;
      },

      getCartCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },

      getValidItems: () => {
        return get().items.filter(
          (item) => !item.stockInfo || item.stockInfo.canPurchase !== false
        );
      },

      hasStockIssues: () => {
        return get().items.some(
          (item) => item.stockInfo && !item.stockInfo.canPurchase
        );
      },
    }),
    {
      name: "cart-store",
      partialize: (state) => ({
        items: [],
        savedForLater: [],
      }),
    }
  )
);

// Additional hooks for cart functionality
export const useCartStockValidation = () => {
  const items = useCartStore((state) => state.items);
  const refreshStockStatus = useCartStore((state) => state.refreshStockStatus);
  const hasStockIssues = useCartStore((state) => state.hasStockIssues);

  const invalidItems = items.filter(
    (item) => item.stockInfo && !item.stockInfo.canPurchase
  );

  return {
    hasStockIssues: hasStockIssues(),
    invalidItems,
    refreshStockStatus,
  };
};

export const useCartSummary = () => {
  const cartSummary = useCartStore((state) => state.cartSummary);
  const items = useCartStore((state) => state.items);
  const hasStockIssues = useCartStore((state) => state.hasStockIssues);

  const canCheckout = items.length > 0 && !hasStockIssues();

  return {
    summary: cartSummary,
    canCheckout,
  };
};