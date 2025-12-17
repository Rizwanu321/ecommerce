// frontend/app/(home)/components/product-card.tsx
"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, ShoppingCart, Star, Eye, AlertCircle, Package, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PriceDisplay } from "@/components/ui/price-display";
import { calculateDiscountPercentage } from "@/lib/utils";
import { useCartStore } from "@/store/cart.store";
import { transformProductData } from "@/lib/product-utils";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

interface VariantStockDetail {
  variantId: string;
  attributes: Record<string, string>;
  stock: number;
  isActive: boolean;
  canPurchase: boolean;
  status: string;
  price?: number;
  comparePrice?: number;
}

interface ProductStockInfo {
  stockManagementEnabled: boolean;
  stockFieldEnabled: boolean;
  hasStock: boolean;
  isVariantBased?: boolean;
  value?: number | null;
  totalStock?: number | null;
  availableStock?: number | null;
  reservedStock?: number;
  status?: string;
  showStockCount?: boolean;
  canPurchase?: boolean;
  allowBackorders?: boolean;
  lowStockThreshold?: number;
  // Variant-specific properties
  variantStockDetails?: VariantStockDetail[];
  lowestVariantStock?: number;
  availableVariants?: number;
  outOfStockVariants?: number;
  totalVariants?: number;
  activeVariants?: number;
  inactiveVariants?: number;
  hasInactiveVariants?: boolean;
}

interface StockInfo {
  stockManagementEnabled: boolean;
  stockFieldEnabled: boolean;
  hasStock: boolean;
  value: number | null;
  status: string;
  showStockCount: boolean;
  canPurchase: boolean;
  allowBackorders?: boolean;
}

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    price: number;
    comparePrice?: number;
    images: string[];
    ratings: number;
    numOfReviews: number;
    stock?: number | string | null;
    hasVariants?: boolean;
    customFields?: any[];
    variants?: any[];
    variantAttributes?: string[];
    stockInfo?: ProductStockInfo; // Use the new interface
    category?: {
      _id: string;
      name: string;
      path?: string;
    };
    categoryInfo?: {
      _id: string;
      name: string;
      path: string;
    };
  };
  index?: number;
}

