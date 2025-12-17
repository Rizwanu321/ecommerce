// app/(shop)/checkout/components/checkout-form.tsx
"use client";

import { useState } from "react";
import { ShippingForm } from "./shipping-form";
import { PaymentForm } from "./payment-form";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Package, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

interface CheckoutFormProps {
  isProcessing: boolean;
  onProcessingChange: (processing: boolean) => void;
}

export function CheckoutForm({
  isProcessing,
  onProcessingChange,
}: CheckoutFormProps) {
  const [step, setStep] = useState(1);
  const [shippingData, setShippingData] = useState<any>(null);

  const handleShippingComplete = (data: any) => {
    setShippingData(data);
    setStep(2);
  };

  const steps = [
    { number: 1, title: "Shipping", icon: Package },
    { number: 2, title: "Payment", icon: CreditCard },
  ];

  return (
    <div className="space-y-6">
      {/* Progress Steps - Amazon/Flipkart Style */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg"
      >
        <div className="flex items-center justify-between max-w-xl mx-auto">
          {steps.map((s, index) => (
            <div key={s.number} className="flex items-center flex-1">
              {/* Step Circle */}
              <div className="flex flex-col items-center flex-1">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: index * 0.1, type: "spring" }}
                  className={cn(
                    "w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-bold text-base transition-all duration-300 shadow-lg",
                    step >= s.number
                      ? "bg-gradient-to-br from-primary to-blue-600 text-white ring-4 ring-primary/20 scale-110"
                      : "bg-gray-200 dark:bg-gray-800 text-gray-500"
                  )}
                >
                  {step > s.number ? (
                    <CheckCircle2 className="h-6 w-6 sm:h-7 sm:w-7" />
                  ) : (
                    <s.icon className="h-6 w-6 sm:h-7 sm:w-7" />
                  )}
                </motion.div>
                <span
                  className={cn(
                    "mt-2.5 text-xs sm:text-sm font-bold text-center",
                    step >= s.number 
                      ? "text-primary" 
                      : "text-gray-500"
                  )}
                >
                  {s.title}
                </span>
                {step === s.number && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    className="mt-1 h-1 bg-gradient-to-r from-primary to-blue-600 rounded-full"
                  />
                )}
              </div>

              {/* Connecting Line */}
              {index < steps.length - 1 && (
                <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-800 mx-3 sm:mx-4 relative rounded-full overflow-hidden -mt-10">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: step > s.number ? "100%" : "0%" }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    className="absolute inset-0 bg-gradient-to-r from-primary to-blue-600 rounded-full"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Forms */}
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="shipping"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <ShippingForm onComplete={handleShippingComplete} />
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="payment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <PaymentForm
              shippingData={shippingData}
              onBack={() => setStep(1)}
              isProcessing={isProcessing}
              onProcessingChange={onProcessingChange}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
