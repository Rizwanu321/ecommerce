// app/(shop)/cart/components/modern-checkout-dialog.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useCartStore } from "@/store/cart.store";
import { useStoreSettings } from "@/contexts/store-settings-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package,
  CreditCard,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Shield,
  Zap,
  Gift,
  Clock,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";
import { cn } from "@/lib/utils";
import { ShippingStep } from "./checkout-steps/shipping-step";
import { PaymentStep } from "./checkout-steps/payment-step";
import { ReviewStep } from "./checkout-steps/review-step";
import { SuccessStep } from "./checkout-steps/success-step";
import toast from "react-hot-toast";

interface ModernCheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const steps = [
  { id: "shipping", title: "Delivery", icon: Package, color: "text-blue-500" },
  {
    id: "payment",
    title: "Payment",
    icon: CreditCard,
    color: "text-green-500",
  },
  {
    id: "review",
    title: "Review",
    icon: CheckCircle,
    color: "text-purple-500",
  },
];

export function ModernCheckoutDialog({
  open,
  onOpenChange,
}: ModernCheckoutDialogProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { items, clearCart } = useCartStore();
  const { settings } = useStoreSettings();

  const [currentStep, setCurrentStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [formData, setFormData] = useState({
    shipping: null as any,
    payment: null as any,
  });
  const [orderId, setOrderId] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (open && !user) {
      onOpenChange(false);
      router.push("/login?redirect=/cart");
    }
  }, [open, user, router, onOpenChange]);

  const handleNext = (data?: any) => {
    if (currentStep === 0) {
      setFormData((prev) => ({ ...prev, shipping: data }));
      setCurrentStep(1);
    } else if (currentStep === 1) {
      setFormData((prev) => ({ ...prev, payment: data }));
      setCurrentStep(2);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = (orderId: string) => {
    setOrderId(orderId);
    setCurrentStep(3); // Success step

    // Trigger confetti
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
    });

    clearCart();
  };

  const handleClose = () => {
    if (currentStep === 3 && orderId) {
      router.push(`/account/orders/${orderId}`);
    }
    onOpenChange(false);
    // Reset state
    setTimeout(() => {
      setCurrentStep(0);
      setFormData({ shipping: null, payment: null });
      setOrderId(null);
    }, 300);
  };

  const progress = ((currentStep + 1) / (steps.length + 1)) * 100;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl w-[95vw] h-[90vh] md:h-[85vh] p-0 flex flex-col overflow-hidden">
        {/* Fixed Header with Progress */}
        <div className="flex-shrink-0 relative">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 animate-gradient" />

          {/* Progress Bar */}
          <div className="relative">
            <Progress value={progress} className="h-1.5" />

            {/* Step Indicators - Hidden on mobile for more space */}
            <div className="hidden sm:flex absolute inset-0 items-center justify-between px-8">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const isActive = index === currentStep;
                const isCompleted = index < currentStep;

                return (
                  <motion.div
                    key={step.id}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      animate={{
                        scale: isActive ? 1.1 : 1,
                        backgroundColor:
                          isActive || isCompleted
                            ? "rgb(99 102 241)"
                            : "rgb(229 231 235)",
                      }}
                      className={cn(
                        "w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg",
                        isActive && "ring-4 ring-primary/20"
                      )}
                    >
                      {isCompleted ? (
                        <CheckCircle className="h-5 w-5 md:h-6 md:w-6 text-white" />
                      ) : (
                        <Icon
                          className={cn(
                            "h-5 w-5 md:h-6 md:w-6",
                            isActive ? "text-white" : "text-gray-500"
                          )}
                        />
                      )}
                    </motion.div>
                    <span
                      className={cn(
                        "text-xs md:text-sm font-medium mt-2",
                        isActive ? "text-primary" : "text-muted-foreground"
                      )}
                    >
                      {step.title}
                    </span>
                  </motion.div>
                );
              })}

              {/* Success Step Indicator */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex flex-col items-center"
              >
                <motion.div
                  animate={{
                    scale: currentStep === 3 ? 1.1 : 1,
                    backgroundColor:
                      currentStep === 3 ? "rgb(34 197 94)" : "rgb(229 231 235)",
                  }}
                  className={cn(
                    "w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg",
                    currentStep === 3 && "ring-4 ring-green-500/20"
                  )}
                >
                  <Sparkles
                    className={cn(
                      "h-5 w-5 md:h-6 md:w-6",
                      currentStep === 3 ? "text-white" : "text-gray-500"
                    )}
                  />
                </motion.div>
                <span
                  className={cn(
                    "text-xs md:text-sm font-medium mt-2",
                    currentStep === 3
                      ? "text-green-500"
                      : "text-muted-foreground"
                  )}
                >
                  Success
                </span>
              </motion.div>
            </div>
          </div>

          {/* Header Title */}
          <DialogHeader className="relative px-4 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
            <div className="flex items-center justify-between pr-10">
              <div>
                <DialogTitle className="text-xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent">
                  {currentStep === 0 && "Where should we deliver?"}
                  {currentStep === 1 && "How would you like to pay?"}
                  {currentStep === 2 && "Review your order"}
                  {currentStep === 3 && "Order confirmed!"}
                </DialogTitle>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  {currentStep === 0 && "Enter your delivery information"}
                  {currentStep === 1 && "Choose your payment method"}
                  {currentStep === 2 && "Make sure everything looks good"}
                  {currentStep === 3 && `Order #${orderId}`}
                </p>
              </div>

              {/* Trust Badges - Hidden on mobile */}
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Shield className="h-4 w-4 text-green-500" />
                  <span>Secure</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Zap className="h-4 w-4 text-yellow-500" />
                  <span>Fast</span>
                </div>
              </div>
            </div>
          </DialogHeader>

          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2 md:right-4 md:top-4 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 z-10"
            onClick={handleClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 md:py-6">
          <AnimatePresence mode="wait">
            {currentStep === 0 && (
              <motion.div
                key="shipping"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.3 }}
              >
                <ShippingStep
                  onNext={handleNext}
                  initialData={formData.shipping}
                />
              </motion.div>
            )}

            {currentStep === 1 && (
              <motion.div
                key="payment"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.3 }}
              >
                <PaymentStep
                  onNext={handleNext}
                  onBack={handleBack}
                  initialData={formData.payment}
                />
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div
                key="review"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.3 }}
              >
                <ReviewStep
                  shippingData={formData.shipping}
                  paymentData={formData.payment}
                  onBack={handleBack}
                  onComplete={handleComplete}
                  isProcessing={isProcessing}
                  onProcessingChange={setIsProcessing}
                />
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, type: "spring" }}
              >
                <SuccessStep orderId={orderId!} onClose={handleClose} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Fixed Footer - Promo banner */}
        {currentStep < 3 && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            className="flex-shrink-0 border-t bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-3 md:p-4"
          >
            <div className="flex items-center justify-center gap-2 text-xs md:text-sm">
              <Gift className="h-4 w-4 text-purple-600 dark:text-purple-400 flex-shrink-0" />
              <span className="font-medium text-purple-900 dark:text-purple-300 text-center">
                Free shipping on orders over{" "}
                {settings?.shipping?.freeShippingThreshold || 500}!
              </span>
            </div>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  );
}
