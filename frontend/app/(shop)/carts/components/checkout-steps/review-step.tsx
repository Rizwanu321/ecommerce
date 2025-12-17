// app/(shop)/cart/components/checkout-steps/review-step.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  MapPin,
  CreditCard,
  Package,
  ChevronLeft,
  ShoppingBag,
  Loader2,
  Info,
  Edit2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { StripePaymentDialog } from "./stripe-payment-dialog";

interface ReviewStepProps {
  shippingData: any;
  paymentData: any;
  onBack: () => void;
  onComplete: (orderId: string) => void;
  isProcessing: boolean;
  onProcessingChange: (processing: boolean) => void;
}

export function ReviewStep({
  shippingData,
  paymentData,
  onBack,
  onComplete,
  isProcessing,
  onProcessingChange,
}: ReviewStepProps) {
  const router = useRouter();
  const { items, getCartTotal } = useCartStore();
  const { settings, formatPrice, calculateTax } = useStoreSettings();
  const [showStripePayment, setShowStripePayment] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  const subtotal = getCartTotal();
  const shippingPrice =
    shippingData.shippingMethod === "standard"
      ? settings?.shipping?.defaultShippingCost || 0
      : shippingData.shippingMethod === "express"
      ? 15
      : 35;

  const taxCalc = settings?.tax?.isEnabled
    ? calculateTax(
        subtotal + (settings?.shipping?.shippingTaxable ? shippingPrice : 0)
      )
    : { taxAmount: 0 };

  const total = subtotal + shippingPrice + taxCalc.taxAmount;

  const handlePlaceOrder = async () => {
    onProcessingChange(true);

    const orderData = {
      orderItems: items.map((item) => ({
        product: item.product._id,
        name: item.product.name,
        quantity: item.quantity,
        price: item.product.price,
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
      paymentMethod: paymentData.method,
      itemsPrice: subtotal,
      taxPrice: taxCalc.taxAmount,
      shippingPrice,
      totalPrice: total,
    };

    try {
      const { data } = await api.post("/orders", orderData);
      setOrderId(data.order._id);

      if (paymentData.method === "stripe") {
        setShowStripePayment(true);
      } else if (paymentData.method === "cod") {
        await api.post(`/orders/${data.order._id}/confirm`);
        onComplete(data.order._id);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to place order");
      onProcessingChange(false);
    }
  };

  const handleStripeSuccess = () => {
    if (orderId) {
      onComplete(orderId);
    }
  };

  const handleStripeError = () => {
    setShowStripePayment(false);
    setOrderId(null);
    onProcessingChange(false);
  };

  if (showStripePayment && orderId) {
    return (
      <StripePaymentDialog
        orderId={orderId}
        totalAmount={total}
        onSuccess={handleStripeSuccess}
        onError={handleStripeError}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Order Items */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            Order Items ({items.length})
          </h3>
          <Badge variant="secondary">{formatPrice(subtotal)}</Badge>
        </div>

        <div className="space-y-3 max-h-64 overflow-auto">
          {items.map((item, index) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-900/50"
            >
              <div className="relative w-16 h-16 rounded-lg overflow-hidden">
                <Image
                  src={item.product.images[0]}
                  alt={item.product.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex-1">
                <p className="font-medium line-clamp-1">{item.product.name}</p>
                <p className="text-sm text-muted-foreground">
                  Qty: {item.quantity} × {formatPrice(item.product.price)}
                </p>
              </div>
              <p className="font-medium">
                {formatPrice(item.product.price * item.quantity)}
              </p>
            </motion.div>
          ))}
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Shipping Info */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Delivery Address
            </h3>
            <Button variant="ghost" size="sm" onClick={() => onBack()}>
              <Edit2 className="h-3 w-3" />
            </Button>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-medium">{shippingData.fullName}</p>
            <p className="text-muted-foreground">{shippingData.address}</p>
            <p className="text-muted-foreground">
              {shippingData.city}, {shippingData.state} {shippingData.zipCode}
            </p>
            <p className="text-muted-foreground">{shippingData.phone}</p>
            <Separator className="my-3" />
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Delivery Speed</span>
              <Badge variant="outline" className="capitalize">
                {shippingData.shippingMethod}
              </Badge>
            </div>
          </div>
        </Card>

        {/* Payment Info */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Method
            </h3>
            <Button variant="ghost" size="sm" onClick={() => onBack()}>
              <Edit2 className="h-3 w-3" />
            </Button>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="font-medium">
                  {paymentData.method === "stripe"
                    ? "Credit/Debit Card"
                    : paymentData.method === "cod"
                    ? "Cash on Delivery"
                    : "PayPal"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {paymentData.method === "stripe"
                    ? "Secure payment with Stripe"
                    : paymentData.method === "cod"
                    ? "Pay when you receive"
                    : "Fast and secure"}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Order Summary */}
      <Card className="p-6">
        <h3 className="font-semibold text-lg mb-4">Order Summary</h3>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium">{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span className="font-medium">
              {shippingPrice === 0 ? "FREE" : formatPrice(shippingPrice)}
            </span>
          </div>
          {taxCalc.taxAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span className="font-medium">
                {formatPrice(taxCalc.taxAmount)}
              </span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between text-lg">
            <span className="font-semibold">Total</span>
            <span className="font-bold">{formatPrice(total)}</span>
          </div>
        </div>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={isProcessing}
          size="lg"
          className="gap-2"
        >
          <ChevronLeft className="h-5 w-5" />
          Back
        </Button>
        <Button
          onClick={handlePlaceOrder}
          disabled={isProcessing}
          size="lg"
          className="flex-1 gap-2"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Package className="h-5 w-5" />
              Place Order
            </>
          )}
        </Button>
      </div>

      {/* Trust Info */}
      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Info className="h-4 w-4" />
        <span>
          By placing this order, you agree to our terms and conditions
        </span>
      </div>
    </div>
  );
}
