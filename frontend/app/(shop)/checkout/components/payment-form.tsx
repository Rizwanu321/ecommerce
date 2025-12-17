// app/(shop)/checkout/components/payment-form.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  CreditCard,
  DollarSign,
  Wallet,
  Smartphone,
  ArrowLeft,
  Lock,
  Check,
} from "lucide-react";
import { StripeCheckout } from "./stripe-checkout";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

interface PaymentFormProps {
  shippingData: any;
  onBack: () => void;
  isProcessing: boolean;
  onProcessingChange: (processing: boolean) => void;
}

export function PaymentForm({
  shippingData,
  onBack,
  isProcessing,
  onProcessingChange,
}: PaymentFormProps) {
  const router = useRouter();
  const { items, clearCart } = useCartStore();
  const { settings, calculateTax } = useStoreSettings();
  const [paymentMethod, setPaymentMethod] = useState("stripe");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [showStripeCheckout, setShowStripeCheckout] = useState(false);

  const paymentMethods = [
    {
      id: "stripe",
      name: "Credit/Debit Card",
      description: "Pay securely with your card",
      icon: CreditCard,
      color: "text-blue-600",
      badge: "Popular",
    },

    {
      id: "paypal",
      name: "PayPal",
      description: "Fast and secure payment",
      icon: Wallet,
      color: "text-blue-500",
      disabled: true,
      badge: "Coming Soon",
    },
    {
      id: "gpay",
      name: "Google Pay",
      description: "Pay with your Google account",
      icon: Smartphone,
      color: "text-green-600",
      disabled: true,
      badge: "Coming Soon",
    },
    {
      id: "cod",
      name: "Cash on Delivery",
      description: "Pay when you receive",
      icon: DollarSign,
      color: "text-gray-600",
    },
  ];

  const createOrder = async () => {
    onProcessingChange(true);

    // Calculate subtotal from items (use effective price)
    const subtotal = items.reduce((sum, item) => {
      const price = item.effectivePrice || item.variant?.price || item.product.price;
      return sum + (price * item.quantity);
    }, 0);

    // Shipping calculation based on settings
    const freeShippingThreshold = settings?.shipping?.freeShippingThreshold || 500;
    const defaultShippingCost = settings?.shipping?.defaultShippingCost || 50;
    const shippingPrice = settings?.shipping?.isEnabled
      ? subtotal >= freeShippingThreshold
        ? 0
        : defaultShippingCost
      : 0;

    // Tax calculation using store settings
    let taxPrice = 0;
    let totalPrice = subtotal + shippingPrice;

    if (settings?.tax?.isEnabled) {
      if (settings.tax.taxIncluded) {
        // Tax is already included in product prices (subtotal)
        // Extract tax from subtotal
        const baseSubtotal = subtotal / (1 + settings.tax.defaultTaxRate / 100);
        const taxOnProducts = subtotal - baseSubtotal;
        
        // If shipping is taxable, calculate shipping with tax
        let shippingTax = 0;
        if (settings.shipping.shippingTaxable && shippingPrice > 0) {
          // Shipping tax needs to be added (shipping price doesn't include tax)
          shippingTax = (shippingPrice * settings.tax.defaultTaxRate) / 100;
        }
        
        taxPrice = taxOnProducts + shippingTax;
        totalPrice = subtotal + shippingPrice + shippingTax; // Add shipping tax if applicable
      } else {
        // Tax needs to be added
        const taxableAmount = subtotal + (settings.shipping.shippingTaxable ? shippingPrice : 0);
        const taxCalc = calculateTax(taxableAmount);
        taxPrice = taxCalc.taxAmount;
        totalPrice = subtotal + shippingPrice + taxPrice;
      }
    }

    const orderData = {
      orderItems: items.map((item) => ({
        product: item.product._id,
        name: item.product.name,
        quantity: item.quantity,
        price: item.effectivePrice || item.variant?.price || item.product.price,
        image: item.product.images[0],
        variant: item.variant,
      })),
      shippingAddress: {
        fullName: shippingData.fullName,
        email: shippingData.email,
        address: shippingData.address,
        city: shippingData.city,
        state: shippingData.state,
        zipCode: shippingData.zipCode,
        country: shippingData.country,
        phone: shippingData.phone,
      },
      paymentMethod,
      itemsPrice: subtotal,
      taxPrice,
      shippingPrice,
      totalPrice,
    };

    try {
      const { data } = await api.post("/orders", orderData);

      if (paymentMethod === "stripe") {
        setOrderId(data.order._id);
        setShowStripeCheckout(true);
      } else if (paymentMethod === "cod") {
        // For COD, confirm order immediately
        await api.post(`/orders/${data.order._id}/confirm`);
        clearCart();
        toast.success("Order placed successfully!");
        router.push(`/checkout/success?orderId=${data.order._id}`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to place order");
      onProcessingChange(false);
    }
  };

  const handleStripeSuccess = async () => {
    // The webhook will handle order confirmation
    // Just redirect to success page
    router.push(`/checkout/success?orderId=${orderId}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createOrder();
  };

  const handleStripeError = () => {
    setShowStripeCheckout(false);
    setOrderId(null);
    onProcessingChange(false);
  };

  // Calculate total for display (same logic as createOrder)
  const calculateTotal = () => {
    const subtotal = items.reduce((sum, item) => {
      const price = item.effectivePrice || item.variant?.price || item.product.price;
      return sum + (price * item.quantity);
    }, 0);

    const freeShippingThreshold = settings?.shipping?.freeShippingThreshold || 500;
    const defaultShippingCost = settings?.shipping?.defaultShippingCost || 50;
    const shippingPrice = settings?.shipping?.isEnabled
      ? subtotal >= freeShippingThreshold
        ? 0
        : defaultShippingCost
      : 0;

    let totalPrice = subtotal + shippingPrice;

    if (settings?.tax?.isEnabled) {
      if (settings.tax.taxIncluded) {
        // Tax included - only add shipping tax if applicable
        if (settings.shipping.shippingTaxable && shippingPrice > 0) {
          const shippingTax = (shippingPrice * settings.tax.defaultTaxRate) / 100;
          totalPrice = subtotal + shippingPrice + shippingTax;
        }
      } else {
        // Tax excluded - add tax on top
        const taxableAmount = subtotal + (settings.shipping.shippingTaxable ? shippingPrice : 0);
        const taxCalc = calculateTax(taxableAmount);
        totalPrice = subtotal + shippingPrice + taxCalc.taxAmount;
      }
    }

    return totalPrice;
  };

  if (showStripeCheckout && orderId) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Card className="border-2 shadow-2xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-b-2">
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg shadow-sm">
                <Lock className="h-6 w-6 text-white" />
              </div>
              <div>
                <span className="text-xl">Secure Payment</span>
                <p className="text-xs text-muted-foreground font-normal mt-0.5">
                  256-bit SSL encrypted payment
                </p>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            <StripeCheckout
              orderId={orderId}
              totalAmount={calculateTotal()}
              onSuccess={handleStripeSuccess}
              onError={handleStripeError}
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleStripeError}
              className="w-full border-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel & Go Back
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="border-2 shadow-lg overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 border-b-2">
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg shadow-sm">
                <Wallet className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl">Choose Payment Method</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
              <div className="space-y-3">
                {paymentMethods.map((method, idx) => (
                  <motion.div
                    key={method.id}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    whileHover={{ scale: method.disabled ? 1 : 1.01, x: method.disabled ? 0 : 4 }}
                    whileTap={{ scale: method.disabled ? 1 : 0.99 }}
                  >
                    <Label
                      htmlFor={method.id}
                      className={cn(
                        "flex items-center justify-between p-5 rounded-xl border-2 transition-all duration-200",
                        method.disabled
                          ? "opacity-50 cursor-not-allowed bg-gray-100/50 dark:bg-gray-900/50"
                          : "cursor-pointer shadow-sm hover:shadow-md",
                        paymentMethod === method.id && !method.disabled
                          ? "border-primary bg-gradient-to-r from-primary/10 to-blue-500/10 shadow-lg ring-2 ring-primary/30"
                          : "border-gray-200 dark:border-gray-800 hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                      )}
                    >
                      <div className="flex items-center space-x-4">
                        <RadioGroupItem
                          value={method.id}
                          id={method.id}
                          disabled={method.disabled}
                        />
                        <div className={cn(
                          "p-3 rounded-xl transition-all",
                          paymentMethod === method.id && !method.disabled
                            ? "bg-gradient-to-br from-primary/20 to-blue-500/20"
                            : "bg-gray-100 dark:bg-gray-800"
                        )}>
                          <method.icon className={cn(
                            "h-6 w-6",
                            paymentMethod === method.id && !method.disabled ? "text-primary" : method.color
                          )} />
                        </div>
                        <div>
                          <p className="font-bold text-base text-gray-900 dark:text-gray-100">
                            {method.name}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {method.description}
                          </p>
                        </div>
                      </div>
                      {method.badge && (
                        <Badge
                          className={cn(
                            "text-xs font-bold",
                            method.badge === "Popular"
                              ? "bg-gradient-to-r from-primary to-blue-600 text-white border-0"
                              : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-0"
                          )}
                        >
                          {method.badge}
                        </Badge>
                      )}
                    </Label>
                  </motion.div>
                ))}
              </div>
            </RadioGroup>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex gap-4"
      >
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isProcessing}
          className="border-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all shadow-sm hover:shadow-md"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button 
          type="submit" 
          className="flex-1 h-12 text-base font-bold shadow-lg hover:shadow-xl transition-all bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90" 
          disabled={isProcessing}
        >
          {isProcessing ? (
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
              <span>Processing...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              <span>Place Secure Order</span>
              <Check className="h-5 w-5" />
            </div>
          )}
        </Button>
      </motion.div>
    </form>
  );
}
