// frontend/app/admin/analytics/stock/components/regular-products-analytics.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StockReportTable } from "./stock-report-table";
import { useVariantAnalytics } from "@/hooks/use-variant-analytics";
import {
  Package,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  Settings,
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
  PieChart,
  ShoppingCart,
  Archive,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import CountUp from "react-countup";
import { Progress } from "@/components/ui/progress";

export function RegularProductsAnalytics({
  analytics,
  filters,
  isLoading: parentLoading,
}: any) {
  // Get variant analytics data for accurate breakdown
  const { data: variantData, isLoading: variantLoading } =
    useVariantAnalytics();

  const isLoading = parentLoading || variantLoading;
  const regularData = variantData?.breakdown?.regular || {};

  // Calculate additional metrics
  const totalProducts = regularData.total || 0;
  const activeProducts = regularData.active || 0;
  const inactiveProducts = regularData.inactive || 0;
  const stockCoverage =
    totalProducts > 0
      ? (((regularData.inStock || 0) / totalProducts) * 100).toFixed(1)
      : "0";
  const needsAttention =
    (regularData.lowStock || 0) + (regularData.outOfStock || 0);

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Package className="h-5 w-5 text-blue-600" />
            Regular Products Overview
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Analysis of {totalProducts} products without variants
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1.5">
            <Activity className="h-3 w-3" />
            {stockCoverage}% Stock Coverage
          </Badge>
          {needsAttention > 0 && (
            <Badge variant="destructive" className="gap-1.5 animate-pulse">
              <AlertTriangle className="h-3 w-3" />
              {needsAttention} Need Attention
            </Badge>
          )}
        </div>
      </div>

      {/* Summary Stats Grid - Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Products"
          value={totalProducts}
          icon={Package}
          color="blue"
          description={`${activeProducts} active, ${inactiveProducts} inactive`}
          trend={{
            value: activeProducts,
            label: "Active",
            percentage:
              totalProducts > 0
                ? ((activeProducts / totalProducts) * 100).toFixed(0)
                : "0",
          }}
        />
        <SummaryCard
          title="In Stock"
          value={regularData.inStock || 0}
          icon={CheckCircle}
          color="green"
          description="Available for sale"
          trend={{
            value: regularData.inStock || 0,
            label: "of total",
            percentage:
              totalProducts > 0
                ? (((regularData.inStock || 0) / totalProducts) * 100).toFixed(
                    0
                  )
                : "0",
            positive: true,
          }}
        />
        <SummaryCard
          title="Low Stock"
          value={regularData.lowStock || 0}
          icon={AlertTriangle}
          color="amber"
          description="Need restocking soon"
          alert={regularData.lowStock > 5}
          trend={{
            value: regularData.lowStock || 0,
            label: "products",
            percentage:
              totalProducts > 0
                ? (((regularData.lowStock || 0) / totalProducts) * 100).toFixed(
                    0
                  )
                : "0",
            positive: false,
          }}
        />
        <SummaryCard
          title="Out of Stock"
          value={regularData.outOfStock || 0}
          icon={XCircle}
          color="red"
          description="Currently unavailable"
          alert={regularData.outOfStock > 0}
          trend={{
            value: regularData.outOfStock || 0,
            label: "products",
            percentage:
              totalProducts > 0
                ? (
                    ((regularData.outOfStock || 0) / totalProducts) *
                    100
                  ).toFixed(0)
                : "0",
            positive: false,
          }}
        />
      </div>

      {/* Stock Distribution Visual */}
      <Card className="shadow-sm border-0 overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
          <CardTitle className="text-base flex items-center gap-2">
            <PieChart className="h-4 w-4" />
            Stock Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <StockDistributionBar
            regularData={regularData}
            totalProducts={totalProducts}
          />
        </CardContent>
      </Card>

      {/* Additional Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InsightCard
          title="Stock Health"
          icon={Activity}
          items={[
            {
              label: "Products with tracking",
              value: totalProducts - (regularData.noTracking || 0),
              total: totalProducts,
              color: "blue",
            },
            {
              label: "Products needing restock",
              value: regularData.lowStock || 0,
              total: totalProducts,
              color: "amber",
            },
            {
              label: "Critical stock levels",
              value: regularData.outOfStock || 0,
              total: totalProducts,
              color: "red",
            },
          ]}
        />
        <InsightCard
          title="Inventory Status"
          icon={BarChart3}
          items={[
            {
              label: "Active products",
              value: activeProducts,
              total: totalProducts,
              color: "green",
            },
            {
              label: "Inactive products",
              value: inactiveProducts,
              total: totalProducts,
              color: "gray",
            },
            {
              label: "No stock tracking",
              value: regularData.noTracking || 0,
              total: totalProducts,
              color: "purple",
            },
          ]}
        />
      </div>

      {/* Detailed Table */}
      <Card className="shadow-lg border-0 overflow-hidden">
        <CardHeader className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20">
          <CardTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            Detailed Product List
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Complete inventory details for regular products
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <StockReportTable
            filters={{
              ...filters,
              productType: "regular",
            }}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>
    </div>
  );
}

