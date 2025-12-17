// app/(shop)/products/[id]/components/RelatedProducts.tsx
"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PriceDisplay } from "@/components/ui/price-display";
import { useStoreSettings } from "@/contexts/store-settings-context";
import {
  ChevronLeft,
  ChevronRight,
  Star,
  ShoppingCart,
  Heart,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { calculateDiscountPercentage, cn } from "@/lib/utils";
import { transformProductData } from "@/lib/product-utils";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

interface RelatedProductsProps {
  categoryId: string;
  currentProductId: string;
}

interface Product {
  _id: string;
  name: string;
  price: number;
  comparePrice?: number;
  images: string[];
  ratings: number;
  numOfReviews: number;
  categoryInfo?: {
    name: string;
    path: string;
  };
}

export function RelatedProducts({
  categoryId,
  currentProductId,
}: RelatedProductsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch related products using React Query
  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["relatedProducts", categoryId, currentProductId],
    queryFn: async () => {
      const response = await api.get(`/products`, {
        params: {
          category: categoryId,
          limit: 10,
        },
      });

      if (response.data.success && response.data.products) {
        const relatedProducts = response.data.products
          .filter((p: any) => p._id !== currentProductId)
          .map((p: any) => transformProductData(p))
          .filter((p: any) => p !== null)
          .slice(0, 8); // Show max 8 related products

        return relatedProducts;
      }
      return [];
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
    enabled: !!categoryId, // Only fetch if categoryId exists
  });

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 320; // Width of one card plus gap
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
        <div className="p-4 sm:p-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        </div>
      </div>
    );
  }

  if (!products || products.length === 0) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
      <div className="p-4 sm:p-6">
        {/* Header - Simplified */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
              Similar Products
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5">
              You may also like
            </p>
          </div>

          {/* Navigation */}
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => scroll("left")}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => scroll("right")}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Products Carousel */}
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scrollbar-hide"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {products.map((product) => (
            <RelatedProductCard key={product._id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
}

// Related Product Card Component - Amazon Style
function RelatedProductCard({ product }: { product: Product }) {
  const { formatPrice } = useStoreSettings();
  const discount = product.comparePrice
    ? calculateDiscountPercentage(product.comparePrice, product.price)
    : 0;

  return (
    <Link href={`/products/${product._id}`} className="flex-shrink-0 w-44 sm:w-52 group">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all">
        {/* Product Image */}
        <div className="aspect-square bg-gray-50 dark:bg-gray-900 relative">
          <Image
            src={product.images?.[0] || "/placeholder-product.png"}
            alt={product.name}
            fill
            className="object-contain p-4 group-hover:scale-105 transition-transform"
            sizes="(max-width: 640px) 176px, 208px"
          />
          
          {/* Discount Badge */}
          {discount > 0 && (
            <div className="absolute top-2 left-2">
              <Badge className="bg-green-600 text-white text-xs font-semibold">
                {discount}% off
              </Badge>
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="p-3">
          {/* Product Name */}
          <h3 className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 mb-2 min-h-[40px] leading-tight group-hover:text-primary transition-colors">
            {product.name}
          </h3>

          {/* Rating */}
          {product.ratings > 0 && (
            <div className="flex items-center gap-1 mb-2">
              <div className="flex items-center gap-0.5 px-1.5 py-0.5 bg-green-600 text-white rounded text-xs font-semibold">
                {product.ratings.toFixed(1)}
                <Star className="h-2.5 w-2.5 fill-white" />
              </div>
              <span className="text-xs text-gray-500">({product.numOfReviews})</span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base font-bold text-gray-900 dark:text-white">
              {formatPrice(product.price)}
            </span>
            {product.comparePrice && product.comparePrice > product.price && (
              <span className="text-xs text-gray-500 line-through">
                {formatPrice(product.comparePrice)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
