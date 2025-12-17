// app/(shop)/checkout/success/page.tsx
"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  Package,
  Truck,
  Home,
  Loader2,
  Mail,
  MapPin,
  Receipt,
  CreditCard,
  Check,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

function CheckoutSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { formatPrice, settings } = useStoreSettings();

  useEffect(() => {
    if (!orderId) {
      router.push("/");
      return;
    }

    fetchOrderDetails();
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      const { data } = await api.get(`/orders/${orderId}`);
      setOrder(data.order);
    } catch (error) {
      console.error("Failed to fetch order details:", error);
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container max-w-4xl mx-auto py-16">
        <div className="flex flex-col items-center justify-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your order details...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  const orderSteps = [
    { icon: Package, label: "Processing", status: "active" },
    { icon: Truck, label: "Shipped", status: "pending" },
    { icon: Home, label: "Delivered", status: "pending" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 dark:from-gray-950 dark:via-blue-950/20 dark:to-gray-950">
      <div className="container max-w-5xl mx-auto py-8 sm:py-16 px-4">
        {/* Success Header - Enhanced */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: -20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.6, type: "spring" }}
          className="text-center mb-8"
        >
          {/* Animated Success Icon */}
          <div className="relative inline-block mb-6">
            <div className="absolute inset-0 bg-green-400/20 blur-2xl rounded-full"></div>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="relative"
            >
              <div className="p-4 bg-white dark:bg-gray-900 rounded-full shadow-xl border-4 border-green-100 dark:border-green-900">
                <CheckCircle className="h-16 w-16 text-green-500" strokeWidth={2.5} />
              </div>
            </motion.div>
            {/* Ripple Effect */}
            <motion.div
              className="absolute inset-0 border-4 border-green-400 rounded-full"
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 1.8, opacity: 0 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            />
          </div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl sm:text-4xl font-bold mb-3 bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent"
          >
            Order Confirmed!
          </motion.h1>
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="space-y-2"
          >
            <p className="text-lg text-gray-700 dark:text-gray-300 font-medium">
              Thank you for your purchase
            </p>
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4" />
              <span>Confirmation sent to</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {order.shippingAddress.email || order.user.email}
              </span>
            </div>
          </motion.div>
        </motion.div>

        {/* Order Number Badge */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex justify-center mb-6"
        >
          <div className="inline-flex items-center gap-3 px-6 py-3 bg-white dark:bg-gray-900 rounded-full shadow-lg border border-gray-200 dark:border-gray-800">
            <Receipt className="h-5 w-5 text-primary" />
            <div className="text-left">
              <p className="text-xs text-muted-foreground">Order Number</p>
              <p className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100">
                #{order.orderNumber}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Order Details Card - Enhanced */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="mb-8 overflow-hidden border-2 shadow-lg">
            <CardHeader className="pb-4 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl sm:text-2xl flex items-center gap-2">
                  <Package className="h-6 w-6 text-primary" />
                  Order Details
                </CardTitle>
                <Badge variant="outline" className="text-xs sm:text-sm border-primary/30 bg-primary/5">
                  {new Date(order.createdAt).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric' 
                  })}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              {/* Order Items */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                      <Package className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    Items Ordered
                  </h3>
                  <Badge variant="secondary" className="text-xs">
                    {order.orderItems.length} {order.orderItems.length === 1 ? 'item' : 'items'}
                  </Badge>
                </div>
                <div className="space-y-3">
                  {order.orderItems.map((item: any, index: number) => (
                    <motion.div
                      key={item._id}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.7 + (0.1 * index) }}
                      className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-white to-gray-50 dark:from-gray-900 dark:to-gray-900/50 border border-gray-200 dark:border-gray-800 hover:shadow-md transition-shadow"
                    >
                      <div className="relative h-24 w-24 overflow-hidden rounded-xl border-2 border-gray-200 dark:border-gray-700 flex-shrink-0 bg-white dark:bg-gray-800">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover"
                        />
                        {item.quantity > 1 && (
                          <div className="absolute -top-2 -right-2 h-7 w-7 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg ring-2 ring-white dark:ring-gray-900">
                            {item.quantity}
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {item.name}
                        </h4>
                        {/* Display variant attributes only */}
                        {item.variant?.attributes && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {Object.entries(item.variant.attributes).map(
                              ([key, value]) => (
                                <Badge
                                  key={key}
                                  variant="secondary"
                                  className="text-xs px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700"
                                >
                                  <span className="capitalize font-medium">{key}</span>
                                  <span className="mx-1">·</span>
                                  <span className="font-semibold">{String(value)}</span>
                                </Badge>
                              )
                            )}
                          </div>
                        )}
                        {/* Display SKU if available */}
                        {item.variant?.sku && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 font-mono">
                            SKU: {item.variant.sku}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-xs">
                            Qty: {item.quantity}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            × {formatPrice(item.price)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatPrice(item.price)} each
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Shipping & Payment Info - Enhanced */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Shipping Address */}
                <div className="group">
                  <h3 className="font-semibold mb-3 flex items-center gap-2 text-gray-900 dark:text-gray-100">
                    <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                      <MapPin className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                    Shipping Address
                  </h3>
                  <div className="text-sm space-y-2 p-5 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-2 border-green-200 dark:border-green-900 group-hover:shadow-md transition-shadow">
                    <p className="font-bold text-base text-gray-900 dark:text-gray-100">
                      {order.shippingAddress.fullName}
                    </p>
                    <Separator className="bg-green-200 dark:bg-green-800" />
                    <p className="text-gray-700 dark:text-gray-300">
                      {order.shippingAddress.address}
                    </p>
                    <p className="text-gray-700 dark:text-gray-300">
                      {order.shippingAddress.city},{" "}
                      {order.shippingAddress.state}{" "}
                      {order.shippingAddress.zipCode}
                    </p>
                    <p className="text-gray-700 dark:text-gray-300 font-medium">
                      {order.shippingAddress.country}
                    </p>
                    <div className="pt-2 flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <div className="p-1.5 bg-green-200 dark:bg-green-900 rounded">
                        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                        </svg>
                      </div>
                      <span className="font-mono">{order.shippingAddress.phone}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="group">
                  <h3 className="font-semibold mb-3 flex items-center gap-2 text-gray-900 dark:text-gray-100">
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                      <CreditCard className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    Payment Details
                  </h3>
                  <div className="text-sm space-y-3 p-5 rounded-xl bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20 border-2 border-purple-200 dark:border-purple-900 group-hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Method</span>
                      <Badge variant="outline" className="capitalize font-medium border-purple-300 dark:border-purple-700 bg-purple-100 dark:bg-purple-900/30">
                        {order.paymentMethod}
                      </Badge>
                    </div>
                    {order.paymentResult && (
                      <>
                        <Separator className="bg-purple-200 dark:bg-purple-800" />
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-green-600" />
                            <span className="text-gray-700 dark:text-gray-300 font-medium">
                              Payment Confirmed
                            </span>
                          </div>
                          <div className="pl-6 space-y-1">
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              Transaction ID
                            </p>
                            <p className="text-xs font-mono text-gray-900 dark:text-gray-100 bg-purple-100 dark:bg-purple-900/50 px-2 py-1 rounded">
                              {order.paymentResult.id}
                            </p>
                          </div>
                          <div className="pl-6">
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              Paid on
                            </p>
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {new Date(order.paidAt).toLocaleDateString('en-US', {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Order Summary - Enhanced */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-gray-100">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <Receipt className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  Order Summary
                </h3>
                <div className="space-y-3 p-5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-900">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(order.itemsPrice)}</span>
                  </div>
                  {order.shippingPrice > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Truck className="h-3 w-3" />
                        Shipping
                      </span>
                      <span>{formatPrice(order.shippingPrice)}</span>
                    </div>
                  )}
                  {order.taxPrice > 0 && settings?.tax?.isEnabled && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        Tax
                        {settings.tax.taxIncluded && (
                          <Badge variant="secondary" className="text-[10px]">
                            Included
                          </Badge>
                        )}
                      </span>
                      <span className={cn(
                        settings.tax.taxIncluded && "text-muted-foreground"
                      )}>
                        {settings.tax.taxIncluded ? "" : "+"}
                        {formatPrice(order.taxPrice)}
                      </span>
                    </div>
                  )}
                  <Separator className="bg-blue-300 dark:bg-blue-700" />
                  <div className="flex justify-between items-center font-semibold text-lg pt-2 bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 -mx-5 -mb-5 px-5 pb-5 rounded-b-xl border-t-2 border-blue-300 dark:border-blue-700">
                    <span className="text-gray-900 dark:text-gray-100">Total Paid</span>
                    <span className="text-2xl font-black bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      {formatPrice(order.totalPrice)}
                    </span>
                  </div>
                  {settings?.tax?.isEnabled && settings.tax.taxIncluded && (
                    <p className="text-xs text-blue-700 dark:text-blue-300 text-center pt-3 -mb-3">
                      💡 Prices include {formatPrice(order.taxPrice)} in taxes
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Order Status Timeline - Enhanced */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2 text-gray-900 dark:text-gray-100">
                  <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                    <Truck className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  Order Status & Tracking
                </h3>
                <div className="relative p-6 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/20 dark:to-amber-950/20 border-2 border-orange-200 dark:border-orange-900">
                  <div className="flex items-center justify-between mb-6">
                    {orderSteps.map((step, index) => (
                      <div
                        key={step.label}
                        className={cn(
                          "flex flex-col items-center relative z-10",
                          index < orderSteps.length - 1 && "flex-1"
                        )}
                      >
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 0.8 + (index * 0.1) }}
                          className={cn(
                            "w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-lg",
                            step.status === "active"
                              ? "bg-gradient-to-br from-primary to-blue-600 text-white ring-4 ring-primary/20"
                              : "bg-gray-200 dark:bg-gray-800 text-muted-foreground"
                          )}
                        >
                          <step.icon className="h-6 w-6" />
                        </motion.div>
                        <span
                          className={cn(
                            "text-xs sm:text-sm mt-2 font-medium",
                            step.status === "active"
                              ? "text-primary"
                              : "text-muted-foreground"
                          )}
                        >
                          {step.label}
                        </span>
                        {index < orderSteps.length - 1 && (
                          <div className="absolute left-12 top-6 w-full h-1 -z-10">
                            <div className="h-full bg-gray-300 dark:bg-gray-700 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: "0%" }}
                                animate={{ width: step.status === "active" ? "100%" : "0%" }}
                                transition={{ delay: 0.9 + (index * 0.1), duration: 0.5 }}
                                className="h-full bg-gradient-to-r from-primary to-blue-600 rounded-full"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {/* Current Status Info */}
                  <div className="text-center space-y-2 pt-4 border-t-2 border-orange-200 dark:border-orange-800">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-900 rounded-full shadow-sm">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100 capitalize">
                        {order.orderStatus}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center justify-center gap-2">
                      <Truck className="h-4 w-4" />
                      <span>Estimated delivery: <span className="font-medium text-gray-900 dark:text-gray-100">{order.estimatedDelivery || "5-7 business days"}</span></span>
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Action Buttons - Enhanced */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.1 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/account/orders" className="group">
              <Button 
                size="lg" 
                className="w-full h-14 text-base font-semibold shadow-lg hover:shadow-xl transition-all group-hover:scale-105 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90"
              >
                <Package className="mr-2 h-5 w-5" />
                View All Orders
                <motion.span
                  className="ml-2"
                  initial={{ x: 0 }}
                  whileHover={{ x: 5 }}
                >
                  →
                </motion.span>
              </Button>
            </Link>
            <Link href="/" className="group">
              <Button 
                size="lg" 
                variant="outline" 
                className="w-full h-14 text-base font-semibold border-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all group-hover:scale-105 shadow-md hover:shadow-lg"
              >
                <Home className="mr-2 h-5 w-5" />
                Continue Shopping
              </Button>
            </Link>
          </div>
          
          {/* Help Section */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.3 }}
            className="text-center p-4 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800"
          >
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Need help with your order?{" "}
              <Link href="/support" className="text-primary hover:underline font-medium">
                Contact Support
              </Link>
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white dark:from-gray-900 dark:to-gray-950 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin" />
              Loading Order Details
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center text-muted-foreground">
            Please wait while we fetch your order information...
          </CardContent>
        </Card>
      </div>
    }>
      <CheckoutSuccessContent />
    </Suspense>
  );
}
