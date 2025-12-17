// app/(shop)/checkout/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useCartStore } from "@/store/cart.store";
import { CheckoutForm } from "./components/checkout-form";
import { OrderSummary } from "./components/order-summary";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Shield, Truck, CreditCard, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuthStore();
  const { items, isLoading: cartLoading } = useCartStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !authLoading) {
      if (!user) {
        router.push("/login?redirect=/checkout");
      } else if (items.length === 0 && !cartLoading) {
        router.push("/cart");
      }
    }
  }, [mounted, user, items.length, authLoading, cartLoading, router]);

  if (!mounted || authLoading || cartLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
          <p className="text-gray-600 dark:text-gray-400">
            Loading checkout...
          </p>
        </div>
      </div>
    );
  }

  if (!user || items.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      {/* Header - Amazon/Flipkart Style Enhanced */}
      <div className="bg-white dark:bg-gray-900 border-b-2 border-gray-200 dark:border-gray-800 shadow-lg sticky top-0 z-50 backdrop-blur-sm bg-white/95 dark:bg-gray-900/95">
        <div className="container mx-auto px-4 py-4 sm:py-5">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-3 sm:gap-6">
              <Link href="/cart">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 border-2 shadow-sm hover:shadow-md transition-all"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline font-medium">Back to Cart</span>
                </Button>
              </Link>
              <div className="h-8 w-px bg-gradient-to-b from-transparent via-gray-300 to-transparent hidden sm:block" />
              <div>
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                  Secure Checkout
                </h1>
                <p className="text-xs text-muted-foreground hidden sm:block">
                  Complete your purchase safely
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-full border border-green-200 dark:border-green-800 shadow-sm">
                <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                <span className="text-xs sm:text-sm font-bold text-green-700 dark:text-green-300">
                  Secure
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Left Column - Forms (2/3 width) */}
            <div className="lg:col-span-8 space-y-6">
              <CheckoutForm
                isProcessing={isProcessing}
                onProcessingChange={setIsProcessing}
              />
            </div>

            {/* Right Column - Summary (1/3 width) */}
            <div className="lg:col-span-4">
              <div className="sticky top-24 space-y-6">
                <OrderSummary isProcessing={isProcessing} />
                <TrustBadges />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Trust Badges - Amazon/Flipkart Style
function TrustBadges() {
  const badges = [
    { 
      icon: Shield, 
      text: "Secure Payment", 
      subtext: "256-bit SSL",
      color: "from-green-500 to-emerald-500",
      bgColor: "from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30",
      borderColor: "border-green-200 dark:border-green-800"
    },
    { 
      icon: Truck, 
      text: "Fast Delivery", 
      subtext: "Track order",
      color: "from-blue-500 to-cyan-500",
      bgColor: "from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30",
      borderColor: "border-blue-200 dark:border-blue-800"
    },
    { 
      icon: CreditCard, 
      text: "Safe Checkout", 
      subtext: "100% Protected",
      color: "from-purple-500 to-pink-500",
      bgColor: "from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30",
      borderColor: "border-purple-200 dark:border-purple-800"
    },
  ];

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2 }}
      className="space-y-3"
    >
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 px-1">
        Why Shop With Us
      </h3>
      <div className="grid grid-cols-1 gap-3">
        {badges.map((badge, index) => {
          const Icon = badge.icon;
          return (
            <motion.div
              key={index}
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3 + (index * 0.1) }}
              className={cn(
                "flex items-center gap-3 p-4 rounded-xl border-2 bg-gradient-to-r shadow-sm hover:shadow-md transition-all",
                badge.bgColor,
                badge.borderColor
              )}
            >
              <div className={cn("p-2.5 rounded-lg bg-gradient-to-br shadow-sm", badge.color)}>
                <Icon className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  {badge.text}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {badge.subtext}
                </p>
              </div>
              <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
