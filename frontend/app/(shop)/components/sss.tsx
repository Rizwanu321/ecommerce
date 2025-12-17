// frontend/app/(shop)/products/components/product-card.tsx
"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Star,
  ShoppingCart,
  Heart,
  Eye,
  TrendingUp,
  Zap,
  Package,
  Sparkles,
  Check,
  AlertCircle,
  Clock,
} from "lucide-react";
import { formatPrice, calculateDiscountPercentage, cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart.store";
import toast from "react-hot-toast";

interface ProductCardProps {
  product: any;
  viewMode?: "grid" | "list";
  index?: number;
}

// Helper function to check if product has stock management
const hasStockManagement = (product: any): boolean => {
  return (
    product.customFields?.some((field: any) => field.fieldKey === "stock") ||
    product.stockInfo?.hasStock ||
    false
  );
};

// Helper function to get stock value
const getStockValue = (product: any): number | null => {
  const stockField = product.customFields?.find(
    (field: any) => field.fieldKey === "stock"
  );
  if (stockField) return stockField.value;
  if (product.stock !== undefined) return product.stock;
  if (product.stockInfo?.value !== undefined) return product.stockInfo.value;
  return null;
};

export function ProductCard({
  product,
  viewMode = "grid",
  index = 0,
}: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const addToCart = useCartStore((state) => state.addToCart);

  // Check stock management
  const stockManagementEnabled = hasStockManagement(product);
  const stockValue = stockManagementEnabled ? getStockValue(product) : null;
  const isOutOfStock = stockManagementEnabled && stockValue === 0;
  const isLowStock =
    stockManagementEnabled &&
    stockValue !== null &&
    stockValue > 0 &&
    stockValue <= 5;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (stockManagementEnabled && isOutOfStock) {
      toast.error("Product is out of stock");
      return;
    }

    setIsAddingToCart(true);
    try {
      await addToCart(product._id, 1);
      toast.success(
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>Added to cart!</span>
        </div>
      );
    } catch (error) {
      toast.error("Failed to add to cart");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
    toast.success(
      <div className="flex items-center gap-2">
        <Heart className={cn("h-4 w-4", !isWishlisted && "fill-red-500")} />
        <span>{isWishlisted ? "Removed from" : "Added to"} wishlist</span>
      </div>
    );
  };

  const discount = product.comparePrice
    ? calculateDiscountPercentage(product.comparePrice, product.price)
    : 0;

  // List View
  if (viewMode === "list") {
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: index * 0.05 }}
      >
        <Card className="overflow-hidden hover:shadow-2xl transition-all duration-500 group relative bg-gradient-to-r from-white to-gray-50/30 dark:from-gray-900 dark:to-gray-950/30 border-gray-200/50 dark:border-gray-800/50">
          {/* Glow Effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

          <Link href={`/products/${product._id}`}>
            <div className="flex flex-col sm:flex-row gap-4 p-4 lg:p-6 relative">
              {/* Image */}
              <div className="relative w-full sm:w-48 h-48 flex-shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900 shadow-inner">
                {product.images && product.images[0] && (
                  <>
                    {imageLoading && <Skeleton className="absolute inset-0" />}
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      className={cn(
                        "object-cover transition-all duration-700 group-hover:scale-110",
                        imageLoading && "opacity-0"
                      )}
                      onLoadingComplete={() => setImageLoading(false)}
                    />
                  </>
                )}

                {/* Premium Discount Badge */}
                {discount > 0 && (
                  <div className="absolute top-3 left-3">
                    <Badge className="bg-gradient-to-r from-red-500 to-pink-500 text-white border-0 text-xs font-bold px-3 py-1.5 shadow-lg animate-pulse">
                      <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
                      {discount}% OFF
                    </Badge>
                  </div>
                )}

                {/* Stock Badge - Only if stock management is enabled */}
                {stockManagementEnabled && isOutOfStock && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                    <Badge className="bg-white/90 dark:bg-gray-900/90 text-gray-900 dark:text-gray-100 text-sm font-semibold shadow-xl">
                      <Package className="h-4 w-4 mr-2" />
                      Out of Stock
                    </Badge>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap gap-2">
                      {product.brand && (
                        <Badge
                          variant="outline"
                          className="text-xs border-primary/30 bg-primary/5"
                        >
                          {product.brand}
                        </Badge>
                      )}
                      {stockManagementEnabled && isLowStock && (
                        <Badge className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white border-0 text-xs shadow-md">
                          <Zap className="h-3 w-3 mr-1 animate-pulse" />
                          Only {stockValue} left
                        </Badge>
                      )}
                    </div>
                  </div>

                  <h3 className="font-bold text-lg lg:text-xl line-clamp-2 mb-2 group-hover:text-primary transition-colors duration-300">
                    {product.name}
                  </h3>

                  {/* Premium Rating Display */}
                  {product.numOfReviews > 0 && (
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex items-center bg-gradient-to-r from-yellow-100 to-orange-100 dark:from-yellow-900/30 dark:to-orange-900/30 px-3 py-1.5 rounded-full shadow-sm">
                        <Star className="h-4 w-4 fill-yellow-500 text-yellow-500 mr-1.5" />
                        <span className="text-sm font-bold text-yellow-700 dark:text-yellow-400">
                          {product.ratings.toFixed(1)}
                        </span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        ({product.numOfReviews} reviews)
                      </span>
                    </div>
                  )}

                  {/* Description */}
                  {product.shortDescription && (
                    <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                      {product.shortDescription}
                    </p>
                  )}

                  {/* Premium Color Display */}
                  {product.colorOptions && product.colorOptions.length > 0 && (
                    <div className="flex items-center gap-2 mt-4">
                      <span className="text-sm font-medium text-muted-foreground">
                        Available in:
                      </span>
                      <div className="flex items-center gap-2">
                        {product.colorOptions
                          .slice(0, 6)
                          .map((color: any, index: number) => (
                            <div
                              key={index}
                              className="w-6 h-6 rounded-full ring-2 ring-offset-2 ring-gray-300 dark:ring-gray-600 shadow-md transition-all hover:scale-110 hover:ring-primary cursor-pointer"
                              style={{ backgroundColor: color.colorValue }}
                              title={color.label}
                            />
                          ))}
                        {product.colorOptions.length > 6 && (
                          <span className="text-sm text-muted-foreground font-medium">
                            +{product.colorOptions.length - 6}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-6">
                  {/* Premium Price Display */}
                  <div className="space-y-1">
                    {product.comparePrice &&
                      product.comparePrice > product.price && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground line-through">
                            {formatPrice(product.comparePrice)}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-xs border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
                          >
                            SAVE{" "}
                            {formatPrice(product.comparePrice - product.price)}
                          </Badge>
                        </div>
                      )}
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  </div>

                  {/* Premium Action Buttons */}
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Button
                      size="sm"
                      variant="outline"
                      className="group/wishlist hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50 hover:border-red-300 dark:hover:from-red-950/20 dark:hover:to-pink-950/20 transition-all duration-300"
                      onClick={handleWishlist}
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4 transition-all duration-300",
                          isWishlisted
                            ? "fill-red-500 text-red-500 scale-110"
                            : "group-hover/wishlist:text-red-500 group-hover/wishlist:scale-110"
                        )}
                      />
                    </Button>
                    <Button
                      className="flex-1 sm:flex-initial gap-2 font-semibold bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg hover:shadow-xl transition-all duration-300"
                      onClick={handleAddToCart}
                      disabled={
                        (stockManagementEnabled && isOutOfStock) ||
                        isAddingToCart
                      }
                    >
                      {isAddingToCart ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          <span className="animate-pulse">Adding...</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-4 w-4" />
                          Add to Cart
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        </Card>
      </motion.div>
    );
  }

  // Grid View - Premium Design
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ y: -8 }}
      className="h-full"
    >
      <Card
        className={cn(
          "overflow-hidden h-full flex flex-col group relative",
          "bg-gradient-to-b from-white via-gray-50/30 to-white dark:from-gray-900 dark:via-gray-950/30 dark:to-gray-900",
          "border-gray-200/60 dark:border-gray-800/60",
          "hover:border-primary/30 dark:hover:border-primary/30",
          "shadow-md hover:shadow-[0_20px_50px_rgba(8,_112,_184,_0.15)] dark:hover:shadow-[0_20px_50px_rgba(8,_112,_184,_0.25)]",
          "transition-all duration-500"
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Premium Glow Effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/0 via-primary/5 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        <div className="absolute -inset-px bg-gradient-to-br from-primary/20 via-transparent to-primary/20 opacity-0 group-hover:opacity-100 blur-lg transition-opacity duration-700 pointer-events-none" />

        <Link
          href={`/products/${product._id}`}
          className="flex flex-col h-full relative z-10"
        >
          {/* Image Container with Premium Effects */}
          <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900">
            {product.images && product.images[0] && (
              <>
                {imageLoading && (
                  <div className="absolute inset-0">
                    <Skeleton className="w-full h-full" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                  </div>
                )}
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  className={cn(
                    "object-cover transition-all duration-700",
                    isHovered ? "scale-110 brightness-110" : "scale-100",
                    imageLoading && "opacity-0"
                  )}
                  onLoadingComplete={() => setImageLoading(false)}
                />
              </>
            )}

            {/* Premium Overlay Gradient */}
            <div
              className={cn(
                "absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent transition-opacity duration-500",
                isHovered ? "opacity-100" : "opacity-0"
              )}
            />

            {/* Top Badges Section */}
            <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
              <div className="flex flex-col gap-2">
                {discount > 0 && (
                  <motion.div
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                  >
                    <Badge className="bg-gradient-to-r from-red-600 to-pink-600 text-white border-0 text-xs font-bold shadow-lg backdrop-blur-sm px-3 py-1.5">
                      <TrendingUp className="h-3.5 w-3.5 mr-1.5 animate-bounce" />
                      {discount}% OFF
                    </Badge>
                  </motion.div>
                )}
                {stockManagementEnabled && isLowStock && !isOutOfStock && (
                  <motion.div
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <Badge className="bg-gradient-to-r from-orange-600 to-yellow-600 text-white border-0 text-xs font-semibold shadow-lg backdrop-blur-sm animate-pulse">
                      <Zap className="h-3.5 w-3.5 mr-1.5" />
                      {stockValue} Left
                    </Badge>
                  </motion.div>
                )}
                {product.isNew && (
                  <motion.div
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    <Badge className="bg-gradient-to-r from-green-600 to-emerald-600 text-white border-0 text-xs font-bold shadow-lg backdrop-blur-sm">
                      NEW
                    </Badge>
                  </motion.div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="flex flex-col gap-2">
                <Button
                  size="icon"
                  variant="secondary"
                  className={cn(
                    "h-8 w-8 rounded-full backdrop-blur-md bg-white/80 dark:bg-gray-800/80 shadow-lg",
                    "hover:bg-white dark:hover:bg-gray-800",
                    "transition-all duration-300",
                    isHovered
                      ? "opacity-100 translate-x-0"
                      : "opacity-0 translate-x-2"
                  )}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Add quick view logic
                  }}
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Stock Overlay - Only if stock management is enabled */}
            {stockManagementEnabled && isOutOfStock && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-30"
              >
                <Badge className="text-lg font-bold shadow-2xl bg-white/95 dark:bg-gray-900/95 text-gray-900 dark:text-gray-100 px-6 py-3">
                  <Package className="h-5 w-5 mr-2" />
                  Out of Stock
                </Badge>
              </motion.div>
            )}

            {/* Quick Actions - Bottom */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{
                opacity: isHovered ? 1 : 0,
                y: isHovered ? 0 : 20,
              }}
              transition={{ duration: 0.3 }}
              className={cn(
                "absolute inset-x-4 bottom-4 flex gap-2 z-20",
                !isHovered && "pointer-events-none"
              )}
            >
              <Button
                size="sm"
                variant="secondary"
                className="flex-1 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-xl hover:shadow-2xl hover:bg-white dark:hover:bg-gray-900 font-semibold transition-all duration-300"
                onClick={handleAddToCart}
                disabled={
                  (stockManagementEnabled && isOutOfStock) || isAddingToCart
                }
              >
                {isAddingToCart ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2" />
                    <span className="animate-pulse">Adding...</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Add to Cart
                  </>
                )}
              </Button>
              <Button
                size="icon"
                variant="secondary"
                className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-xl hover:shadow-2xl hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 transition-all duration-300"
                onClick={handleWishlist}
              >
                <Heart
                  className={cn(
                    "h-4 w-4 transition-all duration-300",
                    isWishlisted &&
                      "fill-red-500 text-red-500 animate-heartbeat"
                  )}
                />
              </Button>
            </motion.div>
          </div>

          {/* Content with Premium Styling */}
          <div className="flex flex-col flex-1 p-4 lg:p-5">
            {/* Brand & Category */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {product.brand && (
                <Badge
                  variant="outline"
                  className="text-[10px] uppercase tracking-wider border-primary/20 bg-primary/5"
                >
                  {product.brand}
                </Badge>
              )}
              {product.categoryInfo && (
                <span className="text-[10px] text-muted-foreground font-medium">
                  in {product.categoryInfo.name}
                </span>
              )}
            </div>

            {/* Title with hover effect */}
            <h3 className="font-semibold text-sm lg:text-base line-clamp-2 mb-3 group-hover:text-primary transition-colors duration-300 min-h-[2.5rem]">
              {product.name}
            </h3>

            {/* Premium Rating Display */}
            {product.numOfReviews > 0 ? (
              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center bg-gradient-to-r from-yellow-100 to-orange-100 dark:from-yellow-900/30 dark:to-orange-900/30 px-2.5 py-1 rounded-full">
                  <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                  <span className="text-xs font-bold ml-1 text-yellow-700 dark:text-yellow-400">
                    {product.ratings.toFixed(1)}
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  ({product.numOfReviews} reviews)
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground mb-3">
                <AlertCircle className="h-3.5 w-3.5" />
                No reviews yet
              </div>
            )}

            {/* Spacer */}
            <div className="flex-1" />

            {/* Price Section with Premium Styling */}
            <div className="space-y-2">
              {product.comparePrice && product.comparePrice > product.price && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground line-through">
                    {formatPrice(product.comparePrice)}
                  </span>
                  <Badge
                    variant="outline"
                    className="text-[10px] px-2 py-0.5 border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400 font-semibold"
                  >
                    SAVE {formatPrice(product.comparePrice - product.price)}
                  </Badge>
                </div>
              )}
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
                  {formatPrice(product.price)}
                </span>
                {stockManagementEnabled &&
                  stockValue !== null &&
                  stockValue > 0 &&
                  stockValue <= 10 && (
                    <span className="text-[11px] text-orange-600 dark:text-orange-400 font-semibold flex items-center gap-1 animate-pulse">
                      <Clock className="h-3 w-3" />
                      Only {stockValue} left
                    </span>
                  )}
              </div>
            </div>

            {/* Color Options with Premium Display */}
            {product.colorOptions && product.colorOptions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground font-medium">
                    Colors:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {product.colorOptions
                      .slice(0, 5)
                      .map((color: any, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ scale: 0, rotate: -180 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ delay: 0.05 * index, type: "spring" }}
                          whileHover={{ scale: 1.2, rotate: 10 }}
                          className="relative group/color"
                        >
                          <div
                            className="w-5 h-5 rounded-full shadow-md ring-1 ring-gray-200 dark:ring-gray-700 cursor-pointer transition-all hover:ring-2 hover:ring-primary hover:ring-offset-1"
                            style={{
                              backgroundColor: color.colorValue,
                              boxShadow: `0 2px 4px ${color.colorValue}40`,
                            }}
                          />
                          {/* Premium Tooltip */}
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-[10px] px-2 py-1 rounded-md opacity-0 scale-75 group-hover/color:opacity-100 group-hover/color:scale-100 transition-all whitespace-nowrap pointer-events-none shadow-lg">
                            {color.label}
                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 dark:bg-gray-100 rotate-45" />
                          </div>
                        </motion.div>
                      ))}
                    {product.colorOptions.length > 5 && (
                      <span className="text-[11px] text-muted-foreground font-medium ml-1">
                        +{product.colorOptions.length - 5} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Features Preview - Premium Hover Effect */}
            {product.features && product.features.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{
                  opacity: isHovered ? 1 : 0,
                  height: isHovered ? "auto" : 0,
                }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 space-y-1.5">
                  {product.features
                    .slice(0, 2)
                    .map((feature: string, index: number) => (
                      <motion.div
                        key={index}
                        initial={{ x: -10, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.1 * index }}
                        className="flex items-start gap-2"
                      >
                        <Check className="w-3 h-3 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          {feature}
                        </p>
                      </motion.div>
                    ))}
                  {product.features.length > 2 && (
                    <p className="text-[10px] text-muted-foreground/70 italic">
                      +{product.features.length - 2} more features
                    </p>
                  )}
                </div>
              </motion.div>
            )}

            {/* Quick Stats on Hover */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: isHovered ? 1 : 0 }}
              transition={{ duration: 0.3 }}
              className={cn(
                "absolute bottom-2 right-2 flex items-center gap-3 text-[10px] text-muted-foreground",
                !isHovered && "pointer-events-none"
              )}
            >
              {product.sold && (
                <span className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  {product.sold} sold
                </span>
              )}
              {product.views && (
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {product.views} views
                </span>
              )}
            </motion.div>
          </div>
        </Link>
      </Card>
    </motion.div>
  );
}