// Enhanced Summary Card Component
function SummaryCard({
  title,
  value,
  icon: Icon,
  color,
  description,
  trend,
  alert,
}: {
  title: string;
  value: number;
  icon: any;
  color: "blue" | "green" | "amber" | "red";
  description: string;
  trend?: {
    value: number;
    label: string;
    percentage: string;
    positive?: boolean;
  };
  alert?: boolean;
}) {
  const colorClasses = {
    blue: {
      bg: "bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20",
      border: "border-blue-200 dark:border-blue-800",
      icon: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-100 dark:bg-blue-900/30",
      progressBg: "bg-blue-200 dark:bg-blue-900",
      progressFill: "bg-blue-600 dark:bg-blue-400",
    },
    green: {
      bg: "bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20",
      border: "border-green-200 dark:border-green-800",
      icon: "text-green-600 dark:text-green-400",
      iconBg: "bg-green-100 dark:bg-green-900/30",
      progressBg: "bg-green-200 dark:bg-green-900",
      progressFill: "bg-green-600 dark:bg-green-400",
    },
    amber: {
      bg: "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20",
      border: "border-amber-200 dark:border-amber-800",
      icon: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-100 dark:bg-amber-900/30",
      progressBg: "bg-amber-200 dark:bg-amber-900",
      progressFill: "bg-amber-600 dark:bg-amber-400",
    },
    red: {
      bg: "bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/20 dark:to-rose-950/20",
      border: "border-red-200 dark:border-red-800",
      icon: "text-red-600 dark:text-red-400",
      iconBg: "bg-red-100 dark:bg-red-900/30",
      progressBg: "bg-red-200 dark:bg-red-900",
      progressFill: "bg-red-600 dark:bg-red-400",
    },
  };

  const classes = colorClasses[color];

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="h-full"
    >
      <Card
        className={cn(
          "relative overflow-hidden border-2 transition-all h-full",
          classes.bg,
          classes.border,
          alert && "animate-pulse-subtle ring-2 ring-offset-2",
          alert && color === "red" && "ring-red-500",
          alert && color === "amber" && "ring-amber-500"
        )}
      >
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-start justify-between mb-3">
            <div className={cn("p-2 sm:p-3 rounded-xl", classes.iconBg)}>
              <Icon className={cn("h-5 w-5 sm:h-6 sm:w-6", classes.icon)} />
            </div>
            {alert && (
              <span className="flex h-3 w-3">
                <span
                  className={cn(
                    "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                    color === "red" ? "bg-red-400" : "bg-amber-400"
                  )}
                />
                <span
                  className={cn(
                    "relative inline-flex rounded-full h-3 w-3",
                    color === "red" ? "bg-red-500" : "bg-amber-500"
                  )}
                />
              </span>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              {title}
            </p>
            <p className="text-2xl sm:text-3xl font-bold">
              <CountUp end={value} duration={1} separator="," />
            </p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>

          {trend && (
            <div className="mt-3 pt-3 border-t space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{trend.label}</span>
                <div className="flex items-center gap-1">
                  {trend.positive !== undefined &&
                    (trend.positive ? (
                      <TrendingUp className="h-3 w-3 text-green-600" />
                    ) : (
                      <TrendingDown className="h-3 w-3 text-red-600" />
                    ))}
                  <span className="font-medium">{trend.percentage}%</span>
                </div>
              </div>
              <div className={cn("h-1.5 rounded-full", classes.progressBg)}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${trend.percentage}%` }}
                  transition={{ duration: 1, delay: 0.2 }}
                  className={cn("h-full rounded-full", classes.progressFill)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Stock Distribution Bar Component
function StockDistributionBar({ regularData, totalProducts }: any) {
  const segments = [
    {
      label: "In Stock",
      value: regularData.inStock || 0,
      percentage:
        totalProducts > 0
          ? ((regularData.inStock || 0) / totalProducts) * 100
          : 0,
      color: "bg-green-500 dark:bg-green-400",
    },
    {
      label: "Low Stock",
      value: regularData.lowStock || 0,
      percentage:
        totalProducts > 0
          ? ((regularData.lowStock || 0) / totalProducts) * 100
          : 0,
      color: "bg-amber-500 dark:bg-amber-400",
    },
    {
      label: "Out of Stock",
      value: regularData.outOfStock || 0,
      percentage:
        totalProducts > 0
          ? ((regularData.outOfStock || 0) / totalProducts) * 100
          : 0,
      color: "bg-red-500 dark:bg-red-400",
    },
    {
      label: "No Tracking",
      value: regularData.noTracking || 0,
      percentage:
        totalProducts > 0
          ? ((regularData.noTracking || 0) / totalProducts) * 100
          : 0,
      color: "bg-gray-500 dark:bg-gray-400",
    },
  ].filter((segment) => segment.value > 0);

  return (
    <div className="space-y-4">
      {/* Visual Bar */}
      <div className="relative h-8 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div className="absolute inset-0 flex">
          {segments.map((segment, index) => (
            <motion.div
              key={segment.label}
              initial={{ width: 0 }}
              animate={{ width: `${segment.percentage}%` }}
              transition={{ duration: 0.8, delay: index * 0.1 }}
              className={cn("h-full", segment.color)}
              title={`${segment.label}: ${
                segment.value
              } (${segment.percentage.toFixed(1)}%)`}
            />
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-2">
            <div className={cn("w-3 h-3 rounded-full", segment.color)} />
            <div className="text-xs">
              <p className="font-medium">{segment.label}</p>
              <p className="text-muted-foreground">
                {segment.value} ({segment.percentage.toFixed(1)}%)
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t">
        <div className="text-center">
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {stockCoveragePercentage(regularData, totalProducts)}%
          </p>
          <p className="text-xs text-muted-foreground">Stock Coverage</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
            {regularData.lowStock || 0}
          </p>
          <p className="text-xs text-muted-foreground">Need Restock</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">
            {regularData.outOfStock || 0}
          </p>
          <p className="text-xs text-muted-foreground">Out of Stock</p>
        </div>
      </div>
    </div>
  );
}

// Insight Card Component
function InsightCard({
  title,
  icon: Icon,
  items,
}: {
  title: string;
  icon: any;
  items: Array<{
    label: string;
    value: number;
    total: number;
    color: string;
  }>;
}) {
  const colorMap: Record<string, string> = {
    blue: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
    green:
      "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    amber:
      "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    red: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
    gray: "bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-300",
    purple:
      "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
  };

  return (
    <Card className="shadow-sm border-0">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Icon className="h-4 w-4" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {items.map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{item.label}</span>
                <div className="flex items-center gap-2">
                  <Badge className={cn("text-xs", colorMap[item.color])}>
                    {item.value}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    ({((item.value / item.total) * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
              <Progress
                value={(item.value / item.total) * 100}
                className="h-1.5"
              />
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Loading Skeleton
function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-1" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-8 w-32" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <Skeleton className="h-6 w-12" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-32" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-full" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-1.5 w-full" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-96 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

// Helper function
function stockCoveragePercentage(
  regularData: any,
  totalProducts: number
): string {
  if (totalProducts === 0) return "0";
  const inStock = regularData.inStock || 0;
  return ((inStock / totalProducts) * 100).toFixed(0);
}
