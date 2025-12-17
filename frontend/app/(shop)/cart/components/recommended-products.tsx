"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCartStore } from "@/store/cart.store";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import {
  ShoppingCart,
  Star,
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  Heart,
  Eye,
  Package,
  TrendingUp,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { formatPrice } from "@/lib/utils";
import { transformProductData } from "@/lib/product-utils";
import { PriceDisplay } from "@/components/ui/price-display";

interface Product {
  _id: string;
  name: string;
  price: number;
  comparePrice?: number;
  images: string[];
  ratings: number;
  numOfReviews: number;
  category: string;
  hasVariants?: boolean;
  stockInfo?: {
    canPurchase: boolean;
    availableStock: number | null;
    status: string;
  };
}

export function RecommendedProducts() {
  const router = useRouter();
  const { addToCart } = useCartStore();
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [addingToCart, setAddingToCart] = useState<Set<string>>(new Set());

  // Fetch recommended products
  const { data: productsData, isLoading } = useQuery({
    queryKey: ["recommended-products"],
    queryFn: async () => {
      const response = await api.get(
        "/products?limit=12&sortBy=ratings&sortOrder=desc"
      );
      
      // Transform the products data using the utility function
      // This automatically handles getting the lowest price from variants
      const transformedProducts = response.data.products?.map((product: any) => {
        const transformed = transformProductData(product);
        
        if (!transformed) return null;
        
        return {
          _id: transformed._id,
          name: transformed.name || "Unnamed Product",
          price: transformed.price || 0,
          comparePrice: transformed.comparePrice,
          images: transformed.images || [],
          ratings: transformed.ratings || 0,
          numOfReviews: transformed.numOfReviews || 0,
          category: transformed.category,
          hasVariants: transformed.hasVariants || false,
          stockInfo: transformed.stockInfo
            ? {
                canPurchase: transformed.stockInfo.canPurchase,
                availableStock: transformed.stockInfo.availableStock,
                status: transformed.stockInfo.status,
              }
            : undefined,
        };
      }).filter(Boolean) || [];

      return {
        ...response.data,
        products: transformedProducts,
      };
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: async ({
      productId,
      quantity,
    }: {
      productId: string;
      quantity: number;
    }) => {
      const response = await api.post("/cart/add", { productId, quantity });
      return response.data;
    },
    onMutate: ({ productId }) => {
      setAddingToCart((prev) => new Set([...prev, productId]));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Added to cart");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to add to cart");
    },
    onSettled: (_, __, { productId }) => {
      setAddingToCart((prev) => {
        const newSet = new Set(prev);
        newSet.delete(productId);
        return newSet;
      });
    },
  });

  const products = productsData?.products || [];
  
  // Responsive items per view
  const getItemsPerView = () => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 640) return 1; // mobile
      if (window.innerWidth < 768) return 2; // tablet
      if (window.innerWidth < 1024) return 3; // small desktop
      return 4; // large desktop
    }
    return 4;
  };

  const [itemsPerView, setItemsPerView] = useState(getItemsPerView());

  // Update items per view on resize
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const handleResize = () => setItemsPerView(getItemsPerView());
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  const maxIndex = Math.max(0, products.length - itemsPerView);

  const handleNext = () => {
    setCurrentIndex((prev) => Math.min(prev + itemsPerView, maxIndex));
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => Math.max(prev - itemsPerView, 0));
  };

  const handleAddToCart = (product: Product) => {
    // Check if product has variants - if so, redirect to product page
    if (product.hasVariants) {
      router.push(`/products/${product._id}`);
      return;
    }
    addToCartMutation.mutate({ productId: product._id, quantity: 1 });
  };

  if (isLoading) {
    return <RecommendedProductsSkeleton />;
  }

  if (!products.length) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border">
      {/* Header */}
      <div className="p-6 pb-4 border-b border-gray-200 dark:border-gray-800 bg-gradient-to-r from-gray-50 to-white dark:from-gray-900 dark:to-gray-900/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">
                You might also like
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                Handpicked recommendations for you
              </p>
            </div>
          </div>

          {/* Navigation Buttons */}
          {products.length > itemsPerView && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="p-2 h-9 w-9 hover:bg-primary hover:text-white transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNext}
                disabled={currentIndex >= maxIndex}
                className="p-2 h-9 w-9 hover:bg-primary hover:text-white transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Products Grid */}
      <div className="p-6">
        <div className="relative overflow-hidden">
          <div
            className="flex gap-4 transition-transform duration-500 ease-in-out"
            style={{
              transform: `translateX(-${(currentIndex / itemsPerView) * 100}%)`,
            }}
          >
            {products.map((product: Product, index: number) => (
              <div
                key={product._id}
                className="flex-shrink-0 w-full sm:w-1/2 md:w-1/3 lg:w-1/4"
              >
                <ProductCard
                  product={product}
                  onAddToCart={() => handleAddToCart(product)}
                  isAddingToCart={addingToCart.has(product._id)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* View All Button */}
      <div className="p-6 pt-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50">
        <Link href="/shop" className="block">
          <Button 
            variant="outline" 
            className="w-full gap-2 h-12 text-base font-semibold border-2 hover:bg-primary hover:text-white hover:border-primary transition-all shadow-sm hover:shadow-md"
          >
            <Eye className="h-5 w-5" />
            <span>Explore All Products</span>
            <ChevronRight className="h-4 w-4 ml-auto" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  onAddToCart: () => void;
  isAddingToCart: boolean;
}

function ProductCard({
  product,
  onAddToCart,
  isAddingToCart,
}: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const calculateSavings = () => {
    if (!product.comparePrice || product.comparePrice <= product.price) {
      return null;
    }
    const percentage = Math.round(
      ((product.comparePrice - product.price) / product.comparePrice) * 100
    );
    return { percentage };
  };

  const savings = calculateSavings();
  const canPurchase = product.stockInfo?.canPurchase !== false;
  const isOutOfStock = product.stockInfo?.availableStock === 0;

  return (
    <div
      className="group relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:border-primary/50 h-full flex flex-col"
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

        {/* Discount Badge */}
        {savings && (
          <div className="absolute top-2 left-2 z-10">
            <Badge className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-lg font-bold">
              -{savings.percentage}% OFF
            </Badge>
          </div>
        )}

        {/* Stock Status */}
        {isOutOfStock && (
          <div className="absolute top-2 right-2 z-10">
            <Badge variant="destructive" className="shadow-lg font-semibold">
              Out of Stock
            </Badge>
          </div>
        )}

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 10 }}
          className="absolute bottom-3 right-3 flex flex-col gap-2"
        >
          <Button
            size="sm"
            variant="secondary"
            className="p-2 h-9 w-9 bg-white/95 hover:bg-white dark:bg-gray-900/95 dark:hover:bg-gray-900 shadow-lg hover:shadow-xl transition-all hover:scale-110 border-2 border-gray-200 dark:border-gray-700"
          >
            <Heart className="h-4 w-4 text-red-500" />
          </Button>
          <Link href={`/products/${product._id}`}>
            <Button
              size="sm"
              variant="secondary"
              className="p-2 h-9 w-9 bg-white/95 hover:bg-white dark:bg-gray-900/95 dark:hover:bg-gray-900 shadow-lg hover:shadow-xl transition-all hover:scale-110 border-2 border-gray-200 dark:border-gray-700"
            >
              <Eye className="h-4 w-4 text-primary" />
            </Button>
          </Link>
        </motion.div>
      </div>

      {/* Product Info */}
      <div className="p-4 flex-1 flex flex-col">
        <Link href={`/products/${product._id}`}>
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100 line-clamp-2 hover:text-primary transition-colors min-h-[40px] leading-snug">
            {product.name}
          </h3>
        </Link>

        {/* Ratings */}
        {product.ratings > 0 && (
          <div className="flex items-center gap-1 mt-1">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-3 w-3 ${
                    i < Math.floor(product.ratings)
                      ? "text-yellow-400 fill-current"
                      : "text-gray-300 dark:text-gray-600"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              ({product.numOfReviews})
            </span>
          </div>
        )}

        {/* Price */}
        <div className="mt-auto pt-3 space-y-1">
          {product.hasVariants && (
            <p className="text-[10px] text-primary font-semibold uppercase tracking-wider flex items-center gap-1">
              <span className="inline-block w-1 h-1 rounded-full bg-primary animate-pulse"></span>
              Starting from
            </p>
          )}
          <div className="flex items-center gap-2">
            <PriceDisplay
              price={product.price}
              comparePrice={product.comparePrice}
              size="lg"
              showTax={false}
              className="font-black"
            />
          </div>
          {product.comparePrice && product.comparePrice > product.price && (
            <Badge variant="secondary" className="text-[10px] px-2 py-0.5 h-5 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 border border-green-200 dark:border-green-800">
              Save {formatPrice(product.comparePrice - product.price)}
            </Badge>
          )}
        </div>

        {/* Action Button */}
        {product.hasVariants ? (
          // View Details Button for Variant Products
          <Link href={`/products/${product._id}`} className="block mt-3">
            <Button
              size="sm"
              variant="outline"
              className="w-full gap-2 h-10 border-2 hover:bg-primary hover:text-white hover:border-primary transition-all"
            >
              <Eye className="h-4 w-4" />
              <span className="text-sm font-semibold">View Details</span>
            </Button>
          </Link>
        ) : (
          // Add to Cart Button for Non-Variant Products
          <Button
            size="sm"
            onClick={onAddToCart}
            disabled={isAddingToCart || !canPurchase}
            className="w-full mt-3 gap-2 h-10 shadow-sm hover:shadow-md transition-all"
          >
            {isAddingToCart ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm font-semibold">Adding...</span>
              </>
            ) : isOutOfStock ? (
              <>
                <Package className="h-4 w-4" />
                <span className="text-sm font-semibold">Out of Stock</span>
              </>
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" />
                <span className="text-sm font-semibold">Add to Cart</span>
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

// Loading Skeleton
function RecommendedProductsSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border">
      <div className="p-6 pb-4 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-8" />
            <Skeleton className="h-8 w-8" />
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-square rounded-lg" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
