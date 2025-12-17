"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCartStore } from "@/store/cart.store";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  ShoppingCart,
  Trash2,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import Image from "next/image";
import { toast } from "react-hot-toast";
import { formatPrice } from "@/lib/utils";

interface SavedItem {
  _id: string;
  product: {
    _id: string;
    name: string;
    price: number;
    comparePrice?: number;
    images: string[];
    stock?: number | null;
    category?: string;
    hasVariants?: boolean;
  };
  quantity: number;
  variant?: {
    size?: string;
    color?: string;
    variant?: string;
    attributes?: Record<string, string>;
    sku?: string;
    price?: number;
    comparePrice?: number;
    variantId?: string;
  };
}

export function SavedItems() {
  const { savedForLater } = useCartStore();
  const queryClient = useQueryClient();
  const [isExpanded, setIsExpanded] = useState(false);
  const [loadingItems, setLoadingItems] = useState<Set<string>>(new Set());

  // Move to cart mutation
  const moveToCartMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const response = await api.post(`/cart/move-to-cart/${itemId}`);
      return response.data;
    },
    onMutate: (itemId) => {
      setLoadingItems((prev) => new Set([...prev, itemId]));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Item moved to cart");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to move item to cart"
      );
    },
    onSettled: (_, __, itemId) => {
      setLoadingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    },
  });

  // Remove saved item mutation
  const removeSavedItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const response = await api.delete(`/cart/saved-items/${itemId}`);
      return response.data;
    },
    onMutate: (itemId) => {
      setLoadingItems((prev) => new Set([...prev, itemId]));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Item removed from saved items");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to remove saved item"
      );
    },
    onSettled: (_, __, itemId) => {
      setLoadingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    },
  });

  const handleMoveToCart = (itemId: string) => {
    moveToCartMutation.mutate(itemId);
  };

  const handleRemoveSavedItem = (itemId: string) => {
    removeSavedItemMutation.mutate(itemId);
  };

  if (savedForLater.length === 0) {
    return null;
  }

  const displayItems = isExpanded ? savedForLater : savedForLater.slice(0, 3);
  const hasMoreItems = savedForLater.length > 3;

  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-800">
      {/* Header */}
      <div className="p-6 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Heart className="h-5 w-5 text-pink-500" />
            Saved for Later ({savedForLater.length})
          </h2>
          {hasMoreItems && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="gap-1"
            >
              {isExpanded ? (
                <>
                  Show Less <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  Show All <ChevronDown className="h-4 w-4" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Saved Items List */}
      <div className="p-6 pt-4">
        <AnimatePresence mode="popLayout">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {displayItems.map((item) => (
              <motion.div
                key={item._id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, height: 0 }}
                transition={{ duration: 0.2 }}
                className={`group relative ${
                  loadingItems.has(item._id)
                    ? "opacity-50 pointer-events-none"
                    : ""
                }`}
              >
                <SavedItemCard
                  item={item}
                  onMoveToCart={handleMoveToCart}
                  onRemove={handleRemoveSavedItem}
                  isLoading={loadingItems.has(item._id)}
                />
              </motion.div>
            ))}
          </div>
        </AnimatePresence>

        {/* Move All to Cart Button */}
        {savedForLater.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700"
          >
            <Button
              variant="outline"
              onClick={() => {
                savedForLater.forEach((item) => {
                  if (!loadingItems.has(item._id)) {
                    handleMoveToCart(item._id);
                  }
                });
              }}
              disabled={loadingItems.size > 0}
              className="w-full gap-2"
            >
              <ShoppingCart className="h-4 w-4" />
              Move All to Cart ({savedForLater.length} items)
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}

interface SavedItemCardProps {
  item: SavedItem;
  onMoveToCart: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  isLoading: boolean;
}

function SavedItemCard({
  item,
  onMoveToCart,
  onRemove,
  isLoading,
}: SavedItemCardProps) {
  const calculateSavings = () => {
    if (
      !item.product.comparePrice ||
      item.product.comparePrice <= item.product.price
    ) {
      return null;
    }
    const savings =
      (item.product.comparePrice - item.product.price) * item.quantity;
    const percentage = Math.round(
      ((item.product.comparePrice - item.product.price) /
        item.product.comparePrice) *
        100
    );
    return { amount: savings, percentage };
  };

  const savings = calculateSavings();

  return (
    <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg p-4 transition-all duration-200 hover:shadow-md hover:bg-white dark:hover:bg-gray-800">
      <div className="flex gap-3">
        {/* Product Image */}
        <div className="flex-shrink-0 w-16 h-16 relative">
          <Image
            src={item.product.images?.[0] || "/placeholder-product.png"}
            alt={item.product.name}
            fill
            className="object-cover rounded-md"
          />
        </div>

        {/* Product Info */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                {item.product.name}
              </h3>

              {/* Variant Info */}
              {item.variant && item.variant.attributes && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {Object.entries(item.variant.attributes).map(
                    ([key, value]) => (
                      <Badge key={key} variant="secondary" className="text-xs">
                        <span className="capitalize">{key}</span>: {value as string}
                      </Badge>
                    )
                  )}
                </div>
              )}

              {/* Price */}
              <div className="flex items-center gap-2 mt-1">
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {formatPrice(item.product.price)}
                </span>
                {item.product.comparePrice &&
                  item.product.comparePrice > item.product.price && (
                    <>
                      <span className="text-xs text-gray-500 line-through">
                        {formatPrice(item.product.comparePrice)}
                      </span>
                      {savings && (
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs">
                          {savings.percentage}% off
                        </Badge>
                      )}
                    </>
                  )}
              </div>

              {/* Stock Status */}
              {item.product.stock !== null && item.product.stock !== undefined && (
                <div className="mt-1">
                  {item.product.stock > 10 ? (
                    <span className="text-xs text-green-600 dark:text-green-400">
                      In Stock
                    </span>
                  ) : item.product.stock > 0 ? (
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      Only {item.product.stock} left
                    </span>
                  ) : (
                    <span className="text-xs text-red-600 dark:text-red-400">
                      Out of Stock
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Quantity Display */}
            <div className="text-right">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Qty: {item.quantity}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-3">
            <Button
              size="sm"
              onClick={() => onMoveToCart(item._id)}
              disabled={isLoading || item.product.stock === 0}
              className="gap-1 flex-1 h-8"
            >
              {isLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ShoppingCart className="h-3 w-3" />
              )}
              <span className="text-xs">Move to Cart</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRemove(item._id)}
              disabled={isLoading}
              className="gap-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 h-8 px-2"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/80 dark:bg-gray-800/80 rounded-lg flex items-center justify-center">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}
