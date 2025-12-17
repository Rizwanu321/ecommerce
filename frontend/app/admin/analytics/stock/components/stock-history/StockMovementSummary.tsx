// frontend/app/admin/analytics/stock/components/stock-history/StockMovementSummary.tsx
"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Package,
  TrendingUp,
  ShoppingCart,
} from "lucide-react";
import { motion } from "framer-motion";
import CountUp from "react-countup";

interface StockMovementSummaryProps {
  data: any;
  isLoading: boolean;
}

export function StockMovementSummary({
  data,
  isLoading,
}: StockMovementSummaryProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const summaryItems = [
    {
      icon: ArrowUp,
      label: "Total Added",
      value: data?.find((s: any) => s._id === "add")?.totalQuantity || 0,
      color: "text-green-600",
      bgColor: "bg-green-100 dark:bg-green-950",
    },
    {
      icon: ArrowDown,
      label: "Total Removed",
      value: data?.find((s: any) => s._id === "subtract")?.totalQuantity || 0,
      color: "text-red-600",
      bgColor: "bg-red-100 dark:bg-red-950",
    },
    {
      icon: ShoppingCart,
      label: "Total Sales",
      value: data?.find((s: any) => s._id === "sale")?.totalQuantity || 0,
      color: "text-blue-600",
      bgColor: "bg-blue-100 dark:bg-blue-950",
    },
    {
      icon: RefreshCw,
      label: "Adjustments",
      value: data?.find((s: any) => s._id === "adjustment")?.count || 0,
      color: "text-purple-600",
      bgColor: "bg-purple-100 dark:bg-purple-950",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Movement Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          {summaryItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-4 rounded-lg border bg-card"
              >
                <div className="flex items-start justify-between">
                  <div className={`p-2 rounded-lg ${item.bgColor}`}>
                    <Icon className={`h-4 w-4 ${item.color}`} />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">
                      <CountUp end={Math.abs(item.value)} duration={1} />
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.label}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
