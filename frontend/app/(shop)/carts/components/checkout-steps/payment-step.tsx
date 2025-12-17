// app/(shop)/cart/components/checkout-steps/payment-step.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  CreditCard,
  Wallet,
  Smartphone,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Shield,
  Lock,
  Zap,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PaymentStepProps {
  onNext: (data: any) => void;
  onBack: () => void;
  initialData?: any;
}

export function PaymentStep({ onNext, onBack, initialData }: PaymentStepProps) {
  const [paymentMethod, setPaymentMethod] = useState(
    initialData?.method || "stripe"
  );

  const paymentMethods = [
    {
      id: "stripe",
      name: "Credit/Debit Card",
      description: "Pay securely with Stripe",
      icon: CreditCard,
      gradient: "from-blue-500 to-blue-600",
      features: ["Instant payment", "Secure checkout", "All major cards"],
      badge: "Recommended",
      disabled: false,
    },
    {
      id: "paypal",
      name: "PayPal",
      description: "Pay with your PayPal account",
      icon: Wallet,
      gradient: "from-yellow-500 to-yellow-600",
      features: ["Buyer protection", "Fast checkout", "No card needed"],
      badge: "Coming Soon",
      disabled: true,
    },
    {
      id: "gpay",
      name: "Google Pay",
      description: "Quick payment with Google",
      icon: Smartphone,
      gradient: "from-green-500 to-green-600",
      features: ["One-tap payment", "Saved cards", "Rewards eligible"],
      badge: "Coming Soon",
      disabled: true,
    },
    {
      id: "cod",
      name: "Cash on Delivery",
      description: "Pay when you receive",
      icon: DollarSign,
      gradient: "from-gray-500 to-gray-600",
      features: ["No prepayment", "Pay at doorstep", "Cash or card"],
      disabled: false,
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext({ method: paymentMethod });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
        <div className="grid gap-4">
          {paymentMethods.map((method, index) => {
            const Icon = method.icon;
            return (
              <motion.div
                key={method.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Label
                  htmlFor={method.id}
                  className={cn(
                    "relative group cursor-pointer",
                    method.disabled && "cursor-not-allowed opacity-60"
                  )}
                >
                  <div
                    className={cn(
                      "relative p-6 rounded-2xl border-2 transition-all overflow-hidden",
                      !method.disabled && "hover:shadow-lg",
                      paymentMethod === method.id && !method.disabled
                        ? "border-primary bg-primary/5"
                        : "border-gray-200 dark:border-gray-800",
                      !method.disabled &&
                        "hover:border-gray-300 dark:hover:border-gray-700"
                    )}
                  >
                    <RadioGroupItem
                      value={method.id}
                      id={method.id}
                      className="sr-only"
                      disabled={method.disabled}
                    />

                    {/* Background Gradient */}
                    <div
                      className={cn(
                        "absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity",
                        method.gradient,
                        paymentMethod === method.id &&
                          !method.disabled &&
                          "opacity-5"
                      )}
                    />

                    <div className="relative z-10">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <div
                            className={cn(
                              "w-14 h-14 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-lg",
                              method.gradient
                            )}
                          >
                            <Icon className="h-7 w-7 text-white" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg flex items-center gap-2">
                              {method.name}
                              {method.badge && (
                                <Badge
                                  variant={
                                    method.badge === "Recommended"
                                      ? "default"
                                      : "secondary"
                                  }
                                  className="text-xs"
                                >
                                  {method.badge}
                                </Badge>
                              )}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {method.description}
                            </p>
                          </div>
                        </div>

                        {paymentMethod === method.id && !method.disabled && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-7 h-7 bg-primary rounded-full flex items-center justify-center"
                          >
                            <Check className="h-4 w-4 text-white" />
                          </motion.div>
                        )}
                      </div>

                      {/* Features */}
                      <div className="flex flex-wrap gap-3">
                        {method.features.map((feature, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-1.5 text-sm text-muted-foreground"
                          >
                            <div className="w-1 h-1 bg-muted-foreground rounded-full" />
                            {feature}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Label>
              </motion.div>
            );
          })}
        </div>
      </RadioGroup>

      {/* Security Badge */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="flex items-center justify-center gap-6 py-4 px-6 bg-green-50 dark:bg-green-950/20 rounded-xl"
      >
        <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
          <Shield className="h-5 w-5" />
          <span className="text-sm font-medium">SSL Secured</span>
        </div>
        <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
          <Lock className="h-5 w-5" />
          <span className="text-sm font-medium">PCI Compliant</span>
        </div>
        <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
          <Zap className="h-5 w-5" />
          <span className="text-sm font-medium">Instant Processing</span>
        </div>
      </motion.div>

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          size="lg"
          className="gap-2"
        >
          <ChevronLeft className="h-5 w-5" />
          Back
        </Button>
        <Button type="submit" size="lg" className="flex-1 gap-2">
          Review Order
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </form>
  );
}
