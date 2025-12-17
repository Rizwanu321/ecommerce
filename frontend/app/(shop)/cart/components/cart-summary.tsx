// frontend/app/cart/components/cart-summary.tsx
"use client";

import { useMemo, useState } from "react";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ShoppingBag, AlertTriangle, Truck, Tag, Receipt, ChevronDown, Info, Calculator } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface CartSummaryProps {
  onCheckout: () => void;
}

export function CartSummary({ onCheckout }: CartSummaryProps) {
  const { items, hasStockIssues, getCartCount } = useCartStore();
  const { settings, formatPrice: storeFormatPrice, calculateTax } = useStoreSettings();

  const summary = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      // Use effective price (variant price or product price)
      const price = item.effectivePrice || item.variant?.price || item.product.price;
      return sum + price * item.quantity;
    }, 0);

    const savings = items.reduce((sum, item) => {
      const comparePrice =
        item.effectiveComparePrice || item.variant?.comparePrice || item.product.comparePrice;
      const price = item.effectivePrice || item.variant?.price || item.product.price;

      if (comparePrice && comparePrice > price) {
        return sum + (comparePrice - price) * item.quantity;
      }
      return sum;
    }, 0);

    // Use store settings for shipping
    const freeShippingThreshold = settings?.shipping?.freeShippingThreshold || 500;
    const defaultShippingCost = settings?.shipping?.defaultShippingCost || 50;
    const shippingCost = settings?.shipping?.isEnabled
      ? subtotal >= freeShippingThreshold
        ? 0
        : defaultShippingCost
      : 0;

    // Calculate tax properly based on whether tax is included in prices
    let taxCalc;
    let total;
    let breakdown = {
      baseSubtotal: 0,
      taxOnProducts: 0,
      shippingBase: shippingCost,
      shippingTax: 0,
      totalShipping: shippingCost,
    };

    if (settings?.tax?.isEnabled) {
      if (settings.tax.taxIncluded) {
        // Tax is already included in product prices (subtotal)
        // Extract tax from subtotal
        const baseSubtotal = subtotal / (1 + settings.tax.defaultTaxRate / 100);
        const taxOnProducts = subtotal - baseSubtotal;
        
        // If shipping is taxable, calculate shipping with tax
        let shippingTax = 0;
        let totalShipping = shippingCost;
        if (settings.shipping.shippingTaxable && shippingCost > 0) {
          // Shipping tax needs to be added (shipping price doesn't include tax)
          shippingTax = (shippingCost * settings.tax.defaultTaxRate) / 100;
          totalShipping = shippingCost + shippingTax;
        }
        
        breakdown = {
          baseSubtotal,
          taxOnProducts,
          shippingBase: shippingCost,
          shippingTax,
          totalShipping,
        };
        
        taxCalc = {
          basePrice: baseSubtotal + shippingCost,
          taxAmount: taxOnProducts + shippingTax,
          totalPrice: subtotal + totalShipping,
          taxRate: settings.tax.defaultTaxRate,
          taxName: settings.tax.taxName,
        };
        
        // Total = subtotal (tax included) + shipping + shipping tax (if applicable)
        total = subtotal + totalShipping;
      } else {
        // Tax needs to be added to prices
        const taxableAmount = subtotal + (settings.shipping.shippingTaxable ? shippingCost : 0);
        taxCalc = calculateTax(taxableAmount);
        
        breakdown = {
          baseSubtotal: subtotal,
          taxOnProducts: settings.shipping.shippingTaxable 
            ? taxCalc.taxAmount * (subtotal / taxableAmount)
            : taxCalc.taxAmount,
          shippingBase: shippingCost,
          shippingTax: settings.shipping.shippingTaxable 
            ? taxCalc.taxAmount * (shippingCost / taxableAmount)
            : 0,
          totalShipping: shippingCost,
        };
        
        // Total is subtotal + shipping + tax
        total = subtotal + shippingCost + taxCalc.taxAmount;
      }
    } else {
      taxCalc = { taxAmount: 0, taxName: "Tax", taxRate: 0 };
      total = subtotal + shippingCost;
      breakdown = {
        baseSubtotal: subtotal,
        taxOnProducts: 0,
        shippingBase: shippingCost,
        shippingTax: 0,
        totalShipping: shippingCost,
      };
    }

    return {
      subtotal,
      tax: taxCalc.taxAmount,
      taxName: taxCalc.taxName,
      taxRate: taxCalc.taxRate,
      shippingCost,
      total,
      savings,
      freeShippingThreshold,
      breakdown,
    };
  }, [items, settings, calculateTax]);

  const canCheckout = items.length > 0 && !hasStockIssues();
  const needsMoreForFreeShipping = summary.freeShippingThreshold - summary.subtotal;
  const [showDetailedBreakdown, setShowDetailedBreakdown] = useState(false);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          Order Summary
        </h2>
        <Badge variant="secondary" className="text-xs">
          {getCartCount()} {getCartCount() === 1 ? "item" : "items"}
        </Badge>
      </div>

      <Separator />

      {/* Price Breakdown */}
      <div className="space-y-4">
        {/* Subtotal */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Subtotal</span>
          </div>
          <span className="font-semibold">{storeFormatPrice(summary.subtotal)}</span>
        </div>

        {/* Savings */}
        {summary.savings > 0 && (
          <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                You're saving
              </span>
            </div>
            <span className="font-bold text-green-600">
              -{storeFormatPrice(summary.savings)}
            </span>
          </div>
        )}

        {/* Tax with Detailed Breakdown */}
        {settings?.tax?.isEnabled && summary.tax > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {summary.taxName} ({summary.taxRate}%)
                  {settings.tax.taxIncluded && (
                    <span className="text-xs ml-1 text-muted-foreground italic">
                      (Included)
                    </span>
                  )}
                </span>
              </div>
              <span className="font-medium">
                {settings.tax.taxIncluded ? (
                  <span className="text-muted-foreground">
                    {storeFormatPrice(summary.tax)}
                  </span>
                ) : (
                  <span className="text-primary">
                    +{storeFormatPrice(summary.tax)}
                  </span>
                )}
              </span>
            </div>
            
            {/* Detailed Tax Breakdown Button */}
            <button
              onClick={() => setShowDetailedBreakdown(!showDetailedBreakdown)}
              className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
            >
              <Calculator className="h-3 w-3" />
              <span>{showDetailedBreakdown ? 'Hide' : 'View'} Detailed Calculation</span>
              <ChevronDown className={cn(
                "h-3 w-3 transition-transform",
                showDetailedBreakdown && "rotate-180"
              )} />
            </button>

            {/* Detailed Breakdown Panel */}
            <AnimatePresence>
              {showDetailedBreakdown && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 rounded-lg border border-blue-200 dark:border-blue-800 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-100">
                      <Info className="h-4 w-4" />
                      <span>How your total is calculated</span>
                    </div>
                    
                    <Separator className="bg-blue-200 dark:bg-blue-800" />
                    
                    {/* Products Breakdown */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-blue-800 dark:text-blue-200">
                        📦 Products:
                      </div>
                      <div className="pl-4 space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-700 dark:text-gray-300">
                            Base Price (before tax):
                          </span>
                          <span className="font-mono font-medium">
                            {storeFormatPrice(summary.breakdown.baseSubtotal)}
                          </span>
                        </div>
                        {settings.tax.taxIncluded ? (
                          <>
                            <div className="flex justify-between text-green-700 dark:text-green-400">
                              <span>+ Tax ({summary.taxRate}%):</span>
                              <span className="font-mono font-medium">
                                +{storeFormatPrice(summary.breakdown.taxOnProducts)}
                              </span>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-blue-200 dark:border-blue-700 font-semibold">
                              <span>= Subtotal (tax included):</span>
                              <span className="font-mono">
                                {storeFormatPrice(summary.subtotal)}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="flex justify-between pt-1 border-t border-blue-200 dark:border-blue-700 font-semibold">
                            <span>= Subtotal:</span>
                            <span className="font-mono">
                              {storeFormatPrice(summary.subtotal)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Shipping Breakdown */}
                    {summary.shippingCost > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-blue-800 dark:text-blue-200">
                          🚚 Shipping:
                        </div>
                        <div className="pl-4 space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-gray-700 dark:text-gray-300">
                              Shipping Fee:
                            </span>
                            <span className="font-mono font-medium">
                              {storeFormatPrice(summary.breakdown.shippingBase)}
                            </span>
                          </div>
                          {settings.shipping.shippingTaxable && summary.breakdown.shippingTax > 0 && (
                            <>
                              <div className="flex justify-between text-green-700 dark:text-green-400">
                                <span>+ Shipping Tax ({summary.taxRate}%):</span>
                                <span className="font-mono font-medium">
                                  +{storeFormatPrice(summary.breakdown.shippingTax)}
                                </span>
                              </div>
                              <div className="flex justify-between pt-1 border-t border-blue-200 dark:border-blue-700 font-semibold">
                                <span>= Total Shipping:</span>
                                <span className="font-mono text-primary">
                                  {storeFormatPrice(summary.breakdown.shippingBase + summary.breakdown.shippingTax)}
                                </span>
                              </div>
                            </>
                          )}
                          {!settings.shipping.shippingTaxable && (
                            <div className="text-xs text-blue-600 dark:text-blue-400 italic">
                              * Shipping is not taxable
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <Separator className="bg-blue-200 dark:bg-blue-800" />

                    {/* Final Calculation */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-blue-800 dark:text-blue-200">
                        🧮 Final Total:
                      </div>
                      <div className="pl-4 space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span>Subtotal:</span>
                          <span className="font-mono">{storeFormatPrice(summary.subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Shipping:</span>
                          <span className="font-mono">
                            {summary.shippingCost === 0 ? (
                              <span className="text-green-600 font-semibold">FREE</span>
                            ) : (
                              <>+{storeFormatPrice(summary.breakdown.shippingBase)}</>
                            )}
                          </span>
                        </div>
                        {summary.breakdown.shippingTax > 0 && (
                          <div className="flex justify-between text-green-700 dark:text-green-400">
                            <span>Shipping Tax:</span>
                            <span className="font-mono">+{storeFormatPrice(summary.breakdown.shippingTax)}</span>
                          </div>
                        )}
                        {!settings?.tax?.taxIncluded && summary.breakdown.taxOnProducts > 0 && (
                          <div className="flex justify-between text-green-700 dark:text-green-400">
                            <span>Product Tax:</span>
                            <span className="font-mono">+{storeFormatPrice(summary.breakdown.taxOnProducts)}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-2 border-t-2 border-blue-300 dark:border-blue-600 font-bold text-base">
                          <span>Grand Total:</span>
                          <span className="font-mono text-primary">
                            {storeFormatPrice(summary.total)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Explanation Note */}
                    <div className="pt-2 mt-2 border-t border-blue-200 dark:border-blue-700 text-[10px] text-blue-700 dark:text-blue-300 space-y-1">
                      {settings.tax.taxIncluded && (
                        <p>💡 Product prices already include {summary.taxRate}% {summary.taxName}</p>
                      )}
                      {!settings.tax.taxIncluded && (
                        <p>💡 {summary.taxRate}% {summary.taxName} is added to your purchase</p>
                      )}
                      {settings.shipping.shippingTaxable && summary.shippingCost > 0 && (
                        <p>📦 Shipping fee is subject to {summary.taxRate}% tax</p>
                      )}
                      {!settings.shipping.shippingTaxable && summary.shippingCost > 0 && (
                        <p>📦 Shipping fee is tax-free</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Shipping */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Shipping</span>
          </div>
          <span className="font-medium">
            {summary.shippingCost === 0 ? (
              <span className="text-green-600 font-semibold">FREE</span>
            ) : (
              storeFormatPrice(summary.shippingCost)
            )}
          </span>
        </div>

        {/* Free Shipping Progress */}
        {needsMoreForFreeShipping > 0 && summary.shippingCost > 0 && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-xs text-blue-700 dark:text-blue-300">
              Add <span className="font-semibold">{storeFormatPrice(needsMoreForFreeShipping)}</span> more to get <span className="font-semibold">FREE shipping</span>! 🎉
            </p>
            <div className="mt-2 w-full bg-blue-200 dark:bg-blue-900 rounded-full h-1.5">
              <div
                className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${Math.min((summary.subtotal / summary.freeShippingThreshold) * 100, 100)}%` }}
              />
            </div>
          </div>
        )}

        <Separator />

        {/* Total */}
        <div className="flex justify-between items-center p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg border-2 border-primary/20">
          <span className="text-lg font-bold text-gray-900 dark:text-gray-100">Total</span>
          <span className="text-2xl font-black text-primary">
            {storeFormatPrice(summary.total)}
          </span>
        </div>
      </div>

      {/* Stock Issues Alert */}
      {hasStockIssues() && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                Stock Issues Detected
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-200 mt-1">
                Some items in your cart have stock issues. Please review before checkout.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Button */}
      <Button
        onClick={onCheckout}
        disabled={!canCheckout}
        className="w-full h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-shadow"
        size="lg"
      >
        <ShoppingBag className="h-5 w-5 mr-2" />
        {hasStockIssues() ? "Resolve Issues First" : "Proceed to Checkout"}
      </Button>

      {/* Trust Badges */}
      <div className="space-y-3 pt-4 border-t">
        <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <svg className="h-4 w-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>Secure Payment</span>
          </div>
          <div className="flex items-center gap-1">
            <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
              <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z" />
            </svg>
            <span>Fast Delivery</span>
          </div>
        </div>
      </div>
    </div>
  );
}
