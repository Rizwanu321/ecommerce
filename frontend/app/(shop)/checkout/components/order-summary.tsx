// app/(shop)/checkout/components/order-summary.tsx
"use client";

import { useState } from "react";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package,
  Tag,
  Truck,
  Receipt,
  Info,
  ChevronDown,
  Calculator,
  Check,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface OrderSummaryProps {
  isProcessing: boolean;
  appliedCoupon?: {
    code: string;
    discount: number;
  } | null;
}

export function OrderSummary({
  isProcessing,
  appliedCoupon,
}: OrderSummaryProps) {
  const { items, getCartCount } = useCartStore();
  const { settings, formatPrice, calculateTax } = useStoreSettings();
  const [showTaxDetails, setShowTaxDetails] = useState(false);

  // Calculate subtotal from items (use effective price)
  const subtotal = items.reduce((sum, item) => {
    const price = item.effectivePrice || item.variant?.price || item.product.price;
    return sum + (price * item.quantity);
  }, 0);
  
  const itemCount = getCartCount();

  // Shipping calculation based on settings
  const freeShippingThreshold =
    settings?.shipping?.freeShippingThreshold || 500;
  const defaultShippingCost = settings?.shipping?.defaultShippingCost || 50;
  const shipping = settings?.shipping?.isEnabled
    ? subtotal >= freeShippingThreshold
      ? 0
      : defaultShippingCost
    : 0;

  // Discount calculation
  const discount = appliedCoupon ? subtotal * appliedCoupon.discount : 0;
  const subtotalAfterDiscount = subtotal - discount;

  // Tax calculation using store settings
  let taxCalc;
  let total;

  if (settings?.tax?.isEnabled) {
    if (settings.tax.taxIncluded) {
      // Tax is already included in product prices (subtotal)
      // Extract tax from subtotal
      const baseSubtotal = subtotalAfterDiscount / (1 + settings.tax.defaultTaxRate / 100);
      const taxOnProducts = subtotalAfterDiscount - baseSubtotal;
      
      // If shipping is taxable, calculate shipping with tax
      let shippingTax = 0;
      let totalShipping = shipping;
      if (settings.shipping.shippingTaxable && shipping > 0) {
        // Shipping tax needs to be added (shipping price doesn't include tax)
        shippingTax = (shipping * settings.tax.defaultTaxRate) / 100;
        totalShipping = shipping + shippingTax;
      }
      
      taxCalc = {
        basePrice: baseSubtotal + shipping,
        taxAmount: taxOnProducts + shippingTax,
        totalPrice: subtotalAfterDiscount + totalShipping,
        taxRate: settings.tax.defaultTaxRate,
        taxName: settings.tax.taxName,
      };
      
      // Total = subtotal (tax included) + shipping + shipping tax (if applicable)
      total = subtotalAfterDiscount + totalShipping;
    } else {
      // Tax needs to be added to prices
      const taxableAmount = subtotalAfterDiscount + (settings.shipping.shippingTaxable ? shipping : 0);
      taxCalc = calculateTax(taxableAmount);
      
      // Total is subtotal + shipping + tax
      total = subtotalAfterDiscount + shipping + taxCalc.taxAmount;
    }
  } else {
    taxCalc = { taxAmount: 0, taxName: "Tax", taxRate: 0 };
    total = subtotalAfterDiscount + shipping;
  }

  const savings =
    discount +
    (shipping === 0 && defaultShippingCost > 0 ? defaultShippingCost : 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
    >
      <Card className={cn(
        "border-2 shadow-xl overflow-hidden transition-all duration-300",
        isProcessing && "opacity-60 pointer-events-none"
      )}>
        <CardHeader className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 border-b-2 pb-4">
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-primary to-blue-600 rounded-lg shadow-sm">
                <Package className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="text-xl">Order Summary</span>
                <p className="text-xs text-muted-foreground font-normal mt-0.5">
                  Review your purchase
                </p>
              </div>
            </span>
            <Badge className="bg-gradient-to-r from-primary to-blue-600 text-white border-0 shadow-sm">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          {/* Items */}
          <div>
            <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
              <div className="w-1 h-4 bg-gradient-to-b from-primary to-blue-600 rounded-full"></div>
              Items in Order
            </h4>
            <div className="space-y-3 max-h-80 overflow-auto pr-2 custom-scrollbar">
              {items.map((item, index) => (
                <motion.div
                  key={item._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-start gap-3 p-3 rounded-xl bg-gradient-to-r from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
                >
                  <div className="relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <Image
                      src={item.product.images[0]}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                    />
                    {item.quantity > 1 && (
                      <div className="absolute -top-2 -right-2 bg-gradient-to-br from-primary to-blue-600 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold shadow-lg ring-2 ring-white dark:ring-gray-900">
                        {item.quantity}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100 line-clamp-2 mb-1">
                      {item.product.name}
                    </p>
                    {item.variant && item.variant.attributes && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {Object.entries(item.variant.attributes).map(
                          ([key, value]) => (
                            <Badge 
                              key={key} 
                              className="text-xs px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700"
                            >
                              <span className="capitalize font-medium">{key}</span>
                              <span className="mx-1">·</span>
                              <span className="font-semibold">{value as string}</span>
                            </Badge>
                          )
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Qty: <span className="font-bold text-gray-900 dark:text-gray-100">{item.quantity}</span>
                      </p>
                      <span className="text-xs text-muted-foreground">×</span>
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {formatPrice(item.effectivePrice || item.variant?.price || item.product.price)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    {formatPrice((item.effectivePrice || item.variant?.price || item.product.price) * item.quantity)}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>

        <Separator className="bg-gradient-to-r from-transparent via-gray-300 to-transparent dark:via-gray-700" />

        {/* Price Breakdown - Enhanced */}
        <div>
          <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
            <div className="w-1 h-4 bg-gradient-to-b from-primary to-blue-600 rounded-full"></div>
            Price Details
          </h4>
          <div className="space-y-3">
            {/* Subtotal */}
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                <Receipt className="h-3.5 w-3.5" />
                Subtotal
              </span>
              <span className="font-bold text-gray-900 dark:text-gray-100">{formatPrice(subtotal)}</span>
            </div>

            {/* Discount */}
            <AnimatePresence>
              {appliedCoupon && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex justify-between items-center p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-lg border border-green-200 dark:border-green-800"
                >
                  <span className="text-sm text-green-700 dark:text-green-300 font-medium flex items-center gap-2">
                    <div className="p-1 bg-green-200 dark:bg-green-900 rounded">
                      <Tag className="h-3 w-3 text-green-700" />
                    </div>
                    Coupon ({appliedCoupon.code})
                  </span>
                  <span className="text-sm font-bold text-green-600 dark:text-green-400">
                    -{formatPrice(discount)}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Shipping */}
            {settings?.shipping?.isEnabled && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Truck className="h-3.5 w-3.5" />
                  Shipping
                </span>
                {shipping === 0 ? (
                  <div className="flex items-center gap-2">
                    <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0 shadow-sm">
                      FREE
                    </Badge>
                  </div>
                ) : (
                  <span className="font-bold text-gray-900 dark:text-gray-100">
                    {formatPrice(shipping)}
                  </span>
                )}
              </div>
            )}

          {/* Tax with modern breakdown */}
          {settings?.tax?.isEnabled && taxCalc.taxAmount > 0 && (
            <>
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setShowTaxDetails(!showTaxDetails)}
                  className="text-sm text-muted-foreground flex items-center gap-1.5 hover:text-foreground transition-colors group"
                >
                  <div className="p-1 bg-gray-100 dark:bg-gray-800 rounded group-hover:bg-gray-200 dark:group-hover:bg-gray-700 transition-colors">
                    <Receipt className="h-3 w-3" />
                  </div>
                  <span>{taxCalc.taxName}</span>
                  <Badge variant="secondary" className="text-xs px-1.5 py-0">
                    {taxCalc.taxRate}%
                  </Badge>
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 transition-transform",
                      showTaxDetails && "rotate-180"
                    )}
                  />
                </button>
                <span className="text-sm font-medium">
                  {formatPrice(taxCalc.taxAmount)}
                </span>
              </div>

              {/* Tax Details Dropdown */}
              <AnimatePresence>
                {showTaxDetails && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -10 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="relative bg-gradient-to-b from-transparent via-gray-50/50 to-gray-100/50 dark:from-transparent dark:via-gray-800/30 dark:to-gray-900/50 rounded-xl p-4 space-y-3">
                      <div className="absolute top-0 left-6 w-0.5 h-4 bg-gradient-to-b from-gray-300 to-transparent dark:from-gray-600" />

                      <div className="grid grid-cols-3 gap-3">
                        <div className="text-center p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Base
                          </p>
                          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {formatPrice(subtotalAfterDiscount)}
                          </p>
                        </div>
                        <div className="text-center p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Rate
                          </p>
                          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {taxCalc.taxRate}%
                          </p>
                        </div>
                        <div className="text-center p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm ring-1 ring-primary/20">
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Tax
                          </p>
                          <p className="text-sm font-semibold text-primary">
                            {formatPrice(taxCalc.taxAmount)}
                          </p>
                        </div>
                      </div>

                      {(settings?.shipping?.shippingTaxable ||
                        settings?.tax?.taxIncluded) && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {settings?.shipping?.shippingTaxable &&
                            shipping > 0 && (
                              <Badge variant="outline" className="text-xs">
                                <Truck className="h-3 w-3 mr-1" />
                                Shipping taxable
                              </Badge>
                            )}
                          {settings?.tax?.taxIncluded && (
                            <Badge variant="outline" className="text-xs">
                              <Check className="h-3 w-3 mr-1" />
                              Tax inclusive
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

          </div>
        </div>

        <Separator className="bg-gradient-to-r from-transparent via-gray-300 to-transparent dark:via-gray-700" />

        {/* Total - Amazon/Flipkart Style */}
        <div className="relative p-5 bg-gradient-to-br from-primary/5 via-blue-500/5 to-primary/5 rounded-xl border-2 border-primary/20">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-blue-600 rounded-t-xl"></div>
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Amount</p>
              <span className="text-2xl font-black bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                {formatPrice(total)}
              </span>
            </div>
            <div className="text-right">
              {savings > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full shadow-lg"
                >
                  <Zap className="h-4 w-4" />
                  <span className="text-sm font-bold">Saved {formatPrice(savings)}</span>
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Promo/Info Section - Enhanced */}
        {shipping === 0 && settings?.shipping?.isEnabled && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-xl border-2 border-green-200 dark:border-green-800"
          >
            <div className="flex items-center justify-center gap-2">
              <div className="p-1.5 bg-green-200 dark:bg-green-900 rounded-full">
                <Check className="h-4 w-4 text-green-700 dark:text-green-300" />
              </div>
              <p className="text-sm font-bold text-green-700 dark:text-green-300">
                Free Shipping Applied!
              </p>
            </div>
            <p className="text-xs text-center text-green-600 dark:text-green-400 mt-1.5">
              You saved {formatPrice(defaultShippingCost)} on shipping
            </p>
          </motion.div>
        )}

        {settings?.shipping?.isEnabled && shipping > 0 && subtotal < freeShippingThreshold && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 rounded-xl border-2 border-blue-200 dark:border-blue-800"
          >
            <div className="flex items-center gap-2 mb-2">
              <Truck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <p className="text-sm font-bold text-blue-700 dark:text-blue-300">
                Add {formatPrice(freeShippingThreshold - subtotal)} for FREE shipping
              </p>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-900 rounded-full h-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((subtotal / freeShippingThreshold) * 100, 100)}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full"
              />
            </div>
            <p className="text-xs text-center text-blue-600 dark:text-blue-400 mt-2">
              {Math.round((subtotal / freeShippingThreshold) * 100)}% towards free shipping
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
    </motion.div>
  );
}
