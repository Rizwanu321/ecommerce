// app/(shop)/cart/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCartStore,
  useCartStockValidation,
  useCartSummary,
} from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";
import { CartItem } from "./components/cart-item";
import { CartSummary } from "./components/cart-summary";
import { SavedItems } from "./components/saved-items";
import { RecommendedProducts } from "./components/recommended-products";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag,
  ArrowLeft,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Package,
  Percent,
  Truck,
  Shield,
  Gift,
  AlertCircle,
  RefreshCcw,
  Trash2,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import toast from "react-hot-toast";

export default function CartPage() {
  const router = useRouter();
  const { items, savedForLater, fetchCart, removeFromCart, isLoading } =
    useCartStore();
  const { user } = useAuthStore();
  const { settings, formatPrice } = useStoreSettings();
  const { hasStockIssues, invalidItems, refreshStockStatus } =
    useCartStockValidation();
  const { summary, canCheckout } = useCartSummary();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showStockAlert, setShowStockAlert] = useState(true);
  const [removingInvalidItems, setRemovingInvalidItems] = useState(false);

  useEffect(() => {
    if (user) {
      fetchCart();
    }
  }, [user, fetchCart]);

  // Auto-refresh stock status every 2 minutes
  useEffect(() => {
    if (items.length > 0 && user) {
      const interval = setInterval(() => {
        refreshStockStatus();
      }, 120000); // 2 minutes

      return () => clearInterval(interval);
    }
  }, [items.length, user, refreshStockStatus]);

  // Show stock issues notification
  useEffect(() => {
    if (hasStockIssues && showStockAlert) {
      setShowStockAlert(true);
    }
  }, [hasStockIssues]);

  const handleRefreshStock = async () => {
    setIsRefreshing(true);
    try {
      await refreshStockStatus();
      toast.success("Stock status refreshed");
    } catch (error) {
      toast.error("Failed to refresh stock status");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRemoveInvalidItems = async () => {
    setRemovingInvalidItems(true);
    try {
      for (const item of invalidItems) {
        await removeFromCart(item._id);
      }
      toast.success(`Removed ${invalidItems.length} item(s) with stock issues`);
      setShowStockAlert(false);
    } catch (error) {
      toast.error("Failed to remove items");
    } finally {
      setRemovingInvalidItems(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">
            Please login to view your cart
          </h2>
          <Link href="/auth/login">
            <Button size="lg">Login to Continue</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0 && savedForLater.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-950 dark:to-gray-900">
      {/* Enhanced Header with Benefits Bar */}
      <div className="bg-white dark:bg-gray-900 border-b sticky top-0 z-10 shadow-sm backdrop-blur-lg bg-opacity-90 dark:bg-opacity-90">
        {/* Benefits Bar */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 dark:from-primary/20 dark:to-primary/10 py-2">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-center gap-4 md:gap-8 text-xs md:text-sm">
              <div className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 md:h-4 md:w-4 text-primary animate-pulse" />
                <span className="font-medium">Free Shipping</span>
              </div>
              <Separator orientation="vertical" className="h-4" />
              <div className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 md:h-4 md:w-4 text-primary" />
                <span className="font-medium">Secure Payment</span>
              </div>
              <Separator
                orientation="vertical"
                className="h-4 hidden sm:block"
              />
              <div className="hidden sm:flex items-center gap-1.5">
                <Percent className="h-3.5 w-3.5 md:h-4 md:w-4 text-primary" />
                <span className="font-medium">Best Prices</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Header */}
        <div className="container mx-auto px-4 py-3 md:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl shadow-inner">
                <ShoppingCart className="h-5 w-5 md:h-6 md:w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Shopping Cart
                </h1>
                <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400">
                  {items.length} {items.length === 1 ? "item" : "items"}
                  {hasStockIssues && (
                    <span className="text-red-600 dark:text-red-400 ml-1">
                      • {invalidItems.length} need attention
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefreshStock}
                disabled={isRefreshing}
                className="text-xs sm:text-sm"
              >
                <RefreshCcw
                  className={cn(
                    "h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5",
                    isRefreshing && "animate-spin"
                  )}
                />
                <span className="hidden sm:inline">Refresh Stock</span>
              </Button>
              <Link href="/products" className="hidden sm:block">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 hover:shadow-md transition-all"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Stock Issues Alert */}
      {hasStockIssues && showStockAlert && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="container mx-auto px-4 mt-4"
        >
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Stock Issues Detected</AlertTitle>
            <AlertDescription className="mt-2">
              <p className="mb-3">
                {invalidItems.length}{" "}
                {invalidItems.length === 1 ? "item" : "items"} in your cart{" "}
                {invalidItems.length === 1 ? "has" : "have"} stock availability
                issues.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRemoveInvalidItems}
                  disabled={removingInvalidItems}
                  className="text-red-700 dark:text-red-300 border-red-300 dark:border-red-700"
                >
                  {removingInvalidItems ? (
                    <>
                      <RefreshCcw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      Removing...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                      Remove Invalid Items
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowStockAlert(false)}
                >
                  Dismiss
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </motion.div>
      )}

      {/* Main Content with Better Grid */}
      <div className="container mx-auto px-4 py-4 md:py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
          {/* Left Column - Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {/* Progress Indicator */}
            <CartProgress />

            {/* Cart Items with Enhanced Design */}
            {items.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-gray-900 rounded-xl md:rounded-2xl shadow-sm border overflow-hidden"
              >
                <div className="p-4 md:p-6 border-b bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-850">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base md:text-lg font-semibold flex items-center gap-2">
                      <Package className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                      Items in Cart
                    </h2>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="text-xs px-2 py-0.5"
                      >
                        {items.length} items
                      </Badge>
                      {hasStockIssues && (
                        <Badge
                          variant="destructive"
                          className="text-xs px-2 py-0.5"
                        >
                          {invalidItems.length} issues
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <AnimatePresence mode="popLayout">
                  {items.map((item, index) => (
                    <motion.div
                      key={item._id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <CartItem item={item} />
                      {index < items.length - 1 && (
                        <Separator className="mx-4 md:mx-6" />
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {/* Saved for Later */}
            {savedForLater.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <SavedItems items={savedForLater} />
              </motion.div>
            )}

            {/* Recommended Products */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <RecommendedProducts />
            </motion.div>
          </div>

          {/* Right Column - Summary */}
          <div className="lg:col-span-4">
            <div className="sticky top-24">
              <CartSummary
                items={items}
                summary={summary}
                canCheckout={canCheckout}
                hasStockIssues={hasStockIssues}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t shadow-lg p-4 z-20">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Total
          </span>
          <span className="text-xl font-bold">
            {summary ? formatPrice(summary.total) : formatPrice(0)}
          </span>
        </div>
        <Button
          className="w-full shadow-lg"
          size="lg"
          onClick={() => router.push("/checkout")}
          disabled={!canCheckout}
        >
          {hasStockIssues ? "Fix Stock Issues" : "Proceed to Checkout"}
        </Button>
      </div>
    </div>
  );
}

function EmptyCart() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center max-w-md mx-auto"
      >
        <div className="relative mb-8">
          <div className="inline-flex items-center justify-center w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700">
            <ShoppingBag className="h-16 w-16 md:h-20 md:w-20 text-gray-400 dark:text-gray-600" />
          </div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="absolute -top-2 -right-2 md:-top-4 md:-right-4 bg-gradient-to-br from-primary to-primary/80 rounded-full p-2 md:p-3 shadow-lg"
          >
            <Sparkles className="h-5 w-5 md:h-6 md:w-6 text-white" />
          </motion.div>
        </div>

        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
          Your cart is empty
        </h1>
        <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mb-8 max-w-sm mx-auto">
          Looks like you haven't added anything to your cart yet. Start shopping
          and discover amazing products!
        </p>

        <div className="space-y-3">
          <Link href="/products" className="block">
            <Button
              size="lg"
              className="w-full sm:w-auto gap-2 shadow-lg hover:shadow-xl transition-all"
            >
              <ShoppingBag className="h-5 w-5" />
              Start Shopping
            </Button>
          </Link>
          <Link href="/products?filter=deals" className="block">
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto gap-2"
            >
              <TrendingUp className="h-5 w-5" />
              View Today's Deals
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

function CartProgress() {
  const { getCartTotal } = useCartStore();
  const { formatPrice, settings } = useStoreSettings();
  const total = getCartTotal();
  const freeShippingThreshold =
    settings?.shipping?.freeShippingThreshold || 500;
  const progress = Math.min((total / freeShippingThreshold) * 100, 100);
  const remaining = Math.max(freeShippingThreshold - total, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-900 rounded-xl md:rounded-2xl p-4 md:p-5 border shadow-sm"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Gift className="h-5 w-5 text-primary" />
          <span className="text-sm md:text-base font-medium">
            {remaining > 0 ? (
              <>
                <span className="hidden sm:inline">
                  Add {formatPrice(remaining)} for FREE shipping!
                </span>
                <span className="sm:hidden">
                  {formatPrice(remaining)} to free shipping
                </span>
              </>
            ) : (
              <span className="text-green-600 dark:text-green-400">
                You've earned FREE shipping! 🎉
              </span>
            )}
          </span>
        </div>
        <Badge
          variant={progress === 100 ? "default" : "secondary"}
          className="text-xs"
        >
          {Math.round(progress)}%
        </Badge>
      </div>

      <div className="space-y-2">
        <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={cn(
              "h-full rounded-full transition-all duration-500",
              progress < 100
                ? "bg-gradient-to-r from-blue-500 to-purple-500"
                : "bg-gradient-to-r from-green-500 to-emerald-500 animate-pulse"
            )}
          />
        </div>

        {progress < 100 && (
          <p className="text-xs text-gray-500 text-center">
            Free shipping at {formatPrice(freeShippingThreshold)}
          </p>
        )}
      </div>
    </motion.div>
  );
}
