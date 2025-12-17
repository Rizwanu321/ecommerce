// frontend/app/cart/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useCartStore } from "@/store/cart.store";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion } from "framer-motion";
import {
  ShoppingCart,
  ArrowLeft,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { CartItems } from "./components/cart-items";
import { CartSummary } from "./components/cart-summary";
import { SavedItems } from "./components/saved-items";
import { RecommendedProducts } from "./components/recommended-products";
import toast from "react-hot-toast";
import { useStockUpdates } from "@/hooks/useStockUpdates";
import { Skeleton } from "@/components/ui/skeleton";

export default function CartPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    items,
    isLoading,
    getCartCount,
    fetchCart,
    clearCart,
    hasStockIssues,
  } = useCartStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Subscribe to stock updates for cart items
  const productIds = items.map((item) => item.product._id);
  const { isConnected } = useStockUpdates(productIds);

  useEffect(() => {
    if (user) {
      fetchCart();
    }
  }, [user]);

  const handleProceedToCheckout = () => {
    if (!user) {
      router.push("/login?redirect=/checkout");
      return;
    }

    if (hasStockIssues()) {
      toast.error("Please resolve stock issues before checkout");
      return;
    }

    router.push("/checkout");
  };

  const handleRefreshStock = async () => {
    setIsRefreshing(true);
    try {
      await fetchCart();
      toast.success("Cart updated");
    } catch (error) {
      toast.error("Failed to refresh cart");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleClearCart = async () => {
    if (confirm("Are you sure you want to clear your cart?")) {
      await clearCart();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="container mx-auto px-4 py-6 lg:py-10">
          <div className="max-w-7xl mx-auto">
            <CartPageSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="container mx-auto px-4 py-6 lg:py-10">
          <div className="max-w-7xl mx-auto">
            <EmptyCartState />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/shop">
                <Button variant="ghost" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Continue Shopping
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-primary" />
                <h1 className="text-xl font-semibold">
                  Your Cart ({getCartCount()})
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <div
                  className={`w-2 h-2 rounded-full ${
                    isConnected ? "bg-green-500" : "bg-gray-300"
                  }`}
                />
                <span>{isConnected ? "Live updates" : "Offline"}</span>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefreshStock}
                disabled={isRefreshing}
                className="gap-2"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>

              {items.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearCart}
                  className="text-red-600"
                >
                  Clear Cart
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stock Issues Alert */}
      {hasStockIssues() && (
        <div className="bg-amber-50 dark:bg-amber-950/20 border-b">
          <div className="container mx-auto px-4 py-3">
            <Alert className="border-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription>
                Some items in your cart have stock issues. Please review before
                checkout.
              </AlertDescription>
            </Alert>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 lg:py-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border"
              >
                <CartItems />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border"
              >
                <SavedItems />
              </motion.div>
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border"
                >
                  <CartSummary onCheckout={handleProceedToCheckout} />
                </motion.div>
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-12"
          >
            <RecommendedProducts />
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// Empty Cart Component
function EmptyCartState() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border p-8 lg:p-12"
    >
      <div className="text-center space-y-6">
        <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
          <ShoppingCart className="h-12 w-12 text-gray-400" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Your cart is empty
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            Looks like you haven't added anything to your cart yet. Start
            shopping to fill it up!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link href="/shop">
            <Button size="lg" className="gap-2 w-full sm:w-auto">
              <ShoppingCart className="h-4 w-4" />
              Start Shopping
            </Button>
          </Link>
          <Link href="/categories">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Browse Categories
            </Button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

// Loading Skeleton Component
function CartPageSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border p-6">
          <Skeleton className="h-6 w-32 mb-4" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-20 w-20 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-8 w-24" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="lg:col-span-1">
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border p-6">
          <Skeleton className="h-6 w-24 mb-4" />
          <div className="space-y-3">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-12" />
            </div>
            <Skeleton className="h-px w-full" />
            <div className="flex justify-between">
              <Skeleton className="h-5 w-12" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-12 w-full mt-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
