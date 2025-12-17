"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { PriceDisplay } from "@/components/ui/price-display";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import {
  Trash2,
  Heart,
  Minus,
  Plus,
  AlertCircle,
  TrendingDown,
  Zap,
  RefreshCw,
  Package,
  AlertTriangle,
  Clock,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { useDebouncedCallback } from "use-debounce";

// Cache for stock information
const stockCache = new Map<string, { data: StockInfo; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 seconds

interface StockInfo {
  availableStock: number | null;
  totalStock: number | null;
  reservedStock: number;
  isValid: boolean;
  message?: string;
  canIncrease?: boolean;
  canDecrease?: boolean;
  availableForUser?: number | null;
}

interface CartItemProduct {
  _id: string;
  name: string;
  price: number;
  comparePrice?: number;
  images: string[];
  stock?: number | null;
  category?: string;
  hasVariants?: boolean;
  stockValidation?: {
    isValid: boolean;
    message?: string;
    availableStock?: number | null;
  };
}

interface CartItemVariant {
  variantId?: string;
  attributes?: Record<string, string>;
  sku?: string;
  price?: number;
  comparePrice?: number;
  // Legacy fields for backwards compatibility
  size?: string;
  color?: string;
  variant?: string;
}

interface CartItemProps {
  item: {
    _id: string;
    product: CartItemProduct;
    quantity: number;
    variant?: CartItemVariant;
    effectivePrice?: number;
    effectiveComparePrice?: number;
    stockInfo?: {
      hasStock?: boolean; // ✅ Added hasStock flag
      totalStock: number | null;
      isValid: boolean;
      message?: string;
      canPurchase?: boolean;
      isVariantBased?: boolean;
    };
  };
}

export function CartItem({ item }: CartItemProps) {
  const { updateQuantity, removeFromCart, saveForLater } = useCartStore();
  const { formatPrice, settings } = useStoreSettings();

  // State
  const [localQuantity, setLocalQuantity] = useState(item.quantity);
  const [pendingQuantity, setPendingQuantity] = useState<number | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [stockInfo, setStockInfo] = useState<StockInfo | null>(null);
  const [hasStockMismatch, setHasStockMismatch] = useState(false);

  // Refs
  const updateTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const lastValidQuantityRef = useRef(item.quantity);
  const isInitialMount = useRef(true);
  const abortControllerRef = useRef<AbortController | undefined>(undefined);

  // Get cached stock info
  const getCachedStockInfo = useCallback(() => {
    const cached = stockCache.get(item.product._id);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }, [item.product._id]);

  // Set cached stock info
  const setCachedStockInfo = useCallback(
    (data: StockInfo) => {
      stockCache.set(item.product._id, { data, timestamp: Date.now() });
    },
    [item.product._id]
  );

  // Check stock availability (optimized)
  const checkStockAvailability = useCallback(
    async (
      quantityToCheck: number,
      silent = false
    ): Promise<StockInfo | null> => {
      try {
        // Check cache first
        const cached = getCachedStockInfo();
        if (cached && silent) {
          return cached;
        }

        // Cancel any pending requests
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();

        // 🔥 Enhanced unified stock check endpoint - supports both regular and variant products
        const isVariantProduct = item.product?.hasVariants || item.variant?.attributes;
        
        const requestBody: any = {
          productId: item.product._id,
          quantity: quantityToCheck,
        };

        // Add variant attributes if this is a variant product
        if (isVariantProduct && item.variant?.attributes) {
          requestBody.variantAttributes = item.variant.attributes;
        }

        // Add action for non-variant products (for better logging/analytics)
        if (!isVariantProduct) {
          requestBody.action =
            quantityToCheck > lastValidQuantityRef.current
              ? "increase"
              : "check";
        }

        const { data } = await api.post(
          "/cart/check-stock", // ✅ Unified endpoint handles both types
          requestBody,
          {
            signal: abortControllerRef.current.signal,
          }
        );

        const stockData: StockInfo = {
          availableStock: data.availableStock ?? null,
          totalStock: data.totalStock ?? null,
          reservedStock: data.reservedStock || 0,
          isValid: data.isValid,
          message: data.message,
          canIncrease: data.canIncrease ?? true,
          canDecrease: data.canDecrease ?? true,
          availableForUser: data.availableForUser ?? data.availableStock,
        };

        setCachedStockInfo(stockData);
        setStockInfo(stockData);

        // Check for stock issues
        if (
          data.availableStock !== null &&
          quantityToCheck > data.availableStock
        ) {
          setHasStockMismatch(true);
        } else {
          setHasStockMismatch(false);
        }

        return stockData;
      } catch (error: any) {
        if (error.name === "AbortError") {
          return null;
        }
        if (!silent) {
          console.error("Failed to check stock:", error);
        }
        return null;
      }
    },
    [item.product._id, getCachedStockInfo, setCachedStockInfo]
  );

  // Debounced stock check
  const debouncedStockCheck = useDebouncedCallback((quantity: number) => {
    checkStockAvailability(quantity, true);
  }, 1000);

  // Optimized quantity change handler
  const handleQuantityChange = useCallback(
    async (newQuantity: number) => {
      if (newQuantity < 1 || newQuantity > 99) return;
      if (newQuantity === localQuantity) return;

      // Clear any pending updates
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }

      // Optimistic update
      const previousQuantity = localQuantity;
      setLocalQuantity(newQuantity);
      setPendingQuantity(newQuantity);

      // For decrease, update immediately without stock check
      if (newQuantity < previousQuantity) {
        try {
          await updateQuantity(item._id, newQuantity);
          lastValidQuantityRef.current = newQuantity;
          setPendingQuantity(null);

          // Background stock check
          debouncedStockCheck(newQuantity);
        } catch (error) {
          setLocalQuantity(previousQuantity);
          setPendingQuantity(null);
          toast.error("Failed to update quantity");
        }
        return;
      }

      // For increase, check cached stock first
      const cachedStock = getCachedStockInfo();
      if (cachedStock) {
        const availableForUser =
          cachedStock.availableForUser ?? cachedStock.availableStock;
        const additionalNeeded = newQuantity - previousQuantity;

        if (availableForUser !== null && additionalNeeded > availableForUser) {
          // Revert optimistic update immediately
          setLocalQuantity(previousQuantity);
          setPendingQuantity(null);
          toast.error(`Only ${availableForUser} more available`);
          return;
        }
      }

      // Update with a slight delay to batch multiple clicks
      updateTimeoutRef.current = setTimeout(async () => {
        try {
          // Verify stock before updating
          const stockCheck = await checkStockAvailability(newQuantity);

          if (!stockCheck) {
            // If stock check failed, still try to update
            await updateQuantity(item._id, newQuantity);
            lastValidQuantityRef.current = newQuantity;
            setPendingQuantity(null);
            return;
          }

          const availableForUser =
            stockCheck.availableForUser ?? stockCheck.availableStock;
          const additionalNeeded = newQuantity - previousQuantity;

          if (
            availableForUser === null ||
            additionalNeeded <= availableForUser
          ) {
            // Can fulfill the request
            await updateQuantity(item._id, newQuantity);
            lastValidQuantityRef.current = newQuantity;

            if (
              availableForUser !== null &&
              availableForUser - additionalNeeded <= 3
            ) {
              toast.success(
                `Updated (${
                  availableForUser - additionalNeeded
                } more available)`,
                {
                  duration: 2000,
                }
              );
            }
          } else {
            // Cannot fulfill - adjust to maximum
            const maxPossible = previousQuantity + availableForUser;
            setLocalQuantity(maxPossible);

            if (availableForUser > 0) {
              await updateQuantity(item._id, maxPossible);
              lastValidQuantityRef.current = maxPossible;
              toast.error(
                `Only ${availableForUser} more available - quantity adjusted`
              );
            } else {
              setLocalQuantity(previousQuantity);
              toast.error("No more stock available");
            }
          }
        } catch (error: any) {
          setLocalQuantity(previousQuantity);
          if (error.response?.data?.message) {
            toast.error(error.response.data.message);
          } else {
            toast.error("Failed to update quantity");
          }
        } finally {
          setPendingQuantity(null);
        }
      }, 200); // 200ms debounce for rapid clicks
    },
    [
      localQuantity,
      item._id,
      updateQuantity,
      checkStockAvailability,
      getCachedStockInfo,
      debouncedStockCheck,
    ]
  );

  // Quick increment/decrement handlers
  const handleIncrement = useCallback(() => {
    handleQuantityChange(localQuantity + 1);
  }, [localQuantity, handleQuantityChange]);

  const handleDecrement = useCallback(() => {
    handleQuantityChange(localQuantity - 1);
  }, [localQuantity, handleQuantityChange]);

  // Remove handler
  const handleRemove = async () => {
    setIsRemoving(true);
    try {
      await removeFromCart(item._id);
      toast.success("Item removed from cart");
    } catch (error) {
      toast.error("Failed to remove item");
      setIsRemoving(false);
    }
  };

  // Save for later handler
  const handleSaveForLater = async () => {
    try {
      await saveForLater(item._id);
      toast.success("Item saved for later");
    } catch (error) {
      toast.error("Failed to save for later");
    }
  };

  // Initial stock check
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      // Check if we have valid cache first
      const cached = getCachedStockInfo();
      if (cached) {
        setStockInfo(cached);
      } else {
        checkStockAvailability(item.quantity, true);
      }
    }
  }, []);

  // Sync with external changes
  useEffect(() => {
    if (item.quantity !== lastValidQuantityRef.current && !pendingQuantity) {
      setLocalQuantity(item.quantity);
      lastValidQuantityRef.current = item.quantity;
    }
  }, [item.quantity, pendingQuantity]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // ✅ Fixed: Use stockInfo.hasStock flag instead of product.stock field
  const hasStockTracking = item.stockInfo?.hasStock === true;

  // Memoized calculations (continued)
  const remainingStock = useMemo(() => {
    if (!stockInfo) return null;
    if (
      stockInfo.availableForUser !== null &&
      stockInfo.availableForUser !== undefined
    ) {
      return stockInfo.availableForUser;
    }
    if (stockInfo.availableStock !== null) {
      return Math.max(0, stockInfo.availableStock - localQuantity);
    }
    return null;
  }, [stockInfo, localQuantity]);

  const canDecrease = localQuantity > 1 && !pendingQuantity;
  const canIncrease = useMemo(() => {
    if (pendingQuantity) return false;
    
    // ✅ If stock management disabled, allow up to 99
    if (!hasStockTracking || remainingStock === null) return localQuantity < 99;
    
    // ✅ If stock management enabled, check against actual stock
    // remainingStock is how many MORE can be added
    return remainingStock > 0;
  }, [pendingQuantity, hasStockTracking, remainingStock, localQuantity]);

  const stockStatus = useMemo(() => {
    if (!hasStockTracking || remainingStock === null) {
      return { type: "normal" as const, message: null };
    }

    if (item.product.stockValidation && !item.product.stockValidation.isValid) {
      return {
        type: "error" as const,
        message: item.product.stockValidation.message || "Stock issue",
      };
    }

    if (hasStockMismatch) {
      if (stockInfo?.totalStock === 0) {
        return { type: "out" as const, message: "Out of stock" };
      }
      return {
        type: "error" as const,
        message: `Quantity exceeds available stock`,
      };
    }

    if (remainingStock === 0) {
      return {
        type: "warning" as const,
        message: "No more stock available",
      };
    }

    if (remainingStock <= 3) {
      return {
        type: "low" as const,
        message: `Only ${remainingStock} more available`,
      };
    }

    return { type: "normal" as const, message: null };
  }, [
    hasStockTracking,
    remainingStock,
    hasStockMismatch,
    stockInfo,
    item.product.stockValidation,
  ]);

  const hasStockIssue =
    stockStatus.type === "error" || stockStatus.type === "out";
  const isUpdating = pendingQuantity !== null;

  const discount = item.product.comparePrice
    ? Math.round(
        ((item.product.comparePrice - item.product.price) /
          item.product.comparePrice) *
          100
      )
    : 0;

  const getMaxPossibleQuantity = (): number => {
    // ✅ If stock management disabled, max is 99
    if (!hasStockTracking || remainingStock === null) return 99;
    
    // ✅ If stock management enabled, max is current + remaining available
    // But also check stockInfo.totalStock as absolute max
    const calculatedMax = localQuantity + remainingStock;
    
    if (stockInfo?.totalStock !== null && stockInfo?.totalStock !== undefined) {
      return Math.min(calculatedMax, stockInfo.totalStock);
    }
    
    return calculatedMax;
  };

  return (
    <TooltipProvider>
      <motion.div
        layout
        className={cn(
          "p-4 md:p-6 transition-all duration-200 relative group",
          hasStockIssue
            ? "bg-red-50 dark:bg-red-900/10"
            : stockStatus.type === "warning"
            ? "bg-orange-50 dark:bg-orange-900/10"
            : "hover:bg-gray-50 dark:hover:bg-gray-800/50",
          isRemoving && "opacity-50"
        )}
      >
        {/* Stock Mismatch Warning */}
        {hasStockMismatch && (
          <div className="absolute top-2 right-2 z-10">
            <Tooltip>
              <TooltipTrigger>
                <div className="p-1.5 bg-orange-500 text-white rounded-full animate-pulse">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">
                  Stock has changed since you added this item
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4">
          {/* Product Image */}
          <Link
            href={`/products/${item.product._id}`}
            className="flex-shrink-0 mx-auto sm:mx-0"
          >
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 group overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
              <Image
                src={item.product.images[0]}
                alt={item.product.name}
                fill
                className="object-cover group-hover:scale-110 transition-transform duration-300"
                sizes="(max-width: 640px) 112px, (max-width: 768px) 128px, 144px"
              />

              {/* Stock Status Badges */}
              <div className="absolute top-2 left-2 flex flex-col gap-1">
                {stockStatus.type === "low" && (
                  <Badge
                    variant="secondary"
                    className="text-[10px] sm:text-xs px-1.5 py-0.5 backdrop-blur-sm bg-orange-500/90 text-white"
                  >
                    <Zap className="w-3 h-3 mr-1" />
                    Low Stock
                  </Badge>
                )}
                {stockStatus.type === "warning" && (
                  <Badge
                    variant="secondary"
                    className="text-[10px] sm:text-xs px-1.5 py-0.5 backdrop-blur-sm bg-amber-600/90 text-white"
                  >
                    <AlertCircle className="w-3 h-3 mr-1" />
                    Max Stock
                  </Badge>
                )}
                {stockStatus.type === "out" && (
                  <Badge
                    variant="destructive"
                    className="text-[10px] sm:text-xs px-1.5 py-0.5 backdrop-blur-sm"
                  >
                    <Package className="w-3 h-3 mr-1" />
                    Out of Stock
                  </Badge>
                )}
                {stockStatus.type === "error" && (
                  <Badge
                    variant="destructive"
                    className="text-[10px] sm:text-xs px-1.5 py-0.5 backdrop-blur-sm"
                  >
                    <AlertCircle className="w-3 h-3 mr-1" />
                    Stock Issue
                  </Badge>
                )}
                {discount > 0 && (
                  <Badge
                    variant="secondary"
                    className="text-[10px] sm:text-xs px-1.5 py-0.5 backdrop-blur-sm bg-red-500/90 text-white"
                  >
                    <TrendingDown className="w-3 h-3 mr-1" />
                    {discount}% OFF
                  </Badge>
                )}
              </div>

              {/* Update indicator */}
              {isUpdating && (
                <div className="absolute inset-0 bg-white/50 dark:bg-black/50 flex items-center justify-center">
                  <RefreshCw className="h-5 w-5 animate-spin text-primary" />
                </div>
              )}
            </div>
          </Link>

          {/* Product Details */}
          <div className="flex-1 space-y-3">
            <div>
              <Link href={`/products/${item.product._id}`}>
                <h3 className="font-semibold text-sm sm:text-base lg:text-lg hover:text-primary transition-colors line-clamp-2">
                  {item.product.name}
                </h3>
              </Link>

              {/* Variants - Display all variant attributes */}
              {item.variant && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {/* Display variant attributes if available */}
                  {item.variant.attributes && Object.entries(item.variant.attributes).map(
                    ([key, value]) => (
                      <Badge
                        key={key}
                        variant="outline"
                        className="text-[10px] sm:text-xs px-2 py-0.5 border-primary/30 bg-primary/5"
                      >
                        <span className="capitalize text-gray-600 dark:text-gray-400">{key}:</span>
                        <span className="ml-1 font-semibold">{value as string}</span>
                      </Badge>
                    )
                  )}
                  
                  {/* Fallback to legacy variant fields if no attributes */}
                  {!item.variant.attributes && (
                    <>
                      {item.variant.size && (
                        <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5">
                          Size: {item.variant.size}
                        </Badge>
                      )}
                      {item.variant.color && (
                        <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5">
                          Color: {item.variant.color}
                        </Badge>
                      )}
                      {item.variant.variant && (
                        <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5">
                          {item.variant.variant}
                        </Badge>
                      )}
                    </>
                  )}
                  
                  {/* SKU Badge */}
                  {item.variant.sku && (
                    <Badge variant="secondary" className="text-[10px] sm:text-xs px-2 py-0.5 font-mono">
                      SKU: {item.variant.sku}
                    </Badge>
                  )}
                </div>
              )}

              {/* Stock Warning Message */}
              {stockStatus.message && (
                <div
                  className={cn(
                    "flex items-center gap-1.5 mt-2",
                    stockStatus.type === "error" || stockStatus.type === "out"
                      ? "text-red-600 dark:text-red-400"
                      : stockStatus.type === "warning"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-orange-600 dark:text-orange-400"
                  )}
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span className="text-xs font-medium">
                    {stockStatus.message}
                  </span>
                </div>
              )}

              {/* Available Stock Display */}
              {hasStockTracking && stockInfo && remainingStock !== null && (
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  <span
                    className={cn(
                      remainingStock === 0 &&
                        "text-amber-600 dark:text-amber-400 font-medium"
                    )}
                  >
                    {remainingStock === 0
                      ? `No more available${item.variant?.attributes ? ' (this variant)' : ''}`
                      : `${remainingStock} more can be added${item.variant?.attributes ? ' (this variant)' : ''}`}
                  </span>
                </div>
              )}
            </div>

            {/* Price and Quantity - Mobile Layout */}
            <div className="flex flex-col gap-3 sm:hidden">
              {/* Price for Mobile */}
              <div className="flex items-baseline justify-between">
                <div>
                  <PriceDisplay
                    price={item.product.price * localQuantity}
                    size="lg"
                    showTax={settings?.tax?.displayTaxSeparately}
                    className="font-bold"
                  />
                  {localQuantity > 1 && (
                    <span className="text-xs text-gray-500 block">
                      {formatPrice(item.product.price)} each
                    </span>
                  )}
                </div>
                {item.product.comparePrice && (
                  <span className="text-sm text-gray-500 line-through">
                    {formatPrice(item.product.comparePrice * localQuantity)}
                  </span>
                )}
              </div>

              {/* Quantity and Actions for Mobile */}
              <div className="flex items-center justify-between gap-2">
                {/* Quantity Selector */}
                <div
                  className={cn(
                    "flex items-center rounded-lg p-1",
                    hasStockIssue
                      ? "bg-red-100 dark:bg-red-900/20"
                      : stockStatus.type === "warning"
                      ? "bg-amber-100 dark:bg-amber-900/20"
                      : "bg-gray-100 dark:bg-gray-800"
                  )}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded touch-manipulation"
                    onClick={handleDecrement}
                    disabled={!canDecrease}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>

                  <span
                    className={cn(
                      "w-12 text-center text-sm font-medium select-none",
                      isUpdating && "opacity-50"
                    )}
                  >
                    {localQuantity}
                  </span>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded touch-manipulation"
                    onClick={handleIncrement}
                    disabled={!canIncrease}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>

                {/* Mobile Actions */}
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleSaveForLater}
                    className="h-9 w-9"
                    disabled={isRemoving}
                  >
                    <Heart className="h-4 w-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleRemove}
                    className="h-9 w-9 text-destructive hover:text-destructive"
                    disabled={isRemoving}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Price and Quantity - Desktop Layout */}
            <div className="hidden sm:flex sm:items-end sm:justify-between">
              <div className="flex items-center gap-4">
                {/* Quantity Selector */}
                <div
                  className={cn(
                    "flex items-center rounded-lg p-1",
                    hasStockIssue
                      ? "bg-red-100 dark:bg-red-900/20"
                      : stockStatus.type === "warning"
                      ? "bg-amber-100 dark:bg-amber-900/20"
                      : "bg-gray-100 dark:bg-gray-800"
                  )}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded"
                    onClick={handleDecrement}
                    disabled={!canDecrease}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>

                  <Select
                    value={localQuantity.toString()}
                    onValueChange={(value) => {
                      const newQuantity = parseInt(value);
                      if (!isNaN(newQuantity)) {
                        handleQuantityChange(newQuantity);
                      }
                    }}
                    disabled={isUpdating}
                  >
                    <SelectTrigger className="w-20 h-9 border-0 bg-transparent">
                      <SelectValue>
                        {isUpdating ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin mx-auto" />
                        ) : (
                          localQuantity
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from(
                        { length: Math.min(getMaxPossibleQuantity(), 99) },
                        (_, i) => {
                          const value = i + 1;
                          const isOverLimit =
                            hasStockTracking &&
                            remainingStock !== null &&
                            value > localQuantity + remainingStock;

                          return (
                            <SelectItem
                              key={value}
                              value={value.toString()}
                              disabled={isOverLimit}
                            >
                              {value}
                              {hasStockTracking &&
                                remainingStock !== null &&
                                value === localQuantity + remainingStock && (
                                  <span className="ml-2 text-xs text-muted-foreground">
                                    (Max available)
                                  </span>
                                )}
                            </SelectItem>
                          );
                        }
                      )}
                    </SelectContent>
                  </Select>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded"
                    onClick={handleIncrement}
                    disabled={!canIncrease}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {/* Stock Status Info */}
                <div className="flex items-center gap-2">
                  {hasStockTracking && stockInfo && remainingStock !== null && (
                    <div className="text-xs text-muted-foreground">
                      <span
                        className={cn(
                          remainingStock === 0 &&
                            "text-amber-600 dark:text-amber-400 font-medium"
                        )}
                      >
                        {remainingStock === 0
                          ? "No more available"
                          : `${remainingStock} more available`}
                      </span>
                      {stockInfo.reservedStock > 0 && (
                        <span className="ml-1 text-[10px]">
                          ({stockInfo.reservedStock} reserved by others)
                        </span>
                      )}
                    </div>
                  )}

                  {/* Max quantity indicator */}
                  {remainingStock === 0 && (
                    <Badge variant="secondary" className="text-[10px]">
                      Max qty
                    </Badge>
                  )}
                </div>
              </div>

              {/* Price */}
              <div className="text-right">
                <div className="flex items-baseline gap-3">
                  <PriceDisplay
                    price={item.product.price * localQuantity}
                    size="lg"
                    showTax={settings?.tax?.displayTaxSeparately}
                    className="font-bold"
                  />
                  {item.product.comparePrice && (
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(item.product.comparePrice * localQuantity)}
                    </span>
                  )}
                </div>
                {localQuantity > 1 && (
                  <p className="text-xs text-gray-500 mt-1">
                    {formatPrice(item.product.price)} each
                  </p>
                )}
                {discount > 0 && !hasStockIssue && (
                  <Badge
                    variant="secondary"
                    className="mt-2 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  >
                    <Zap className="h-3 w-3 mr-1" />
                    You save{" "}
                    {formatPrice(
                      (item.product.comparePrice! - item.product.price) *
                        localQuantity
                    )}
                  </Badge>
                )}
              </div>
            </div>

            {/* Actions - Desktop */}
            <div className="hidden sm:flex gap-2 pt-3 border-t">
              {hasStockIssue ? (
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                  <AlertCircle className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    {stockStatus.type === "out"
                      ? "Item is out of stock - Please remove"
                      : "Please adjust quantity to available stock"}
                  </span>
                </div>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSaveForLater}
                    className="text-xs hover:text-primary"
                    disabled={isRemoving}
                  >
                    <Heart className="h-3.5 w-3.5 mr-1.5" />
                    Save for Later
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemove}
                    className="text-xs text-destructive hover:text-destructive"
                    disabled={isRemoving}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Remove
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stock Info Tooltip */}
        {hasStockTracking && stockInfo && (
          <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                  <Info className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-xs">
                <div className="text-xs space-y-1">
                  <p>
                    <span className="font-medium">Total Stock:</span>{" "}
                    {stockInfo.totalStock ?? "Unknown"}
                  </p>
                  <p>
                    <span className="font-medium">Reserved:</span>{" "}
                    {stockInfo.reservedStock}
                  </p>
                  <p>
                    <span className="font-medium">Available:</span>{" "}
                    {stockInfo.availableStock ?? "Unknown"}
                  </p>
                  <p className="text-[10px] text-muted-foreground pt-1">
                    Stock information is updated in real-time
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </motion.div>
    </TooltipProvider>
  );
}
