"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { User, ShoppingBag, Truck, CreditCard } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function GuestCheckoutPrompt() {
  const router = useRouter();

  const benefits = [
    {
      icon: ShoppingBag,
      title: "Save Your Cart",
      description: "Your items will be saved for future visits",
    },
    {
      icon: Truck,
      title: "Track Orders",
      description: "Real-time updates on your order status",
    },
    {
      icon: CreditCard,
      title: "Faster Checkout",
      description: "Save addresses and payment methods",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <Card className="max-w-md w-full p-6 bg-white dark:bg-gray-900">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <User className="h-8 w-8 text-primary" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Sign in to Checkout
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Create an account or sign in to complete your purchase
            </p>
          </div>

          <div className="space-y-3 py-4">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-start gap-3 text-left">
                <benefit.icon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {benefit.title}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {benefit.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <Button
              onClick={() => router.push("/login?redirect=/checkout")}
              className="w-full"
              size="lg"
            >
              Sign In
            </Button>

            <Button
              onClick={() => router.push("/register?redirect=/checkout")}
              variant="outline"
              className="w-full"
              size="lg"
            >
              Create Account
            </Button>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Already have an account?{" "}
            <Link
              href="/login?redirect=/checkout"
              className="text-primary hover:underline"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </Card>
    </motion.div>
  );
}
