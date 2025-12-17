// frontend/app/(shop)/components/deals-section.tsx
"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ProductCard } from "./product-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { transformProductData } from "@/lib/product-utils";
import { Zap, ArrowRight, Clock } from "lucide-react";

export function DealsSection() {
  const [timeLeft, setTimeLeft] = useState({
    hours: 23,
    minutes: 59,
    seconds: 59,
  });

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { hours: prev.hours, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Fetch deals (products with compare price > price)
  const { data: dealsResponse, isLoading } = useQuery({
    queryKey: ["deals"],
    queryFn: async () => {
      const { data } = await api.get("/products?limit=6&hasDiscount=true");
      
      // Transform products
      const transformedProducts = data.products?.map((product: any) => {
        const transformed = transformProductData(product);
        return transformed || product;
      }).filter(Boolean) || [];
      
      return { ...data, products: transformedProducts };
    },
  });

  const deals = dealsResponse?.products || [];

  if (isLoading) {
    return (
      <section className="py-12 sm:py-16 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-xl" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!deals || deals.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16 bg-gradient-to-b from-amber-50 to-white dark:from-amber-900/10 dark:to-gray-950 border-y border-amber-200 dark:border-amber-900/20">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-6 w-6 text-amber-500 fill-amber-500" />
              <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold px-3 py-1">
                DEALS OF THE DAY
              </Badge>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 dark:text-gray-100">
              Lightning Deals
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Limited time offers - Grab them before they're gone!
            </p>
          </div>

          {/* Countdown Timer */}
          <div className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-orange-500 text-white px-4 py-3 rounded-xl shadow-lg">
            <Clock className="h-5 w-5" />
            <div className="flex items-center gap-1 font-mono font-bold">
              <span className="bg-white/20 px-2 py-1 rounded min-w-[32px] text-center">
                {String(timeLeft.hours).padStart(2, "0")}
              </span>
              <span>:</span>
              <span className="bg-white/20 px-2 py-1 rounded min-w-[32px] text-center">
                {String(timeLeft.minutes).padStart(2, "0")}
              </span>
              <span>:</span>
              <span className="bg-white/20 px-2 py-1 rounded min-w-[32px] text-center">
                {String(timeLeft.seconds).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>

        {/* Deals Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-6">
          {deals.map((product: any, index: number) => (
            <ProductCard
              key={product._id}
              product={product}
              index={index}
            />
          ))}
        </div>

        {/* View All Deals */}
        <div className="text-center">
          <Link href="/shop?hasDiscount=true">
            <Button
              size="lg"
              className="gap-2 h-12 px-8 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all"
            >
              View All Deals
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