// Premium Loading Skeleton
export function ProductCardSkeleton({
  viewMode = "grid",
}: {
  viewMode?: "grid" | "list";
}) {
  if (viewMode === "list") {
    return (
      <Card className="overflow-hidden bg-gradient-to-r from-white to-gray-50/30 dark:from-gray-900 dark:to-gray-950/30">
        <div className="flex gap-4 p-4 lg:p-6">
          <Skeleton className="w-48 h-48 rounded-2xl flex-shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex gap-2 mt-2">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-5 w-5 rounded-full" />
              ))}
            </div>
            <div className="flex justify-between items-center pt-4">
              <div className="space-y-1">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-8 w-24" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-9 w-9 rounded-md" />
                <Skeleton className="h-9 w-32 rounded-md" />
              </div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden bg-gradient-to-b from-white via-gray-50/30 to-white dark:from-gray-900 dark:via-gray-950/30 dark:to-gray-900">
      <div className="relative">
        <Skeleton className="aspect-square" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
      </div>
      <div className="p-4 lg:p-5 space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-4 w-20 rounded-full" />
        </div>
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-12 rounded-full" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="flex gap-1 mt-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-5 w-5 rounded-full" />
          ))}
        </div>
        <div className="pt-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-6 w-24 mt-1" />
        </div>
      </div>
    </Card>
  );
}

// Add these custom animations to your global CSS

const customStyles = `
@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

@keyframes heartbeat {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
}

.animate-shimmer {
  animation: shimmer 2s infinite;
}

.animate-heartbeat {
  animation: heartbeat 0.8s ease-in-out infinite;
}
`;

// Export styles to be added to your global CSS
export { customStyles };