export function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();
  const [isHovered, setIsHovered] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const addToCart = useCartStore((state) => state.addToCart);

  // Transform product data to get proper pricing (handles variants automatically)
  const transformedProduct = useMemo(() => {
    // Check if product has customFields structure
    if (product.customFields) {
      return transformProductData(product);
    }
    // Already transformed product
    return product;
  }, [product]);

  // Use transformed product data
  const displayPrice = transformedProduct?.price || product.price;
  const displayComparePrice = transformedProduct?.comparePrice || product.comparePrice;
  const productName = transformedProduct?.name || product.name;
  const productImages = transformedProduct?.images || product.images || [];
  const hasVariants = transformedProduct?.hasVariants || product.stockInfo?.isVariantBased || false;

  // Determine stock status and purchase ability
  const getStockStatus = () => {
    if (!product.stockInfo) {
      return {
        canPurchase: product.stock !== 0,
        isOutOfStock: product.stock === 0,
        isLowStock: false,
        showStock: false,
        stockValue: product.stock,
        message: null,
      };
    }

    const { stockInfo } = product;

    // Handle variant products
    if (stockInfo.isVariantBased) {
      // ✅ Check if stock management is enabled for this product
      if (!stockInfo.stockManagementEnabled || !stockInfo.hasStock) {
        return {
          canPurchase: true,
          isOutOfStock: false,
          isLowStock: false,
          showStock: false,
          stockValue: null,
          message: null,
        };
      }

      const activeVariants = stockInfo.activeVariants || 0;
      const totalStock = stockInfo.totalStock || 0;
      const availableVariants = stockInfo.availableVariants || 0;

      if (activeVariants === 0) {
        return {
          canPurchase: false,
          isOutOfStock: true,
          isLowStock: false,
          showStock: true,
          stockValue: 0,
          message: "No options available",
        };
      }

      if (totalStock === 0) {
        return {
          canPurchase: stockInfo.canPurchase,
          isOutOfStock: true,
          isLowStock: false,
          showStock: true,
          stockValue: 0,
          message: stockInfo.allowBackorders
            ? "Available on backorder"
            : "Out of Stock",
        };
      }

      const lowStockThreshold = stockInfo.lowStockThreshold || 10;
      if (totalStock <= lowStockThreshold) {
        return {
          canPurchase: true,
          isOutOfStock: false,
          isLowStock: true,
          showStock: stockInfo.showStockCount !== false,
          stockValue: totalStock,
          message: `Only ${availableVariants} option${
            availableVariants > 1 ? "s" : ""
          } left`,
        };
      }

      return {
        canPurchase: true,
        isOutOfStock: false,
        isLowStock: false,
        showStock: stockInfo.showStockCount !== false,
        stockValue: totalStock,
        message: null,
      };
    }

    // Non-variant product logic
    if (!stockInfo.stockManagementEnabled || !stockInfo.hasStock) {
      return {
        canPurchase: true,
        isOutOfStock: false,
        isLowStock: false,
        showStock: false,
        stockValue: null,
        message: null,
      };
    }

    const stockValue = stockInfo.value || 0;
    const isOutOfStock = stockValue === 0;
    const isLowStock = stockValue > 0 && stockValue <= 10;

    return {
      canPurchase: stockInfo.canPurchase,
      isOutOfStock,
      isLowStock,
      showStock: stockInfo.showStockCount,
      stockValue,
      message:
        isOutOfStock && stockInfo.allowBackorders
          ? "Available on backorder"
          : isOutOfStock
          ? "Out of Stock"
          : isLowStock
          ? `Only ${stockValue} left`
          : null,
    };
  };

  const stockStatus = getStockStatus();

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!stockStatus.canPurchase) {
      toast.error(stockStatus.message || "Cannot add to cart");
      return;
    }

    // For variant products, redirect to product page
    if (hasVariants) {
      router.push(`/products/${product._id}`);
      return;
    }

    setIsAddingToCart(true);
    try {
      await addToCart(product._id, 1);
      toast.success("Added to cart successfully!");
    } catch (error) {
      // Error is already handled by the cart store
    } finally {
      setIsAddingToCart(false);
    }
  };

  const discount = displayComparePrice
    ? calculateDiscountPercentage(displayComparePrice, displayPrice)
    : 0;

  const primaryImage =
    productImages && productImages.length > 0
      ? productImages[0]
      : "/placeholder-product.jpg";

  const categoryDisplay = transformedProduct?.categoryInfo || product.categoryInfo || product.category;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="h-full"
    >
      <div
        className="group cursor-pointer h-full flex flex-col bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden hover:shadow-xl hover:border-primary/50 transition-all duration-300"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Product Image */}
        <div className="relative">
          <Link href={`/products/${product._id}`} className="block">
            <div className="relative aspect-square overflow-hidden bg-gray-100 dark:bg-gray-800">
              <Image
                src={primaryImage}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-cover transition-transform duration-300 group-hover:scale-110"
                onError={(e) => {
                  e.currentTarget.src = "/placeholder-product.jpg";
                }}
              />
            </div>
          </Link>

          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-2 z-10">
            {discount > 0 && (
              <Badge className="bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg font-bold">
                -{discount}% OFF
              </Badge>
            )}
            {stockStatus.isLowStock && stockStatus.showStock && (
              <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shadow-lg">
                <AlertCircle className="h-3 w-3 mr-1" />
                Low Stock
              </Badge>
            )}
          </div>

          {/* Out of Stock Overlay - Only show if stock management is enabled */}
          {stockStatus.showStock && stockStatus.isOutOfStock && !stockStatus.canPurchase && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center z-10">
              <Badge variant="destructive" className="text-sm font-semibold shadow-lg">
                <Package className="h-4 w-4 mr-1" />
                Out of Stock
              </Badge>
            </div>
          )}

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 10 }}
            className="absolute bottom-3 right-3 flex flex-col gap-2 z-10"
          >
            <Button
              size="icon"
              variant="secondary"
              className="h-9 w-9 bg-white/95 hover:bg-white dark:bg-gray-900/95 dark:hover:bg-gray-900 shadow-lg hover:shadow-xl transition-all hover:scale-110 border-2 border-gray-200 dark:border-gray-700"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toast.success("Added to wishlist!");
              }}
            >
              <Heart className="h-4 w-4 text-red-500" />
            </Button>
            <Link href={`/products/${product._id}`}>
              <Button
                size="icon"
                variant="secondary"
                className="h-9 w-9 bg-white/95 hover:bg-white dark:bg-gray-900/95 dark:hover:bg-gray-900 shadow-lg hover:shadow-xl transition-all hover:scale-110 border-2 border-gray-200 dark:border-gray-700"
              >
                <Eye className="h-4 w-4 text-primary" />
              </Button>
            </Link>
          </motion.div>
        </div>

        {/* Product Info */}
        <div className="p-4 flex-1 flex flex-col">
          {/* Category */}
          {categoryDisplay && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5 truncate uppercase tracking-wide">
              {categoryDisplay.path || categoryDisplay.name}
            </p>
          )}

          {/* Product Name */}
          <Link href={`/products/${product._id}`}>
            <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100 line-clamp-2 hover:text-primary transition-colors min-h-[40px] leading-snug mb-2">
              {productName}
            </h3>
          </Link>

          {/* Ratings */}
          {(transformedProduct?.ratings || product.ratings) > 0 && (
            <div className="flex items-center gap-1 mb-3">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      "h-3.5 w-3.5",
                      i < Math.round(transformedProduct?.ratings || product.ratings)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300 dark:text-gray-600"
                    )}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                ({transformedProduct?.numOfReviews || product.numOfReviews || 0})
              </span>
            </div>
          )}

          {/* Stock Status Message */}
          {stockStatus.message && stockStatus.showStock && !stockStatus.isOutOfStock && (
            <Badge className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800 mb-2 w-fit">
              <AlertCircle className="h-3 w-3 mr-1" />
              {stockStatus.message}
            </Badge>
          )}

          {/* Price */}
          <div className="mt-auto">
            {hasVariants && (
              <p className="text-[10px] text-primary font-semibold uppercase tracking-wider mb-1 flex items-center gap-1">
                <span className="inline-block w-1 h-1 rounded-full bg-primary animate-pulse"></span>
                Starting from
              </p>
            )}
            <PriceDisplay
              price={displayPrice}
              comparePrice={displayComparePrice}
              size="lg"
              showTax={false}
              className="font-bold"
            />
          </div>

          {/* Action Button */}
          <div className="mt-3">
            {hasVariants ? (
              <Link href={`/products/${product._id}`} className="block">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-2 h-10 border-2 hover:bg-primary hover:text-white hover:border-primary transition-all font-semibold"
                >
                  <Eye className="h-4 w-4" />
                  View Details
                </Button>
              </Link>
            ) : (
              <Button
                size="sm"
                onClick={handleAddToCart}
                disabled={!stockStatus.canPurchase || isAddingToCart}
                className="w-full gap-2 h-10 font-semibold shadow-sm hover:shadow-md transition-all"
              >
                {isAddingToCart ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : stockStatus.isOutOfStock ? (
                  <>
                    <Package className="h-4 w-4" />
                    Out of Stock
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4" />
                    Add to Cart
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
