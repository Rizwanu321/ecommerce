// frontend/store/auth.store.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import { useCartStore } from "./cart.store";
import Cookies from "js-cookie";

interface User {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  avatar?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  setAuth: (user: User, token: string) => void;
  setInitialized: (initialized: boolean) => void; // Add this method
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; user: User }>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      isInitialized: false,

      setAuth: (user, token) => {
        set({ user, token });
        // Set cookie for middleware
        Cookies.set("auth-token", token, {
          expires: 7, // 7 days
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        });
      },

      setInitialized: (initialized) => {
        set({ isInitialized: initialized });
      },

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post("/auth/login", { email, password });

          // Use setAuth to properly set token and cookie
          get().setAuth(data.user, data.token);

          // Sync local cart with server cart after login
          const cartStore = useCartStore.getState();
          await cartStore.syncCartAfterAuth();

          toast.success("Logged in successfully");
          return data;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Login failed");
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post("/auth/register", {
            name,
            email,
            password,
          });

          // Use setAuth to properly set token and cookie
          get().setAuth(data.user, data.token);

          // Sync local cart with server cart after registration
          const cartStore = useCartStore.getState();
          await cartStore.syncCartAfterAuth();

          toast.success("Registered successfully");
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Registration failed");
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      logout: async () => {
        try {
          await api.post("/auth/logout");
        } catch (error) {
          console.error("Logout error:", error);
        } finally {
          // Always clear local state even if server logout fails
          set({ user: null, token: null });
          Cookies.remove("auth-token");
          useCartStore.getState().clearCart();
          toast.success("Logged out successfully");
        }
      },

      updateProfile: async (data) => {
        set({ isLoading: true });
        try {
          const { data: response } = await api.put("/users/profile", data);
          set({ user: response.user });
          toast.success("Profile updated successfully");
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Update failed");
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      checkAuth: async () => {
        // Prevent multiple simultaneous auth checks
        if (get().isLoading) return;

        set({ isLoading: true });
        const token = get().token || Cookies.get("auth-token");

        if (!token) {
          set({
            user: null,
            token: null,
            isInitialized: true,
            isLoading: false,
          });
          return;
        }

        try {
          // If we have a token but it's not in state, set it
          if (token && !get().token) {
            set({ token });
          }

          const { data } = await api.get("/auth/me");
          set({ user: data.user, isInitialized: true });

          // Ensure cookie is synced
          Cookies.set("auth-token", token, {
            expires: 7,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
          });

          // Fetch cart after successful auth check
          await useCartStore.getState().fetchCart();
        } catch (error: any) {
          if (error.response?.status === 401) {
            // Only clear auth if we get a 401
            set({ user: null, token: null });
            Cookies.remove("auth-token");
          }
          // Don't log 401 errors
          if (error.response?.status !== 401) {
            console.error("Auth check failed:", error);
          }
        } finally {
          set({ isInitialized: true, isLoading: false });
        }
      },
    }),
    {
      name: "auth-store",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
      }),
    }
  )
);

// Initialize auth check after store creation
// Use setTimeout to break circular dependency with api.ts
if (typeof window !== "undefined") {
  setTimeout(() => {
    // Check for existing auth on page load
    const token = useAuthStore.getState().token || Cookies.get("auth-token");
    if (token) {
      useAuthStore.getState().checkAuth();
    } else {
      useAuthStore.getState().setInitialized(true);
    }
  }, 0);
}
