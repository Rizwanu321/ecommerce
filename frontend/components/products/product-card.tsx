"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, ShoppingCart, Star, Eye, Package, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PriceDisplay } from "@/components/ui/price-display";
import { calculateDiscountPercentage, cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart.store";
import toast from "react-hot-toast";

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    price: number;
    comparePrice?: number;
    images: string[];
    ratings: number;
    numOfReviews: number;
    stock?: number;
    hasVariants?: boolean;
    stockInfo?: any;
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const addToCart = useCartStore((state) => state.addToCart);

  // ✅ Only show stock indicators if stock management is enabled
  const stockInfo = product?.stockInfo;
  const hasStockManagement = stockInfo?.hasStock === true;
  const canPurchase = stockInfo?.canPurchase !== false;
  const isOutOfStock = hasStockManagement && (stockInfo?.totalStock === 0 || stockInfo?.availableStock === 0);
  const isLowStock = hasStockManagement && !isOutOfStock && (stockInfo?.totalStock || 0) > 0 && (stockInfo?.totalStock || 0) <= 5;
  const isVariantProduct = product.hasVariants || product.stockInfo?.isVariantBased;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (hasStockManagement && (isOutOfStock || !canPurchase)) {
      toast.error("Product is out of stock");
      return;
    }

    // For variant products, redirect to product page
    if (isVariantProduct) {
      // Use window in browser context only
      if (typeof window !== 'undefined') {
        window.location.href = `/products/${product._id}`;
      }
      return;
    }

    setIsAddingToCart(true);
    try {
      await addToCart(product._id, 1);
      toast.success("Added to cart successfully!");
    } catch (error) {
      // Error handled by store
    } finally {
      setIsAddingToCart(false);
    }
  };

  const discount = product.comparePrice
    ? calculateDiscountPercentage(product.comparePrice, product.price)
    : 0;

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
                src={product.images?.[0] || "/placeholder-product.png"}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-300 group-hover:scale-110"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = "/placeholder-product.png";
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
            {/* Low Stock Badge - Only show if stock management is enabled */}
            {hasStockManagement && isLowStock && (
              <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shadow-lg text-xs">
                Only {stockInfo?.totalStock} left
              </Badge>
            )}
          </div>

          {/* Out of Stock Overlay - Only show if stock management is enabled */}
          {hasStockManagement && isOutOfStock && (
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
          {/* Product Name */}
          <Link href={`/products/${product._id}`}>
            <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100 line-clamp-2 hover:text-primary transition-colors min-h-[40px] leading-snug mb-2">
              {product.name}
            </h3>
          </Link>

          {/* Ratings */}
          <div className="flex items-center gap-1 mb-3">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "h-3.5 w-3.5",
                    i < Math.round(product.ratings)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-300 dark:text-gray-600"
                  )}
                />
              ))}
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              ({product.numOfReviews})
            </span>
          </div>

          {/* Price */}
          <div className="mt-auto">
            {isVariantProduct && (
              <p className="text-[10px] text-primary font-semibold uppercase tracking-wider mb-1 flex items-center gap-1">
                <span className="inline-block w-1 h-1 rounded-full bg-primary animate-pulse"></span>
                Starting from
              </p>
            )}
            <PriceDisplay
              price={product.price}
              comparePrice={product.comparePrice}
              size="lg"
              showTax={false}
              className="font-bold"
            />
          </div>

          {/* Action Button */}
          <div className="mt-3">
            {isVariantProduct ? (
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
                disabled={isOutOfStock || isAddingToCart}
                className="w-full gap-2 h-10 font-semibold shadow-sm hover:shadow-md transition-all"
              >
                {isAddingToCart ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : isOutOfStock ? (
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
