// frontend/app/cart/components/cart-items.tsx
"use client";

import { useState } from "react";
import { useCartStore } from "@/store/cart.store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Minus,
  Trash2,
  Heart,
  AlertTriangle,
  Loader2,
  Package,
  Info,
} from "lucide-react";
import toast from "react-hot-toast";
import Image from "next/image";
import Link from "next/link";
import { cn, calculateDiscountPercentage } from "@/lib/utils";
import { useStockUpdates } from "@/hooks/useStockUpdates";
import { PriceDisplay } from "@/components/ui/price-display";
import { Separator } from "@/components/ui/separator";
import { useStoreSettings } from "@/contexts/store-settings-context";

export function CartItems() {
  const { items, updateQuantity, removeFromCart, saveForLater } =
    useCartStore();
  const { formatPrice } = useStoreSettings();
  const [loadingItems, setLoadingItems] = useState<Set<string>>(new Set());

  // Subscribe to stock updates for cart items
  const productIds = items.map((item) => item.product._id);
  useStockUpdates(productIds);

  const handleQuantityChange = async (
    itemId: string, 
    newQuantity: number,
    item?: any // Pass item to validate stock
  ) => {
    if (newQuantity === 0) {
      handleRemoveItem(itemId);
      return;
    }

    // ✅ Client-side validation before API call
    if (item) {
      const stockInfo = item.stockInfo;
      const hasStockMgmt = stockInfo?.hasStock === true;
      
      if (hasStockMgmt) {
        const isVariant = item.product?.hasVariants || item.variant?.attributes;
        let maxStock = stockInfo?.totalStock;
        
        // For variants, get specific variant stock
        if (isVariant && item.variant?.stock !== undefined) {
          maxStock = item.variant.stock;
        }
        
        if (maxStock !== null && maxStock !== undefined && newQuantity > maxStock) {
          toast.error(`Maximum ${maxStock} ${isVariant ? '(this variant) ' : ''}available`);
          return; // Don't proceed with update
        }
      }
    }

    setLoadingItems((prev) => new Set([...prev, itemId]));
    try {
      await updateQuantity(itemId, newQuantity);
    } catch (error: any) {
      // Show error from backend
      toast.error(error.response?.data?.message || "Failed to update quantity");
    } finally {
      setLoadingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setLoadingItems((prev) => new Set([...prev, itemId]));
    try {
      await removeFromCart(itemId);
    } finally {
      setLoadingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleSaveForLater = async (itemId: string) => {
    setLoadingItems((prev) => new Set([...prev, itemId]));
    try {
      await saveForLater(itemId);
    } finally {
      setLoadingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  if (items.length === 0) {
    return (
      <div className="p-6 text-center">
        <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600 dark:text-gray-400">No items in cart</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-800">
      <div className="p-6 pb-4 bg-gradient-to-r from-gray-50 to-white dark:from-gray-900 dark:to-gray-900/50">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Shopping Cart ({items.length} {items.length === 1 ? "item" : "items"})
          </h2>
          <Badge variant="secondary" className="text-xs px-3 py-1">
            {items.reduce((sum, item) => sum + item.quantity, 0)} total items
          </Badge>
        </div>
      </div>

      <div className="p-6 pt-4">
        <AnimatePresence mode="popLayout">
          <div className="space-y-4">
            {items.map((item, index) => (
              <motion.div
                key={item._id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  "group relative",
                  loadingItems.has(item._id) && "opacity-50 pointer-events-none"
                )}
              >
                <CartItemCard
                  item={item}
                  onQuantityChange={(itemId, qty) => handleQuantityChange(itemId, qty, item)}
                  onRemove={handleRemoveItem}
                  onSaveForLater={handleSaveForLater}
                  isLoading={loadingItems.has(item._id)}
                  formatPrice={formatPrice}
                />
                {index < items.length - 1 && (
                  <Separator className="mt-4" />
                )}
              </motion.div>
            ))}
          </div>
        </AnimatePresence>
      </div>
    </div>
  );
}

interface CartItemCardProps {
  item: any;
  onQuantityChange: (itemId: string, quantity: number) => void;
  onRemove: (itemId: string) => void;
  onSaveForLater: (itemId: string) => void;
  isLoading: boolean;
  formatPrice: (price: number) => string;
}

function CartItemCard({
  item,
  onQuantityChange,
  onRemove,
  onSaveForLater,
  isLoading,
  formatPrice,
}: CartItemCardProps) {
  // Get effective price considering variants and effectivePrice from API
  const effectivePrice = item.effectivePrice || item.variant?.price || item.product.price;
  const effectiveComparePrice =
    item.effectiveComparePrice || item.variant?.comparePrice || item.product.comparePrice;

  // ✅ Professional Stock Management Logic - Check hasStock flag from backend
  const stockInfo = item.stockInfo;
  const productHasStockManagement = stockInfo?.hasStock === true;
  const isVariantProduct = item.product?.hasVariants || item.variant?.attributes;
  
  // 🔥 For variant products, get the specific variant's stock
  const getVariantStock = () => {
    if (!isVariantProduct || !item.variant) {
      // Non-variant product - use total stock
      return stockInfo?.totalStock;
    }
    
    // Variant product - check if we have variant-specific stock
    // The stockInfo.totalStock for variants should already be the variant's stock from backend
    // But we can also check item.variant.stock if it exists
    const variantSpecificStock = item.variant.stock;
    
    if (variantSpecificStock !== undefined && variantSpecificStock !== null) {
      return variantSpecificStock;
    }
    
    // Fallback to stockInfo which should already be variant-specific from backend
    return stockInfo?.availableStock ?? stockInfo?.totalStock;
  };
  
  const currentStock = getVariantStock();
  const hasStockData = productHasStockManagement && currentStock !== null && currentStock !== undefined;
  
  const isOutOfStock = hasStockData && currentStock === 0;
  const isLowStock = hasStockData && currentStock > 0 && currentStock <= 5;
  
  // ✅ Enhanced: Properly check if user can increase quantity
  const canIncrease = productHasStockManagement && hasStockData 
    ? item.quantity < currentStock  // Can only increase if current quantity < available stock
    : item.quantity < 99;            // No stock management = max 99
  
  // ✅ Get maximum quantity user can select
  const maxQuantity = productHasStockManagement && hasStockData 
    ? currentStock 
    : 99;

  const discount = effectiveComparePrice
    ? calculateDiscountPercentage(effectiveComparePrice, effectivePrice)
    : 0;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-lg transition-all duration-200">
      {/* Stock Warning - Only show if stock management is enabled */}
      {productHasStockManagement && item.stockInfo && !item.stockInfo.canPurchase && (
        <Alert className="mb-4 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800 dark:text-red-200">
            {item.stockInfo.message || "Stock issue detected"}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex gap-4 sm:gap-6">
        {/* Product Image */}
        <Link href={`/products/${item.product._id}`} className="flex-shrink-0">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 group-hover:ring-2 ring-primary/50 transition-all">
            <Image
              src={item.product.images?.[0] || "/placeholder-product.png"}
              alt={item.product.name}
              fill
              sizes="112px"
              className="object-cover transition-transform group-hover:scale-105"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = "/placeholder-product.png";
              }}
            />
            {/* Out of stock overlay - Only show if stock management is enabled */}
            {productHasStockManagement && isOutOfStock && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] rounded-lg flex items-center justify-center">
                <Badge variant="destructive" className="text-[10px] font-semibold">
                  Out of Stock
                </Badge>
              </div>
            )}
            {discount > 0 && !isOutOfStock && (
              <div className="absolute top-1 left-1">
                <Badge className="bg-red-500 text-white text-[10px] font-bold">
                  -{discount}%
                </Badge>
              </div>
            )}
          </div>
        </Link>

        {/* Product Details */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:justify-between gap-4">
            <div className="flex-1 min-w-0">
              <Link href={`/products/${item.product._id}`}>
                <h3 className="font-semibold text-base sm:text-lg text-gray-900 dark:text-gray-100 hover:text-primary transition-colors line-clamp-2">
                  {item.product.name}
                </h3>
              </Link>

              {/* Variant info */}
              {item.variant && item.variant.attributes && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(item.variant.attributes).map(
                    ([key, value]) => (
                      <Badge 
                        key={key} 
                        variant="outline" 
                        className="text-xs font-medium border-primary/30 bg-primary/5"
                      >
                        <span className="capitalize text-gray-600 dark:text-gray-400">{key}:</span>
                        <span className="ml-1 text-gray-900 dark:text-gray-100 font-semibold">
                          {value as string}
                        </span>
                      </Badge>
                    )
                  )}
                </div>
              )}

              {item.variant?.sku && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 font-mono">
                  SKU: {item.variant.sku}
                </p>
              )}

              {/* Unit Price */}
              <div className="mt-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Unit Price</p>
                <PriceDisplay
                  price={effectivePrice}
                  comparePrice={effectiveComparePrice}
                  size="md"
                  showTax={false}
                  className="font-semibold"
                />
              </div>

              {/* Stock Status - Only show if stock management is enabled */}
              {productHasStockManagement && hasStockData && (
                <div className="mt-2">
                  {isOutOfStock ? (
                    <Badge variant="destructive" className="text-xs">
                      Out of stock
                    </Badge>
                  ) : isLowStock ? (
                    <Badge className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Only {currentStock} left {isVariantProduct && '(this variant)'}
                    </Badge>
                  ) : (
                    <Badge className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800">
                      ✓ In stock {isVariantProduct && currentStock && `(${currentStock} available)`}
                    </Badge>
                  )}
                </div>
              )}
              
              {/* Info for products without stock management */}
              {!productHasStockManagement && (
                <div className="mt-2">
                  <Badge className="text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border-blue-200 dark:border-blue-800">
                    Available
                  </Badge>
                </div>
              )}
            </div>

            {/* Total Price */}
            <div className="text-left sm:text-right flex-shrink-0">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total</p>
              <div className="font-bold text-xl text-gray-900 dark:text-gray-100">
                {formatPrice(effectivePrice * item.quantity)}
              </div>
              {effectiveComparePrice &&
                effectiveComparePrice > effectivePrice && (
                  <div className="mt-1 space-y-1">
                    <div className="text-sm text-gray-500 dark:text-gray-400 line-through">
                      {formatPrice(effectiveComparePrice * item.quantity)}
                    </div>
                    <Badge className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800">
                      Save {formatPrice((effectiveComparePrice - effectivePrice) * item.quantity)}
                    </Badge>
                  </div>
                )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-5 pt-4 border-t border-gray-100 dark:border-gray-800 gap-3 sm:gap-0">
            {/* Quantity Controls */}
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Quantity:</span>
              <div className="flex items-center border-2 border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onQuantityChange(item._id, item.quantity - 1)}
                  disabled={item.quantity <= 1 || isLoading}
                  className="h-9 w-9 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <div className="px-4 min-w-[50px] text-center">
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : (
                    <span className="text-sm font-bold">{item.quantity}</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onQuantityChange(item._id, item.quantity + 1)}
                  disabled={!canIncrease || isLoading || (productHasStockManagement && isOutOfStock)}
                  className="h-9 w-9 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {/* Stock limit hint - Always show max when stock management enabled */}
              {productHasStockManagement && hasStockData && !isOutOfStock && (
                <span className={cn(
                  "text-xs flex items-center gap-1",
                  isLowStock ? "text-amber-600 dark:text-amber-400 font-medium" : "text-gray-500 dark:text-gray-400"
                )}>
                  {isLowStock && <Info className="h-3 w-3" />}
                  Max: {currentStock}{isVariantProduct ? ' (this variant)' : ''}
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSaveForLater(item._id)}
                disabled={isLoading}
                className="gap-2 h-9 hover:bg-pink-50 hover:border-pink-300 hover:text-pink-700 dark:hover:bg-pink-900/20 transition-colors"
              >
                <Heart className="h-4 w-4" />
                <span className="text-xs font-medium">Save for Later</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRemove(item._id)}
                disabled={isLoading}
                className="gap-2 h-9 text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-900/20 dark:text-red-400 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                <span className="text-xs font-medium">Remove</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
