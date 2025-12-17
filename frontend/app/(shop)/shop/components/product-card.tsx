"use client";

import { useState } from "react";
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
} from "lucide-react";
import { formatPrice, calculateDiscountPercentage, cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart.store";
import toast from "react-hot-toast";

interface ProductCardProps {
  product: any;
  viewMode?: "grid" | "list";
  index?: number;
}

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

  // ✅ Get stock management status
  const stockInfo = product?.stockInfo;
  const hasStockManagement = stockInfo?.hasStock === true;
  const canPurchase = stockInfo?.canPurchase !== false;
  const isOutOfStock = hasStockManagement && (stockInfo?.totalStock === 0 || stockInfo?.availableStock === 0);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (hasStockManagement && (isOutOfStock || !canPurchase)) {
      toast.error("Product is out of stock");
      return;
    }

    setIsAddingToCart(true);
    try {
      await addToCart(product._id, 1);
      // Add a small celebration animation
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
        transition={{ duration: 0.3, delay: index * 0.1 }}
      >
        <Card className="overflow-hidden hover:shadow-xl transition-all duration-300 group">
          <Link href={`/products/${product._id}`}>
            <div className="flex flex-col sm:flex-row gap-4 p-4 lg:p-6">
              {/* Image */}
              <div className="relative w-full sm:w-40 h-40 flex-shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900">
                {product.images && product.images[0] && (
                  <>
                    {imageLoading && <Skeleton className="absolute inset-0" />}
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      className={cn(
                        "object-cover transition-all duration-500 group-hover:scale-110",
                        imageLoading && "opacity-0"
                      )}
                      onLoadingComplete={() => setImageLoading(false)}
                    />
                  </>
                )}

                {/* Discount Badge */}
                {discount > 0 && (
                  <div className="absolute top-2 left-2">
                    <Badge
                      variant="destructive"
                      className="text-xs font-bold px-2 py-1 shadow-lg"
                    >
                      <TrendingUp className="h-3 w-3 mr-1" />
                      {discount}% OFF
                    </Badge>
                  </div>
                )}

                {/* Stock Badge - Only show if stock management is enabled */}
                {hasStockManagement && isOutOfStock && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <Badge
                      variant="secondary"
                      className="text-xs font-semibold"
                    >
                      Out of Stock
                    </Badge>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    {product.brand && (
                      <Badge variant="outline" className="text-xs">
                        {product.brand}
                      </Badge>
                    )}
                    {/* Low stock warning - Only show if stock management is enabled */}
                    {hasStockManagement && stockInfo?.totalStock > 0 && stockInfo?.totalStock <= 5 && (
                      <Badge variant="warning" className="text-xs">
                        <Zap className="h-3 w-3 mr-1" />
                        Only {stockInfo?.totalStock} left
                      </Badge>
                    )}
                  </div>

                  <h3 className="font-semibold text-lg line-clamp-1 mb-2 group-hover:text-primary transition-colors">
                    {product.name}
                  </h3>

                  {/* Rating */}
                  {product.numOfReviews > 0 && (
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex items-center bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-full">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400 mr-1" />
                        <span className="text-sm font-medium">
                          {product.ratings.toFixed(1)}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        ({product.numOfReviews} reviews)
                      </span>
                    </div>
                  )}

                  {/* Description */}
                  {product.shortDescription && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {product.shortDescription}
                    </p>
                  )}

                  {/* Color Options */}
                  {product.colorOptions && product.colorOptions.length > 0 && (
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-xs text-muted-foreground">
                        Colors:
                      </span>
                      <div className="flex items-center gap-1">
                        {product.colorOptions
                          .slice(0, 6)
                          .map((color: any, index: number) => (
                            <div
                              key={index}
                              className="w-5 h-5 rounded-full ring-2 ring-offset-2 ring-gray-200 dark:ring-gray-700 transition-transform hover:scale-110"
                              style={{ backgroundColor: color.colorValue }}
                              title={color.label}
                            />
                          ))}
                        {product.colorOptions.length > 6 && (
                          <span className="text-xs text-muted-foreground ml-1">
                            +{product.colorOptions.length - 6}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4">
                  {/* Price */}
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-primary">
                      {formatPrice(product.price)}
                    </span>
                    {product.comparePrice &&
                      product.comparePrice > product.price && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatPrice(product.comparePrice)}
                        </span>
                      )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Button
                      size="sm"
                      variant="outline"
                      className="hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:hover:bg-red-900/20"
                      onClick={handleWishlist}
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4 transition-all",
                          isWishlisted && "fill-red-500 text-red-500"
                        )}
                      />
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 sm:flex-initial gap-2 font-semibold"
                      onClick={handleAddToCart}
                      disabled={(hasStockManagement && (isOutOfStock || !canPurchase)) || isAddingToCart}
                    >
                      {isAddingToCart ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <ShoppingCart className="h-4 w-4" />
                      )}
                      Add to Cart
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

  // Grid View
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
      whileHover={{ y: -5 }}
      className="h-full"
    >
      <Card
        className="overflow-hidden hover:shadow-2xl transition-all duration-300 h-full flex flex-col group border-0 bg-gradient-to-b from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-950/50"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <Link
          href={`/products/${product._id}`}
          className="flex flex-col h-full"
        >
          {/* Image Container */}
          <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900">
            {product.images && product.images[0] && (
              <>
                {imageLoading && <Skeleton className="absolute inset-0" />}
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  className={cn(
                    "object-cover transition-all duration-700",
                    isHovered ? "scale-110 brightness-105" : "scale-100",
                    imageLoading && "opacity-0"
                  )}
                  onLoadingComplete={() => setImageLoading(false)}
                />
              </>
            )}

            {/* Overlay Gradient */}
            <div
              className={cn(
                "absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent transition-opacity duration-300",
                isHovered ? "opacity-100" : "opacity-0"
              )}
            />

            {/* Badges */}
            <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
              <div className="flex flex-col gap-2">
                {discount > 0 && (
                  <Badge
                    variant="destructive"
                    className="text-xs font-bold shadow-lg backdrop-blur-sm bg-red-500/90"
                  >
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {discount}% OFF
                  </Badge>
                )}
                {/* Low stock badge - Only show if stock management is enabled */}
                {hasStockManagement && !isOutOfStock && stockInfo?.totalStock > 0 && stockInfo?.totalStock <= 5 && (
                  <Badge
                    variant="warning"
                    className="text-xs font-semibold shadow-lg backdrop-blur-sm"
                  >
                    <Zap className="h-3 w-3 mr-1 animate-pulse" />
                    Only {stockInfo?.totalStock} left
                  </Badge>
                )}
              </div>

              {/* Quick View Button */}
              <Button
                size="icon"
                variant="secondary"
                className={cn(
                  "h-8 w-8 rounded-full backdrop-blur-sm bg-white/80 dark:bg-gray-800/80 shadow-lg transition-all duration-300",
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

            {/* Stock Overlay */}
            {product.stock === 0 && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                <Badge
                  variant="secondary"
                  className="text-sm font-bold shadow-xl bg-white/90 dark:bg-gray-900/90"
                >
                  <Package className="h-4 w-4 mr-2" />
                  Out of Stock
                </Badge>
              </div>
            )}

            {/* Quick Actions - Bottom */}
            <div
              className={cn(
                "absolute inset-x-3 bottom-3 flex gap-2 transition-all duration-300",
                isHovered
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4 pointer-events-none"
              )}
            >
              <Button
                size="sm"
                variant="secondary"
                className="flex-1 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-lg hover:bg-white dark:hover:bg-gray-900 font-semibold"
                onClick={handleAddToCart}
                disabled={product.stock === 0 || isAddingToCart}
              >
                {isAddingToCart ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2" />
                    Adding...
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
                className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-lg hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                onClick={handleWishlist}
              >
                <Heart
                  className={cn(
                    "h-4 w-4 transition-all",
                    isWishlisted
                      ? "fill-red-500 text-red-500 animate-pulse"
                      : ""
                  )}
                />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-col flex-1 p-4">
            {/* Brand & Category */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {product.brand && (
                <Badge
                  variant="outline"
                  className="text-[10px] uppercase tracking-wider"
                >
                  {product.brand}
                </Badge>
              )}
              {product.categoryInfo && (
                <span className="text-[10px] text-muted-foreground">
                  in {product.categoryInfo.name}
                </span>
              )}
            </div>

            {/* Title */}
            <h3 className="font-semibold text-sm lg:text-base line-clamp-2 mb-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
              {product.name}
            </h3>

            {/* Rating */}
            {product.numOfReviews > 0 ? (
              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 px-2 py-1 rounded-full">
                  <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  <span className="text-xs font-medium ml-1">
                    {product.ratings.toFixed(1)}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  ({product.numOfReviews})
                </span>
              </div>
            ) : (
              <div className="text-[10px] text-muted-foreground mb-3">
                No reviews yet
              </div>
            )}

            {/* Spacer to push content to bottom */}
            <div className="flex-1" />

            {/* Price */}
            <div className="space-y-1">
              {product.comparePrice && product.comparePrice > product.price && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground line-through">
                    {formatPrice(product.comparePrice)}
                  </span>
                  <Badge
                    variant="destructive"
                    className="text-[10px] px-1.5 py-0"
                  >
                    SAVE {formatPrice(product.comparePrice - product.price)}
                  </Badge>
                </div>
              )}
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                  {formatPrice(product.price)}
                </span>
                {product.stock > 0 && product.stock <= 10 && (
                  <span className="text-[10px] text-orange-600 dark:text-orange-400 font-medium animate-pulse">
                    Only {product.stock} left!
                  </span>
                )}
              </div>
            </div>

            {/* Color Options */}
            {product.colorOptions && product.colorOptions.length > 0 && (
              <div className="flex items-center gap-1.5 mt-3 pt-3 border-t">
                <span className="text-[10px] text-muted-foreground mr-1">
                  Colors:
                </span>
                <div className="flex items-center gap-1">
                  {product.colorOptions
                    .slice(0, 5)
                    .map((color: any, index: number) => (
                      <motion.div
                        key={index}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.1 * index }}
                        whileHover={{ scale: 1.2 }}
                        className="relative group/color"
                      >
                        <div
                          className="w-4 h-4 rounded-full ring-1 ring-gray-200 dark:ring-gray-700 shadow-sm cursor-pointer transition-all hover:ring-2 hover:ring-offset-1"
                          style={{ backgroundColor: color.colorValue }}
                        />
                        {/* Tooltip */}
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover/color:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                          {color.label}
                        </div>
                      </motion.div>
                    ))}
                  {product.colorOptions.length > 5 && (
                    <span className="text-[10px] text-muted-foreground ml-1">
                      +{product.colorOptions.length - 5}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Features Preview - Only on hover */}
            {product.features && product.features.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{
                  opacity: isHovered ? 1 : 0,
                  height: isHovered ? "auto" : 0,
                }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t space-y-1">
                  {product.features
                    .slice(0, 2)
                    .map((feature: string, index: number) => (
                      <div key={index} className="flex items-start gap-1.5">
                        <div className="w-1 h-1 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                        <p className="text-[10px] text-muted-foreground line-clamp-1">
                          {feature}
                        </p>
                      </div>
                    ))}
                </div>
              </motion.div>
            )}
          </div>
        </Link>
      </Card>
    </motion.div>
  );
}

// Loading Skeleton Component
export function ProductCardSkeleton({
  viewMode = "grid",
}: {
  viewMode?: "grid" | "list";
}) {
  if (viewMode === "list") {
    return (
      <Card className="overflow-hidden">
        <div className="flex gap-4 p-4 lg:p-6">
          <Skeleton className="w-40 h-40 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex justify-between items-center pt-4">
              <Skeleton className="h-8 w-24" />
              <div className="flex gap-2">
                <Skeleton className="h-9 w-9" />
                <Skeleton className="h-9 w-32" />
              </div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <Skeleton className="aspect-square" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <div className="flex justify-between items-center pt-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-4 w-12" />
        </div>
      </div>
    </Card>
  );
}
