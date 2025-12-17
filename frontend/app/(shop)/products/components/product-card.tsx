// frontend/app/(shop)/products/components/product-card.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriceDisplay } from "@/components/ui/price-display";
import {
  Star,
  ShoppingCart,
  Eye,
  Loader2,
  Heart,
  AlertCircle,
} from "lucide-react";
import { calculateDiscountPercentage, cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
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
  const router = useRouter();
  const [isHovered, setIsHovered] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const addToCart = useCartStore((state) => state.addToCart);
  const { formatPrice } = useStoreSettings();

  // Get stock status
  const stockInfo = product?.stockInfo;
  const isVariantProduct = product.hasVariants || stockInfo?.isVariantBased;
  
  // ✅ Only show stock indicators if stock management is enabled
  const hasStockManagement = stockInfo?.hasStock === true;
  const canPurchase = stockInfo?.canPurchase !== false;
  const isOutOfStock = hasStockManagement && (stockInfo?.totalStock === 0 || stockInfo?.availableStock === 0);
  const isLowStock = hasStockManagement && !isOutOfStock && (stockInfo?.totalStock || 0) > 0 && (stockInfo?.totalStock || 0) <= 10;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // For variant products, redirect to product page
    if (isVariantProduct) {
      router.push(`/products/${product._id}`);
      return;
    }

    if (!canPurchase) {
      toast.error("Product is out of stock");
      return;
    }

    setIsAddingToCart(true);
    try {
      await addToCart(product._id, 1);
      toast.success("Added to cart!");
    } catch (error) {
      // Error handled by store
    } finally {
      setIsAddingToCart(false);
    }
  };

  const discount = product.comparePrice
    ? calculateDiscountPercentage(product.comparePrice, product.price)
    : 0;

  const primaryImage = product.images?.[0] || "/placeholder-product.png";

  // Grid View (Default - Amazon/Flipkart style)
  if (viewMode === "grid") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className="h-full"
      >
        <Link href={`/products/${product._id}`}>
          <div
            className="group bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden hover:shadow-lg transition-all duration-200 h-full flex flex-col"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {/* Product Image */}
            <div className="relative aspect-square overflow-hidden bg-gray-50 dark:bg-gray-900">
              <Image
                src={primaryImage}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = "/placeholder-product.png";
                }}
              />

              {/* Discount Badge */}
              {discount > 0 && (
                <div className="absolute top-2 left-2">
                  <Badge className="bg-green-600 hover:bg-green-700 text-white font-semibold text-xs px-2">
                    {discount}% off
                  </Badge>
                </div>
              )}

              {/* Wishlist Button */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: isHovered ? 1 : 0 }}
                className="absolute top-2 right-2"
              >
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 rounded-full bg-white/90 hover:bg-white dark:bg-gray-900/90 shadow-md"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toast.success("Added to wishlist!");
                  }}
                >
                  <Heart className="h-4 w-4" />
                </Button>
              </motion.div>
            </div>

            {/* Product Info */}
            <div className="p-3 flex-1 flex flex-col">
              {/* Brand/Category */}
              {product.brand && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 truncate">
                  {product.brand}
                </p>
              )}

              {/* Product Name */}
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-2 mb-2 min-h-[40px] leading-tight hover:text-primary transition-colors">
                {product.name}
              </h3>

              {/* Rating */}
              {product.ratings > 0 && (
                <div className="flex items-center gap-1 mb-2">
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 bg-green-600 text-white rounded text-xs font-semibold">
                    {product.ratings.toFixed(1)}
                    <Star className="h-2.5 w-2.5 fill-white" />
                  </div>
                  <span className="text-xs text-gray-500">
                    ({product.numOfReviews?.toLocaleString()})
                  </span>
                </div>
              )}

              {/* Price */}
              <div className="mt-auto">
                {isVariantProduct && (
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 mb-0.5">
                    From
                  </p>
                )}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {formatPrice(product.price)}
                  </span>
                  {product.comparePrice && product.comparePrice > product.price && (
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(product.comparePrice)}
                    </span>
                  )}
                </div>
              </div>

              {/* Stock/Delivery Info - Only show if stock management is enabled */}
              {hasStockManagement && !isOutOfStock && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-1 font-medium">
                  ✓ In stock
                </p>
              )}
              {hasStockManagement && isLowStock && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 font-medium flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Only {stockInfo?.totalStock} left
                </p>
              )}
            </div>

            {/* Add to Cart Footer (Visible on Hover) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 10 }}
              className="p-3 pt-0"
            >
              {isVariantProduct ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1.5 h-9 border-primary text-primary hover:bg-primary hover:text-white font-medium"
                  onClick={handleAddToCart}
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Options
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="w-full gap-1.5 h-9 font-medium"
                  onClick={handleAddToCart}
                  disabled={!canPurchase || isAddingToCart}
                >
                  {isAddingToCart ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Add to Cart
                    </>
                  )}
                </Button>
              )}
            </motion.div>
          </div>
        </Link>
      </motion.div>
    );
  }

  // List View (Compact)
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Link href={`/products/${product._id}`}>
        <div className="group bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-lg transition-all duration-200 flex gap-4">
          {/* Product Image */}
          <div className="relative w-32 h-32 flex-shrink-0 overflow-hidden rounded-lg bg-gray-50 dark:bg-gray-900">
            <Image
              src={primaryImage}
              alt={product.name}
              fill
              sizes="128px"
              className="object-contain p-2 group-hover:scale-105 transition-transform"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = "/placeholder-product.png";
              }}
            />
            {discount > 0 && (
              <div className="absolute top-1 left-1">
                <Badge className="bg-green-600 text-white text-[10px] px-1.5 py-0">
                  {discount}% off
                </Badge>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Brand */}
            {product.brand && (
              <p className="text-xs text-gray-500 mb-1">{product.brand}</p>
            )}

            {/* Product Name */}
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 mb-2 hover:text-primary transition-colors">
              {product.name}
            </h3>

            {/* Rating */}
            {product.ratings > 0 && (
              <div className="flex items-center gap-2 mb-2">
                <div className="flex items-center gap-1 px-2 py-0.5 bg-green-600 text-white rounded text-xs font-semibold">
                  {product.ratings.toFixed(1)}
                  <Star className="h-3 w-3 fill-white" />
                </div>
                <span className="text-xs text-gray-500">
                  ({product.numOfReviews?.toLocaleString()})
                </span>
              </div>
            )}

            {/* Price */}
            <div className="mb-2">
              {isVariantProduct && (
                <p className="text-[10px] text-gray-500 mb-0.5">From</p>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {formatPrice(product.price)}
                </span>
                {product.comparePrice && product.comparePrice > product.price && (
                  <>
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(product.comparePrice)}
                    </span>
                    <Badge className="bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 text-xs">
                      Save {formatPrice(product.comparePrice - product.price)}
                    </Badge>
                  </>
                )}
              </div>
            </div>

            {/* Stock Status - Only show if stock management is enabled */}
            {hasStockManagement && !isOutOfStock && (
              <p className="text-xs text-green-600 font-medium">✓ In stock</p>
            )}
            {hasStockManagement && isLowStock && (
              <p className="text-xs text-amber-600 font-medium flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Only {stockInfo?.totalStock} left
              </p>
            )}

            {/* Action Button */}
            <div className="mt-auto pt-3">
              {isVariantProduct ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 h-9 border-primary text-primary hover:bg-primary hover:text-white"
                  onClick={handleAddToCart}
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Options
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="gap-1.5 h-9"
                  onClick={handleAddToCart}
                  disabled={!canPurchase || isAddingToCart}
                >
                  {isAddingToCart ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Add to Cart
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
