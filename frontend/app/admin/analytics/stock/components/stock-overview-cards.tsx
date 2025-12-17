// frontend/app/admin/analytics/stock/components/stock-overview-cards.tsx
import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  AlertTriangle,
  XCircle,
  CheckCircle,
  HelpCircle,
  Layers,
  TrendingUp,
  TrendingDown,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import CountUp from "react-countup";

interface StockOverviewCardsProps {
  analytics: any;
  isLoading: boolean;
}

interface MetricCardProps {
  title: string;
  value: number;
  previousValue?: number;
  description: string;
  icon: any;
  gradient: string;
  bgColor: string;
  iconColor: string;
  percentage?: string;
  trend?: "up" | "down" | null;
  alert?: boolean;
  suffix?: string;
  prefix?: string;
  delay?: number;
}

function MetricCard({
  title,
  value,
  previousValue,
  description,
  icon: Icon,
  gradient,
  bgColor,
  iconColor,
  percentage,
  trend,
  alert,
  suffix = "",
  prefix = "",
  delay = 0,
}: MetricCardProps) {
  const trendValue = previousValue
    ? (((value - previousValue) / previousValue) * 100).toFixed(1)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
    >
      <Card
        className={`relative overflow-hidden transition-all duration-300 hover:shadow-2xl ${
          alert
            ? "ring-2 ring-yellow-500/30 shadow-lg animate-pulse-subtle"
            : "shadow-sm hover:shadow-xl"
        }`}
      >
        {/* Background Gradient */}
        <div
          className={`absolute inset-0 opacity-5 bg-gradient-to-br ${gradient}`}
        />

        <CardContent className="relative pt-6">
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div
                className={`inline-flex p-3 rounded-2xl ${bgColor} shadow-sm ring-1 ring-black/5 dark:ring-white/5`}
              >
                <Icon className={`h-6 w-6 ${iconColor}`} />
              </div>

              {/* Trend Badge */}
              {trendValue && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: delay + 0.2 }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                    trend === "up"
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                  }`}
                >
                  {trend === "up" ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {Math.abs(Number(trendValue))}%
                </motion.div>
              )}
            </div>

            {/* Value */}
            <div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-bold tracking-tight">
                  {prefix}
                  <CountUp
                    end={value}
                    duration={1.5}
                    delay={delay}
                    separator=","
                    decimals={0}
                  />
                  {suffix}
                </span>
                {percentage && percentage !== "0" && (
                  <span className="text-sm text-muted-foreground">
                    ({percentage}%)
                  </span>
                )}
              </div>

              {/* Title & Description */}
              <h3 className="font-semibold text-sm text-foreground/90">
                {title}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {description}
              </p>
            </div>

            {/* Progress Bar (if applicable) */}
            {percentage && (
              <div className="space-y-1">
                <Progress value={Number(percentage)} className="h-1.5" />
                <p className="text-xs text-muted-foreground text-right">
                  of total active products
                </p>
              </div>
            )}

            {/* Alert */}
            {alert && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: delay + 0.3 }}
                className="pt-3 border-t"
              >
                <Badge
                  variant="outline"
                  className="bg-yellow-50 dark:bg-yellow-950/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800"
                >
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Needs Attention
                </Badge>
              </motion.div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function StockOverviewCards({
  analytics,
  isLoading,
}: StockOverviewCardsProps) {
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Loading Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="shadow-sm">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="shadow-sm">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <Skeleton className="h-6 w-48" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 rounded-lg" />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasVariants =
    analytics?.settings?.stockManagement?.hasVariantFields || false;
  const breakdown = analytics?.breakdown;
  const activeProducts = analytics?.active || 0;

  // Calculate percentages
  const calculatePercentage = (value: number) => {
    if (activeProducts === 0) return "0";
    return ((value / activeProducts) * 100).toFixed(1);
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Primary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <MetricCard
            title="Total Products"
            value={analytics?.total || 0}
            description="All products in your catalog"
            icon={Package}
            gradient="from-blue-600 to-cyan-600"
            bgColor="bg-blue-100 dark:bg-blue-900/30"
            iconColor="text-blue-600 dark:text-blue-400"
            delay={0}
          />

          <MetricCard
            title="Stock Tracking"
            value={analytics?.productsWithStock || 0}
            description={
              hasVariants
                ? "Products with stock management"
                : "Products tracking inventory"
            }
            icon={CheckCircle}
            gradient="from-emerald-600 to-green-600"
            bgColor="bg-emerald-100 dark:bg-emerald-900/30"
            iconColor="text-emerald-600 dark:text-emerald-400"
            percentage={calculatePercentage(analytics?.productsWithStock || 0)}
            trend={
              analytics?.productsWithStock > activeProducts * 0.7
                ? "up"
                : "down"
            }
            delay={0.1}
          />

          <MetricCard
            title="Low Stock Alert"
            value={analytics?.lowStock || 0}
            description="Products running low on inventory"
            icon={AlertTriangle}
            gradient="from-amber-600 to-orange-600"
            bgColor="bg-amber-100 dark:bg-amber-900/30"
            iconColor="text-amber-600 dark:text-amber-400"
            percentage={calculatePercentage(analytics?.lowStock || 0)}
            alert={(analytics?.lowStock || 0) > 5}
            delay={0.2}
          />

          <MetricCard
            title="Out of Stock"
            value={analytics?.outOfStock || 0}
            description="Currently unavailable products"
            icon={XCircle}
            gradient="from-red-600 to-pink-600"
            bgColor="bg-red-100 dark:bg-red-900/30"
            iconColor="text-red-600 dark:text-red-400"
            percentage={calculatePercentage(analytics?.outOfStock || 0)}
            alert={(analytics?.outOfStock || 0) > 0}
            trend={analytics?.outOfStock > 0 ? "down" : null}
            delay={0.3}
          />
        </div>

        {/* Variant Breakdown (if available) */}
        {hasVariants && breakdown && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="shadow-sm bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl shadow-lg">
                    <Layers className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Variant Analytics</h3>
                    <p className="text-sm text-muted-foreground">
                      Product distribution by type
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="p-4 rounded-xl bg-white dark:bg-gray-900 border shadow-sm"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                        <Layers className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      </div>
                      <span className="text-sm font-medium">
                        Variant Products
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold">
                        {breakdown?.variant?.total || 0}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {breakdown?.variant?.active || 0} active
                      </p>
                      <div className="mt-2">
                        <Progress
                          value={
                            ((breakdown?.variant?.active || 0) /
                              (breakdown?.variant?.total || 1)) *
                            100
                          }
                          className="h-1"
                        />
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="p-4 rounded-xl bg-white dark:bg-gray-900 border shadow-sm"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
                        <Package className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <span className="text-sm font-medium">
                        Regular Products
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold">
                        {breakdown?.regular?.total || 0}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {breakdown?.regular?.active || 0} active
                      </p>
                      <div className="mt-2">
                        <Progress
                          value={
                            ((breakdown?.regular?.active || 0) /
                              (breakdown?.regular?.total || 1)) *
                            100
                          }
                          className="h-1"
                        />
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="p-4 rounded-xl bg-white dark:bg-gray-900 border shadow-sm"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-pink-100 dark:bg-pink-900/30">
                        <Activity className="h-4 w-4 text-pink-600 dark:text-pink-400" />
                      </div>
                      <span className="text-sm font-medium">
                        Total Variants
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold">
                        {breakdown?.variant?.variants?.total || 0}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {breakdown?.variant?.variants?.active || 0} active
                      </p>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span>In Stock</span>
                          <span className="font-medium">
                            {breakdown?.variant?.variants?.inStock || 0}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span>Low Stock</span>
                          <span className="font-medium text-amber-600">
                            {breakdown?.variant?.variants?.lowStock || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-red-50 dark:from-amber-950/20 dark:to-red-950/20 border shadow-sm"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-red-500">
                        <AlertTriangle className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-sm font-medium">
                        Need Attention
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold">
                        {(breakdown?.variant?.variants?.lowStock || 0) +
                          (breakdown?.variant?.variants?.outOfStock || 0)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        variants need restocking
                      </p>
                      <div className="mt-2">
                        <Badge variant="destructive" className="text-xs">
                          Immediate action required
                        </Badge>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* System Configuration Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="shadow-sm overflow-hidden">
            {/* Gradient Header */}
            <div className="h-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600" />

            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl shadow-lg">
                    <Activity className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">
                      System Configuration
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Current stock management settings and status
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  Last updated:{" "}
                  {new Date(
                    analytics?.lastUpdated || Date.now()
                  ).toLocaleTimeString()}
                </Badge>
              </div>

              {/* Configuration Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="relative overflow-hidden rounded-xl border bg-card"
                >
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium">
                        Stock Management
                      </span>
                      {analytics?.stockManagementEnabled ? (
                        <Eye className="h-4 w-4 text-green-600" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                    <div className="space-y-2">
                      <Badge
                        variant={
                          analytics?.stockManagementEnabled
                            ? "default"
                            : "secondary"
                        }
                        className={`w-full justify-center ${
                          analytics?.stockManagementEnabled
                            ? "bg-green-600 hover:bg-green-700"
                            : ""
                        }`}
                      >
                        {analytics?.stockManagementEnabled
                          ? "Enabled"
                          : "Disabled"}
                      </Badge>
                      <p className="text-xs text-muted-foreground text-center">
                        {analytics?.stockManagementEnabled
                          ? "Tracking inventory levels"
                          : "Not tracking inventory"}
                      </p>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="relative overflow-hidden rounded-xl border bg-card"
                >
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium">Stock Field</span>
                      <Package
                        className={`h-4 w-4 ${
                          analytics?.stockFieldEnabled
                            ? "text-blue-600"
                            : "text-gray-400"
                        }`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Badge
                        variant={
                          analytics?.stockFieldEnabled ? "default" : "secondary"
                        }
                        className={`w-full justify-center ${
                          analytics?.stockFieldEnabled
                            ? "bg-blue-600 hover:bg-blue-700"
                            : ""
                        }`}
                      >
                        {analytics?.stockFieldEnabled ? "Active" : "Inactive"}
                      </Badge>
                      <p className="text-xs text-muted-foreground text-center">
                        {analytics?.stockFieldEnabled
                          ? "Field available in products"
                          : "Field not configured"}
                      </p>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="relative overflow-hidden rounded-xl border bg-card"
                >
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium">
                        Variant Support
                      </span>
                      <Layers
                        className={`h-4 w-4 ${
                          hasVariants ? "text-purple-600" : "text-gray-400"
                        }`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Badge
                        variant={hasVariants ? "default" : "secondary"}
                        className={`w-full justify-center ${
                          hasVariants ? "bg-purple-600 hover:bg-purple-700" : ""
                        }`}
                      >
                        {hasVariants ? "Active" : "Inactive"}
                      </Badge>
                      <p className="text-xs text-muted-foreground text-center">
                        {hasVariants
                          ? `${
                              analytics?.settings?.stockManagement
                                ?.variantFields?.length || 0
                            } fields active`
                          : "No variant fields"}
                      </p>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="relative overflow-hidden rounded-xl border bg-card"
                >
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium">
                        Low Stock Alert
                      </span>
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    </div>
                    <div className="space-y-2">
                      <Badge
                        variant="outline"
                        className="w-full justify-center font-mono text-lg"
                      >
                        ≤ {analytics?.lowStockThreshold || 10}
                      </Badge>
                      <p className="text-xs text-muted-foreground text-center">
                        units threshold
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Variant Fields Display */}
              {hasVariants &&
                analytics?.settings?.stockManagement?.variantFields?.length >
                  0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="p-4 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <Layers className="h-4 w-4 text-purple-600" />
                      <h4 className="font-medium text-sm">
                        Active Variant Attributes
                      </h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {analytics.settings.stockManagement.variantFields.map(
                        (field: string, index: number) => (
                          <motion.div
                            key={field}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.7 + index * 0.1 }}
                          >
                            <Badge
                              variant="secondary"
                              className="capitalize bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                            >
                              {field}
                            </Badge>
                          </motion.div>
                        )
                      )}
                    </div>
                  </motion.div>
                )}

              {/* Quick Stats Summary */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="mt-6 grid grid-cols-3 gap-4 p-4 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800"
              >
                <div className="text-center">
                  <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                    {analytics?.stockSummary?.productsWithStockTracking || 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    With Tracking
                  </p>
                </div>
                <div className="text-center border-x">
                  <p className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
                    {analytics?.stockSummary?.productsNeedingAttention || 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Need Action
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold bg-gradient-to-r from-gray-600 to-slate-600 bg-clip-text text-transparent">
                    {analytics?.stockSummary?.stockConfigurationNeeded || 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Not Configured
                  </p>
                </div>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </TooltipProvider>
  );
}
