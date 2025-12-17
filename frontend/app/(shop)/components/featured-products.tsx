// frontend/app/(shop)/components/featured-products.tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ProductCard } from "./product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { transformProductData } from "@/lib/product-utils";
import { Sparkles, TrendingUp, Star } from "lucide-react";

export function FeaturedProducts() {
  const { data: newProductsResponse, isLoading: loadingNew } = useQuery({
    queryKey: ["products", "new"],
    queryFn: async () => {
      const { data } = await api.get("/products?sort=-createdAt&limit=8");
      
      // Transform products to handle variants and extract customFields
      const transformedProducts = data.products?.map((product: any) => {
        const transformed = transformProductData(product);
        return transformed || product;
      }).filter(Boolean) || [];
      
      return { ...data, products: transformedProducts };
    },
  });

  const { data: topRatedResponse, isLoading: loadingRated } = useQuery({
    queryKey: ["products", "rated"],
    queryFn: async () => {
      const { data } = await api.get("/products?sort=-ratings&limit=8");
      
      // Transform products to handle variants and extract customFields
      const transformedProducts = data.products?.map((product: any) => {
        const transformed = transformProductData(product);
        return transformed || product;
      }).filter(Boolean) || [];
      
      return { ...data, products: transformedProducts };
    },
  });

  const newProducts = newProductsResponse?.products || [];
  const topRated = topRatedResponse?.products || [];

  return (
    <section className="py-16 bg-gradient-to-b from-white to-gray-50 dark:from-gray-950 dark:to-gray-900">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <Sparkles className="h-6 w-6 text-primary" />
            <Badge variant="secondary" className="text-sm font-semibold px-4 py-1">
              Featured Collection
            </Badge>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-gray-100 mb-3">
            Discover Amazing Products
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-base max-w-2xl mx-auto">
            Handpicked selections of our best products, updated daily
          </p>
        </div>

        <Tabs defaultValue="new" className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-10 h-12 p-1 bg-gray-100 dark:bg-gray-800">
            <TabsTrigger 
              value="new" 
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 font-semibold flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              New Arrivals
            </TabsTrigger>
            <TabsTrigger 
              value="rated"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 font-semibold flex items-center gap-2"
            >
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              Top Rated
            </TabsTrigger>
          </TabsList>

          <TabsContent value="new" className="space-y-8">
            {loadingNew ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-square rounded-xl" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </div>
            ) : newProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {newProducts.map((product: any) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">No new products available</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="rated" className="space-y-8">
            {loadingRated ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-square rounded-xl" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </div>
            ) : topRated.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {topRated.map((product: any) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">No top-rated products available</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="text-center mt-12">
          <Link href="/shop">
            <Button 
              size="lg" 
              variant="outline"
              className="gap-2 h-12 px-8 text-base font-semibold border-2 hover:bg-primary hover:text-white hover:border-primary transition-all shadow-sm hover:shadow-md"
            >
              <TrendingUp className="h-5 w-5" />
              Explore All Products
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
