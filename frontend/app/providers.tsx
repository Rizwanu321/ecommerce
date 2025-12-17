"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ThemeProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useCartStore } from "@/store/cart.store";
import { CartInitializer } from "@/components/app/cart-initializer";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: (failureCount, error: any) => {
              // Don't retry on 401 errors
              if (error?.response?.status === 401) {
                return false;
              }
              return failureCount < 3;
            },
          },
        },
      })
  );

  // Initialize auth and cart on mount
  useEffect(() => {
    const initialize = async () => {
      const authStore = useAuthStore.getState();
      const cartStore = useCartStore.getState();

      // Check auth status
      const token = authStore.token;
      if (token) {
        try {
          await authStore.checkAuth();
          // If authenticated, fetch server cart
          await cartStore.fetchCart();
        } catch (error) {
          console.log("Auth check failed, user might be logged out");
        }
      } else {
        // For guest users, just update cart summary
        cartStore.updateCartSummary();
      }

      // Refresh stock for any existing items
      if (cartStore.items.length > 0) {
        await cartStore.refreshStockStatus();
      }
    };

    initialize();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        {children}
        <CartInitializer />
        <Toaster position="top-center" />
        <ReactQueryDevtools initialIsOpen={false} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
