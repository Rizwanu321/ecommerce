// app/(shop)/checkout/payment-status/page.tsx
"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useCartStore } from "@/store/cart.store";

function PaymentStatusContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const [status, setStatus] = useState<
    "loading" | "success" | "failed" | "error"
  >("loading");
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const { clearCart } = useCartStore();

  useEffect(() => {
    if (!orderId) {
      router.push("/");
      return;
    }

    checkPaymentStatus();
  }, [orderId]);

  const checkPaymentStatus = async () => {
    let attempts = 0;
    const maxAttempts = 10;

    const pollStatus = async () => {
      try {
        const { data } = await api.get(`/payment/status/${orderId}`);

        if (data.isPaid) {
          setStatus("success");
          setOrderDetails({ orderNumber: orderId });
          clearCart();

          // Redirect to success page after a delay
          setTimeout(() => {
            router.push(`/checkout/success?orderId=${orderId}`);
          }, 2000);
        } else if (
          data.paymentStatus === "failed" ||
          data.paymentStatus === "canceled"
        ) {
          setStatus("failed");
        } else if (attempts < maxAttempts) {
          attempts++;
          setTimeout(pollStatus, 2000);
        } else {
          setStatus("error");
        }
      } catch (error) {
        console.error("Error checking payment status:", error);
        if (attempts < maxAttempts) {
          attempts++;
          setTimeout(pollStatus, 2000);
        } else {
          setStatus("error");
        }
      }
    };

    pollStatus();
  };

  const handleRetry = () => {
    router.push("/checkout");
  };

  return (
    <div className="container max-w-2xl mx-auto py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-center text-2xl">
            Processing Your Payment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {status === "loading" && (
            <div className="text-center py-12">
              <Loader2 className="h-16 w-16 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-lg font-medium">Verifying your payment...</p>
              <p className="text-sm text-muted-foreground mt-2">
                This may take a few moments. Please don't close this page.
              </p>
            </div>
          )}

          {status === "success" && (
            <div className="text-center py-12">
              <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-500" />
              <h2 className="text-2xl font-bold mb-2">Payment Successful!</h2>
              <p className="text-muted-foreground mb-4">
                Your order has been confirmed. Redirecting to order details...
              </p>
              <div className="animate-pulse">
                <Loader2 className="h-6 w-6 animate-spin mx-auto" />
              </div>
            </div>
          )}

          {status === "failed" && (
            <div className="text-center py-12">
              <XCircle className="h-16 w-16 mx-auto mb-4 text-destructive" />
              <h2 className="text-2xl font-bold mb-2">Payment Failed</h2>
              <p className="text-muted-foreground mb-6">
                We couldn't process your payment. Please try again.
              </p>
              <div className="space-y-3">
                <Button onClick={handleRetry} className="w-full max-w-xs">
                  Try Again
                </Button>
                <Link href="/cart" className="block">
                  <Button variant="outline" className="w-full max-w-xs">
                    Return to Cart
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {status === "error" && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                We're having trouble verifying your payment status. Please check
                your email for confirmation or contact support.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentStatusPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-16 flex justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Checking Payment Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center text-muted-foreground">
              Please wait while we verify your payment...
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <PaymentStatusContent />
    </Suspense>
  );
}
