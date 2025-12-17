// app/(shop)/cart/components/cart-summary.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Truck,
  Tag,
  ChevronDown,
  Lock,
  CreditCard,
  Package,
  Info,
  ArrowRight,
  Calculator,
  Gift,
  Zap,
  Check,
  Receipt,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toastError, toastSuccess } from "@/lib/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface CartSummaryProps {
  items: any[];
  summary: any;
  canCheckout: boolean;
  hasStockIssues: boolean;
}

export function CartSummary({
  items,
  summary,
  canCheckout,
  hasStockIssues,
}: CartSummaryProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { settings, formatPrice, calculateTax } = useStoreSettings();
  const [couponCode, setCouponCode] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [showTaxDetails, setShowTaxDetails] = useState(false);

  if (!summary || items.length === 0 || !settings) {
    return null;
  }

  // Calculate discount
  const discountAmount = appliedCoupon
    ? summary.subtotal * appliedCoupon.discount
    : 0;
  const subtotalAfterDiscount = summary.subtotal - discountAmount;

  // Calculate tax using the context function
  const taxCalculation = settings.tax.isEnabled
    ? calculateTax(
        subtotalAfterDiscount +
          (settings.shipping.shippingTaxable ? summary.shipping : 0)
      )
    : null;

  // Calculate total
  const total =
    subtotalAfterDiscount + summary.shipping + (taxCalculation?.taxAmount || 0);

  // Calculate savings
  const productSavings = items.reduce((total, item) => {
    const savings = item.product.comparePrice
      ? (item.product.comparePrice - item.product.price) * item.quantity
      : 0;
    return total + savings;
  }, 0);

  const totalSavings =
    productSavings +
    discountAmount +
    (summary.shipping === 0 && settings.shipping.defaultShippingCost > 0
      ? settings.shipping.defaultShippingCost
      : 0);

  const freeShippingThreshold = settings.shipping.freeShippingThreshold || 500;
  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - summary.subtotal
  );

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toastError("Please enter a coupon code");
      return;
    }

    setIsApplyingCoupon(true);
    // Simulate API call
    setTimeout(() => {
      if (couponCode.toUpperCase() === "SAVE10") {
        setAppliedCoupon({ code: couponCode.toUpperCase(), discount: 0.1 });
        toastSuccess("Coupon applied successfully!");
        setCouponCode("");
      } else {
        toastError("Invalid coupon code");
      }
      setIsApplyingCoupon(false);
    }, 1000);
  };

  const handleCheckout = () => {
    if (!canCheckout) {
      toastError("Please resolve stock issues before checkout");
      return;
    }

    if (!user && !settings.orderSettings.allowGuestCheckout) {
      toastError("Please login to checkout");
      router.push("/auth/login?redirect=/checkout");
      return;
    }

    router.push("/checkout");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <Card className="sticky top-4">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <Calculator className="h-5 w-5 text-primary" />
            Order Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stock Issues Warning */}
          {hasStockIssues && (
            <Alert variant="destructive" className="text-sm">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Some items have stock issues. Please review before checkout.
              </AlertDescription>
            </Alert>
          )}

          {/* Free Shipping Progress */}
          {settings.shipping.isEnabled && remainingForFreeShipping > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
                <Truck className="h-4 w-4" />
                <span>
                  Add {formatPrice(remainingForFreeShipping)} more for free
                  shipping!
                </span>
              </div>
              <div className="mt-2 w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      (summary.subtotal / freeShippingThreshold) * 100
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Price Breakdown */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal ({items.length} items)</span>
              <span className="font-medium">
                {formatPrice(summary.subtotal)}
              </span>
            </div>

            {/* Applied Coupon */}
            {appliedCoupon && (
              <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                <span className="flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5" />
                  Coupon ({appliedCoupon.code})
                </span>
                <span>-{formatPrice(discountAmount)}</span>
              </div>
            )}

            {/* Shipping */}
            {settings.shipping.isEnabled && (
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5" />
                  Shipping
                </span>
                {summary.shipping === 0 ? (
                  <Badge variant="secondary" className="text-xs">
                    FREE
                  </Badge>
                ) : (
                  <span className="font-medium">
                    {formatPrice(summary.shipping)}
                  </span>
                )}
              </div>
            )}

            {/* Tax */}
            {settings.tax.isEnabled && taxCalculation && (
              <>
                <div className="flex justify-between text-sm">
                  <button
                    onClick={() => setShowTaxDetails(!showTaxDetails)}
                    className="flex items-center gap-1 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                  >
                    <Info className="h-3.5 w-3.5" />
                    {taxCalculation.taxName} ({taxCalculation.taxRate}%)
                    <ChevronDown
                      className={cn(
                        "h-3 w-3 transition-transform",
                        showTaxDetails && "rotate-180"
                      )}
                    />
                  </button>
                  <span className="font-medium">
                    {formatPrice(taxCalculation.taxAmount)}
                  </span>
                </div>

                {/* Tax Details Dropdown */}
                <AnimatePresence>
                  {showTaxDetails && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-xs space-y-2"
                    >
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">
                          Taxable Amount
                        </span>
                        <span>{formatPrice(taxCalculation.basePrice)}</span>
                      </div>
                      {settings.shipping.shippingTaxable &&
                        summary.shipping > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-600 dark:text-gray-400">
                              Includes Shipping
                            </span>
                            <span>+{formatPrice(summary.shipping)}</span>
                          </div>
                        )}
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">
                          Tax Rate
                        </span>
                        <span>{taxCalculation.taxRate}%</span>
                      </div>
                      <Separator className="my-2" />
                      <div className="flex justify-between font-medium">
                        <span>{taxCalculation.taxName} Amount</span>
                        <span>{formatPrice(taxCalculation.taxAmount)}</span>
                      </div>
                      {settings.tax.taxIncluded && (
                        <p className="text-xs text-muted-foreground mt-2 italic">
                          * Tax is included in product prices
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

            {/* Savings */}
            {productSavings > 0 && (
              <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                <span>Product savings</span>
                <span>-{formatPrice(productSavings)}</span>
              </div>
            )}

            <Separator />

            {/* Total */}
            <div className="flex justify-between font-semibold text-lg">
              <span>Total</span>
              <div className="text-right">
                <span className="text-primary">{formatPrice(total)}</span>
                {totalSavings > 0 && (
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                    <Zap className="h-3 w-3 inline mr-1" />
                    Total savings: {formatPrice(totalSavings)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Coupon Code Section */}
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                className="w-full justify-between p-0 h-auto font-normal hover:bg-transparent"
              >
                <span className="flex items-center gap-2 text-sm">
                  <Gift className="h-4 w-4 text-primary" />
                  Have a coupon code?
                </span>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  disabled={!!appliedCoupon || isApplyingCoupon}
                  className="flex-1 text-sm"
                  onKeyPress={(e) => e.key === "Enter" && handleApplyCoupon()}
                />
                <Button
                  variant={appliedCoupon ? "secondary" : "outline"}
                  onClick={handleApplyCoupon}
                  disabled={!!appliedCoupon || isApplyingCoupon || !couponCode}
                  size="sm"
                >
                  {isApplyingCoupon ? (
                    <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : appliedCoupon ? (
                    <>
                      <Check className="h-4 w-4 mr-1" />
                      Applied
                    </>
                  ) : (
                    "Apply"
                  )}
                </Button>
              </div>
              {appliedCoupon ? (
                <Button
                  variant="link"
                  size="sm"
                  className="mt-2 p-0 h-auto text-xs text-destructive"
                  onClick={() => {
                    setAppliedCoupon(null);
                    toastSuccess("Coupon removed");
                  }}
                >
                  Remove coupon
                </Button>
              ) : (
                <p className="text-xs text-gray-500 mt-2">
                  Try{" "}
                  <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">
                    SAVE10
                  </code>{" "}
                  for 10% off
                </p>
              )}
            </CollapsibleContent>
          </Collapsible>

          {/* Checkout Button */}
          <Button
            size="lg"
            className="w-full group relative overflow-hidden"
            onClick={handleCheckout}
            disabled={!canCheckout}
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              <Lock className="h-4 w-4" />
              {hasStockIssues
                ? "Fix Stock Issues to Checkout"
                : "Proceed to Checkout"}
              {!hasStockIssues && (
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              )}
            </span>
          </Button>

          {/* Security Badges */}
          <div className="pt-4 space-y-3 border-t">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <ShieldCheck className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Secure Checkout</p>
                <p className="text-xs text-muted-foreground">
                  256-bit SSL Encryption
                </p>
              </div>
            </div>

            {settings.shipping.isEnabled && (
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Truck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Fast Delivery</p>
                  <p className="text-xs text-muted-foreground">
                    {summary.shipping === 0
                      ? "Free shipping applied!"
                      : `Free shipping over ${formatPrice(
                          freeShippingThreshold
                        )}`}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <CreditCard className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Multiple Payment Options</p>
                <p className="text-xs text-muted-foreground">
                  Cards, UPI, Wallets & More
                </p>
              </div>
            </div>
          </div>

          {/* Return Policy */}
          {settings.display && (
            <div className="text-xs text-center text-muted-foreground pt-2 border-t">
              <div className="flex items-center justify-center gap-1">
                <Package className="h-3.5 w-3.5" />
                Easy returns & exchanges
              </div>
            </div>
          )}

          {/* Guest User Notice */}
          {!user &&
            items.length > 0 &&
            settings.orderSettings.allowGuestCheckout && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-800"
              >
                <div className="flex gap-3">
                  <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                      Sign in for a better experience
                    </p>
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      Track orders, save addresses, and checkout faster
                    </p>
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 h-auto text-xs text-blue-600 dark:text-blue-400"
                      onClick={() => router.push("/auth/login?redirect=/cart")}
                    >
                      Sign in now →
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

          {/* Guest Checkout Not Allowed Notice */}
          {!user &&
            items.length > 0 &&
            !settings.orderSettings.allowGuestCheckout && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Please{" "}
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto"
                    onClick={() => router.push("/auth/login?redirect=/cart")}
                  >
                    sign in
                  </Button>{" "}
                  to proceed with checkout
                </AlertDescription>
              </Alert>
            )}

          {/* Price includes tax notice */}
          {settings.tax.isEnabled && settings.tax.displayTaxSeparately && (
            <p className="text-xs text-center text-muted-foreground">
              <Info className="h-3 w-3 inline mr-1" />
              Prices {settings.tax.taxIncluded ? "include" : "exclude"}{" "}
              {settings.tax.taxName}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
