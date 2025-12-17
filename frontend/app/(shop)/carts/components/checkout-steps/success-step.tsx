// app/(shop)/cart/components/checkout-steps/success-step.tsx
"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import {
  CheckCircle,
  Package,
  Truck,
  Mail,
  ArrowRight,
  Copy,
  Share2,
} from "lucide-react";
import { useEffect } from "react";
import confetti from "canvas-confetti";
import toast from "react-hot-toast";

interface SuccessStepProps {
  orderId: string;
  onClose: () => void;
}

export function SuccessStep({ orderId, onClose }: SuccessStepProps) {
  const router = useRouter();

  useEffect(() => {
    // Trigger confetti on mount
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(function () {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
      });
    }, 250);

    return () => clearInterval(interval);
  }, []);

  const copyOrderId = () => {
    navigator.clipboard.writeText(orderId);
    toast.success("Order ID copied!");
  };

  const shareOrder = () => {
    if (navigator.share) {
      navigator.share({
        title: "My Order",
        text: `Check out my order #${orderId}`,
        url: `${window.location.origin}/account/orders/${orderId}`,
      });
    } else {
      copyOrderId();
    }
  };

  return (
    <div className="space-y-6 text-center py-6">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", duration: 0.5 }}
      >
        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <h2 className="text-3xl font-bold">Thank You!</h2>
        <p className="text-lg text-muted-foreground">
          Your order has been successfully placed
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="p-6 bg-gray-50 dark:bg-gray-900/50">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">Order ID</span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={copyOrderId}
                className="h-8 w-8"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={shareOrder}
                className="h-8 w-8"
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <p className="font-mono text-lg font-semibold">{orderId}</p>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <Card className="p-4 text-center">
          <Package className="h-8 w-8 mx-auto mb-2 text-blue-600" />
          <p className="font-medium">Order Confirmed</p>
          <p className="text-sm text-muted-foreground">
            We're preparing your items
          </p>
        </Card>

        <Card className="p-4 text-center">
          <Truck className="h-8 w-8 mx-auto mb-2 text-purple-600" />
          <p className="font-medium">Fast Delivery</p>
          <p className="text-sm text-muted-foreground">
            Track your order anytime
          </p>
        </Card>

        <Card className="p-4 text-center">
          <Mail className="h-8 w-8 mx-auto mb-2 text-green-600" />
          <p className="font-medium">Email Sent</p>
          <p className="text-sm text-muted-foreground">
            Check your inbox for details
          </p>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="space-y-3 pt-4"
      >
        <Button
          onClick={() => {
            onClose();
            router.push(`/account/orders/${orderId}`);
          }}
          size="lg"
          className="w-full gap-2"
        >
          View Order Details
          <ArrowRight className="h-5 w-5" />
        </Button>

        <Button
          onClick={() => {
            onClose();
            router.push("/");
          }}
          variant="outline"
          size="lg"
          className="w-full"
        >
          Continue Shopping
        </Button>
      </motion.div>
    </div>
  );
}
