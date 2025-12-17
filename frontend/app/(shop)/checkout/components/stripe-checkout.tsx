// app/(shop)/checkout/components/stripe-checkout.tsx
"use client";

import { useEffect, useState } from "react";
import {
  PaymentElement,
  Elements,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, CheckCircle, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);

interface StripeCheckoutFormProps {
  orderId: string;
  onSuccess: () => void;
  onError: (error: string) => void;
}

function CheckoutForm({
  orderId,
  onSuccess,
  onError,
}: StripeCheckoutFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Poll for payment status after redirect
  useEffect(() => {
    if (!stripe) return;

    // Check if we're returning from a redirect
    const clientSecret = new URLSearchParams(window.location.search).get(
      "payment_intent_client_secret"
    );

    if (clientSecret) {
      setIsPolling(true);
      checkPaymentStatus();
    }
  }, [stripe]);

  const checkPaymentStatus = async () => {
    try {
      const { data } = await api.get(`/payment/status/${orderId}`);

      if (data.isPaid) {
        setMessage("Payment successful! Redirecting...");
        setTimeout(onSuccess, 2000);
      } else if (data.paymentStatus === "failed") {
        setMessage("Payment failed. Please try again.");
        setIsPolling(false);
      } else {
        // Continue polling
        setTimeout(checkPaymentStatus, 2000);
      }
    } catch (error) {
      console.error("Error checking payment status:", error);
      setIsPolling(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/payment-status?orderId=${orderId}`,
        },
      });

      if (error) {
        if (error.type === "card_error" || error.type === "validation_error") {
          setMessage(error.message || "An error occurred.");
        } else {
          setMessage("An unexpected error occurred.");
        }
        onError(error.message || "Payment failed");
      }
    } catch (err) {
      setMessage("An unexpected error occurred.");
      onError("Payment failed");
    } finally {
      setIsLoading(false);
    }
  };

  if (isPolling) {
    return (
      <div className="text-center py-12">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring" }}
          className="relative inline-block mb-6"
        >
          <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full"></div>
          <div className="relative p-4 bg-white dark:bg-gray-900 rounded-full">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        </motion.div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">
          Processing Your Payment
        </h3>
        <p className="text-sm text-muted-foreground">
          Please wait while we confirm your transaction...
        </p>
        <div className="mt-4 flex justify-center gap-1">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 bg-primary rounded-full"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Stripe Payment Element with Enhanced Container */}
      <div className="relative p-5 bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
        <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 bg-green-100 dark:bg-green-900/30 rounded-full">
          <Lock className="h-3 w-3 text-green-600 dark:text-green-400" />
          <span className="text-xs font-bold text-green-700 dark:text-green-300">Secure</span>
        </div>
        <PaymentElement
          options={{
            layout: "tabs",
            defaultValues: {
              billingDetails: {
                email: "",
              },
            },
          }}
        />
      </div>

      {/* Message Display */}
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Alert
            variant={message.includes("successful") ? "default" : "destructive"}
            className={cn(
              "border-2",
              message.includes("successful") 
                ? "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800" 
                : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800"
            )}
          >
            {message.includes("successful") ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
            <AlertDescription className="font-medium">{message}</AlertDescription>
          </Alert>
        </motion.div>
      )}

      {/* Pay Button - Amazon/Flipkart Style */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Button
          type="submit"
          disabled={!stripe || !elements || isLoading}
          className="w-full h-14 text-base font-bold shadow-xl hover:shadow-2xl transition-all bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
          size="lg"
        >
          {isLoading ? (
            <div className="flex items-center gap-3">
              <div className="h-5 w-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
              <span>Processing Payment...</span>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5" />
              <span>Pay Securely Now</span>
              <motion.span
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                →
              </motion.span>
            </div>
          )}
        </Button>
      </motion.div>

      {/* Security Badges */}
      <div className="flex items-center justify-center gap-6 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded">
            <Lock className="h-3 w-3 text-green-600 dark:text-green-400" />
          </div>
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
            256-bit SSL
          </span>
        </div>
        <div className="h-4 w-px bg-gray-300 dark:bg-gray-700"></div>
        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
            PCI Compliant
          </span>
        </div>
      </div>
    </form>
  );
}

interface StripeCheckoutProps {
  orderId: string;
  totalAmount: number;
  onSuccess: () => void;
  onError: () => void;
}

export function StripeCheckout({
  orderId,
  totalAmount,
  onSuccess,
  onError,
}: StripeCheckoutProps) {
  const [clientSecret, setClientSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    api
      .post("/payment/create-intent", { orderId })
      .then(({ data }) => {
        if (isMounted) {
          setClientSecret(data.clientSecret);
          setLoading(false);
        }
      })
      .catch((error) => {
        if (isMounted) {
          const errorMessage =
            error.response?.data?.message || "Failed to initialize payment";
          setError(errorMessage);
          toast.error(errorMessage);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  const appearance = {
    theme: "stripe" as const,
    variables: {
      colorPrimary: "#6366f1",
      colorBackground: "#ffffff",
      colorText: "#1f2937",
      colorDanger: "#ef4444",
      fontFamily: "system-ui, sans-serif",
      spacingUnit: "4px",
      borderRadius: "8px",
    },
  };

  const options = {
    clientSecret,
    appearance,
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring" }}
          className="relative mb-6"
        >
          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full"></div>
          <div className="relative p-5 bg-white dark:bg-gray-900 rounded-full shadow-xl">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        </motion.div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">
          Initializing Secure Payment
        </h3>
        <p className="text-sm text-muted-foreground">Setting up your payment gateway...</p>
        <div className="mt-4 flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 bg-primary rounded-full"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !clientSecret) {
    return (
      <div className="text-center py-12">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring" }}
          className="relative inline-block mb-6"
        >
          <div className="absolute inset-0 bg-red-400/20 blur-xl rounded-full"></div>
          <div className="relative p-4 bg-white dark:bg-gray-900 rounded-full shadow-xl border-4 border-red-100 dark:border-red-900">
            <AlertCircle className="h-16 w-16 text-red-500" />
          </div>
        </motion.div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          Payment Initialization Failed
        </h3>
        <p className="text-sm text-red-600 dark:text-red-400 mb-6 max-w-md mx-auto">
          {error || "We couldn't initialize the payment. Please try again."}
        </p>
        <Button 
          onClick={onError} 
          variant="outline"
          className="border-2 hover:bg-gray-100 dark:hover:bg-gray-800 shadow-lg hover:shadow-xl transition-all"
        >
          Go Back & Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <Elements options={options} stripe={stripePromise}>
        <CheckoutForm
          orderId={orderId}
          onSuccess={onSuccess}
          onError={(error) => {
            toast.error(error);
            onError();
          }}
        />
      </Elements>
    </div>
  );
}
