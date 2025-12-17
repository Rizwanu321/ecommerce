// app/(shop)/cart/components/checkout-steps/stripe-payment-dialog.tsx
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
import { Card } from "@/components/ui/card";
import { Loader2, AlertCircle, Shield, Lock } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);

interface StripePaymentFormProps {
  orderId: string;
  onSuccess: () => void;
  onError: (error: string) => void;
}

function PaymentForm({ orderId, onSuccess, onError }: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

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
        redirect: "if_required",
      });

      if (error) {
        setMessage(error.message || "An error occurred.");
        onError(error.message || "Payment failed");
      } else {
        // Payment succeeded
        onSuccess();
      }
    } catch (err) {
      setMessage("An unexpected error occurred.");
      onError("Payment failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="p-6">
        <PaymentElement
          options={{
            layout: "tabs",
          }}
        />
      </Card>

      {message && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => onError("Payment cancelled")}
          disabled={isLoading}
          className="gap-2"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!stripe || !elements || isLoading}
          className="flex-1 gap-2"
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Lock className="h-5 w-5" />
              Pay Now
            </>
          )}
        </Button>
      </div>

      <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <Shield className="h-4 w-4 text-green-600" />
          <span>Secure Payment</span>
        </div>
        <div className="flex items-center gap-1">
          <Lock className="h-4 w-4 text-blue-600" />
          <span>SSL Encrypted</span>
        </div>
      </div>
    </form>
  );
}

interface StripePaymentDialogProps {
  orderId: string;
  totalAmount: number;
  onSuccess: () => void;
  onError: () => void;
}

export function StripePaymentDialog({
  orderId,
  totalAmount,
  onSuccess,
  onError,
}: StripePaymentDialogProps) {
  const [clientSecret, setClientSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .post("/payment/create-intent", { orderId })
      .then(({ data }) => {
        setClientSecret(data.clientSecret);
        setLoading(false);
      })
      .catch((error) => {
        const errorMessage =
          error.response?.data?.message || "Failed to initialize payment";
        setError(errorMessage);
        toast.error(errorMessage);
        setLoading(false);
      });
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">
            Initializing secure payment...
          </p>
        </motion.div>
      </div>
    );
  }

  if (error || !clientSecret) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <p className="text-destructive mb-4">
          {error || "Failed to initialize payment"}
        </p>
        <Button onClick={onError} variant="outline">
          Go Back
        </Button>
      </div>
    );
  }

  const appearance = {
    theme: "stripe" as const,
    variables: {
      colorPrimary: "#6366f1",
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold">Complete Your Payment</h3>
        <p className="text-muted-foreground">
          Enter your payment details to complete your order
        </p>
      </div>

      <Elements
        options={{
          clientSecret,
          appearance,
        }}
        stripe={stripePromise}
      >
        <PaymentForm
          orderId={orderId}
          onSuccess={onSuccess}
          onError={(error) => {
            toast.error(error);
            onError();
          }}
        />
      </Elements>
    </motion.div>
  );
}
