// frontend/store/wishlist.store.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import { useAuthStore } from "./auth.store";

interface WishlistItem {
  _id: string;
  name: string;
  price: number;
  comparePrice?: number;
  images: string[];
  stock: number;
}

interface WishlistState {
  items: WishlistItem[];
  isLoading: boolean;
  fetchWishlist: () => Promise<void>;
  addToWishlist: (product: WishlistItem) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,

      fetchWishlist: async () => {
        const user = useAuthStore.getState().user;
        if (!user) return;

        set({ isLoading: true });
        try {
          const { data } = await api.get("/wishlist");
          set({ items: data.items || [] });
        } catch (error) {
          console.error("Failed to fetch wishlist:", error);
        } finally {
          set({ isLoading: false });
        }
      },

      addToWishlist: async (product) => {
        const user = useAuthStore.getState().user;

        if (!user) {
          // Add to local wishlist
          set((state) => ({
            items: [...state.items, product],
          }));
          toast.success("Added to wishlist");
          return;
        }

        try {
          await api.post(`/wishlist/add/${product._id}`);
          set((state) => ({
            items: [...state.items, product],
          }));
          toast.success("Added to wishlist");
        } catch (error) {
          toast.error("Failed to add to wishlist");
        }
      },

      removeFromWishlist: async (productId) => {
        const user = useAuthStore.getState().user;

        if (!user) {
          // Remove from local wishlist
          set((state) => ({
            items: state.items.filter((item) => item._id !== productId),
          }));
          toast.success("Removed from wishlist");
          return;
        }

        try {
          await api.delete(`/wishlist/remove/${productId}`);
          set((state) => ({
            items: state.items.filter((item) => item._id !== productId),
          }));
          toast.success("Removed from wishlist");
        } catch (error) {
          toast.error("Failed to remove from wishlist");
        }
      },

      isInWishlist: (productId) => {
        return get().items.some((item) => item._id === productId);
      },

      clearWishlist: () => {
        set({ items: [] });
      },
    }),
    {
      name: "wishlist-store",
    }
  )
);
