// app/(shop)/cart/components/recommended-products.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PriceDisplay } from "@/components/ui/price-display";
import {
  Sparkles,
  ShoppingCart,
  Star,
  Heart,
  TrendingUp,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { transformProductData } from "@/lib/product-utils";
import { useCartStore } from "@/store/cart.store";
import { useWishlistStore } from "@/store/wishlist.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

export function RecommendedProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCartStore();
  const { addToWishlist, isInWishlist } = useWishlistStore();
  const { settings } = useStoreSettings();

  useEffect(() => {
    fetchRecommendedProducts();
  }, []);

  const fetchRecommendedProducts = async () => {
    try {
      const { data } = await api.get("/products?limit=4&sortBy=rating");
      const transformedProducts = data.products.map(transformProductData);
      setProducts(transformedProducts);
    } catch (error) {
      console.error("Failed to fetch recommended products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (productId: string, productName: string) => {
    await addToCart(productId, 1);
    toast.success(`${productName} added to cart`);
  };

  const handleToggleWishlist = async (product: any) => {
    if (isInWishlist(product._id)) {
      // Remove from wishlist
      toast.success("Removed from wishlist");
    } else {
      await addToWishlist(product);
      toast.success("Added to wishlist");
    }
  };

  if (loading) {
    return (
      <div>
        <div className="h-8 w-48 bg-gray-200 dark:bg-gray-800 rounded mb-4 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-64 bg-gray-200 dark:bg-gray-800 rounded-xl animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-yellow-500" />
          Recommended for You
        </h2>
        <Link href="/products">
          <Button variant="ghost" size="sm" className="text-xs">
            View All
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {products.map((product, index) => (
          <motion.div
            key={product._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="overflow-hidden hover:shadow-xl transition-all duration-300 group">
              <Link href={`/products/${product._id}`}>
                <div className="relative aspect-square">
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    fill
                    className="object-cover group-hover:scale-110 transition-transform duration-500"
                  />

                  {/* Badges */}
                  <div className="absolute top-2 left-2 right-2 flex justify-between items-start">
                    {product.comparePrice && (
                      <Badge className="bg-red-500 text-white text-xs px-2 py-0.5 shadow-lg">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        {Math.round(
                          ((product.comparePrice - product.price) /
                            product.comparePrice) *
                            100
                        )}
                        % OFF
                      </Badge>
                    )}

                    {settings?.display?.enableWishlist && (
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8 rounded-full backdrop-blur-sm bg-white/80 dark:bg-gray-900/80 shadow-md"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleToggleWishlist(product);
                        }}
                      >
                        <Heart
                          className={cn(
                            "h-4 w-4 transition-colors",
                            isInWishlist(product._id)
                              ? "fill-red-500 text-red-500"
                              : "text-gray-600"
                          )}
                        />
                      </Button>
                    )}
                  </div>

                  {/* Quick Add Button */}
                  <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Button
                      size="sm"
                      className="w-full shadow-lg backdrop-blur-sm bg-black/80 hover:bg-black/90 text-white"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleAddToCart(product._id, product.name);
                      }}
                    >
                      <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
                      Quick Add
                    </Button>
                  </div>
                </div>
              </Link>

              <div className="p-3 md:p-4 space-y-2">
                <Link href={`/products/${product._id}`}>
                  <h3 className="font-medium text-sm line-clamp-2 hover:text-primary transition-colors min-h-[2.5rem]">
                    {product.name}
                  </h3>
                </Link>

                {/* Rating */}
                {settings?.display?.enableReviews && (
                  <div className="flex items-center gap-1">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-3 w-3",
                            i < Math.round(product.ratings)
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-300"
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-gray-500">
                      ({product.numOfReviews})
                    </span>
                  </div>
                )}

                {/* Price */}
                <div className="flex items-end justify-between">
                  <div>
                    <PriceDisplay
                      price={product.price}
                      comparePrice={product.comparePrice}
                      size="sm"
                      showTax={false}
                      showOriginalPrice={false}
                    />
                    {product.comparePrice && (
                      <p className="text-xs text-gray-500 line-through">
                        <PriceDisplay
                          price={product.comparePrice}
                          size="sm"
                          showTax={false}
                        />
                      </p>
                    )}
                  </div>

                  {/* Stock Status */}
                  {settings?.display?.showStockCount &&
                    product.stock <= 5 &&
                    product.stock > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        <Zap className="h-3 w-3 mr-1" />
                        {product.stock} left
                      </Badge>
                    )}
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
