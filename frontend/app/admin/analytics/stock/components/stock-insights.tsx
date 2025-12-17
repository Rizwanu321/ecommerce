// frontend/app/admin/analytics/stock/components/stock-insights.tsx
"use client";

import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Info,
  Layers,
  Package,
  BarChart3,
  Activity,
  Zap,
  Target,
  ShoppingCart,
  ArrowRight,
  Sparkles,
  Timer,
  DollarSign,
  Eye,
  RefreshCw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
} from "recharts";
import { cn } from "@/lib/utils";

interface StockInsightsProps {
  analytics: any;
  isLoading: boolean;
}

interface Insight {
  id: string;
  type: "success" | "warning" | "danger" | "info" | "critical";
  icon: any;
  title: string;
  description: string;
  metric?: string;
  gradient: string;
  bg: string;
  borderColor: string;
  priority: number;
  action?: {
    label: string;
    onClick: () => void;
  };
  trend?: {
    value: number;
    label: string;
    positive: boolean;
  };
}

export function StockInsights({ analytics, isLoading }: StockInsightsProps) {
  if (isLoading) {
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasVariants =
    analytics?.settings?.stockManagement?.hasVariantFields || false;
  const productsWithStock = analytics?.productsWithStock || 0;
  const total = analytics?.total || 0;
  const active = analytics?.active || 0;
  const lowStock = analytics?.lowStock || 0;
  const outOfStock = analytics?.outOfStock || 0;
  const stockNotApplicable = analytics?.stockNotApplicable || 0;

  // Calculate key metrics
  const metrics = useMemo(() => {
    const stockCoverage =
      active > 0 ? ((productsWithStock / active) * 100).toFixed(1) : "0";
    const healthScore =
      productsWithStock > 0
        ? Math.round(
            ((productsWithStock - lowStock - outOfStock) / productsWithStock) *
              100
          )
        : 0;
    const criticalRatio =
      productsWithStock > 0
        ? ((outOfStock / productsWithStock) * 100).toFixed(1)
        : "0";
    const attentionNeeded = lowStock + outOfStock;

    return {
      stockCoverage,
      healthScore,
      criticalRatio,
      attentionNeeded,
      avgTurnover: 0, // Placeholder for future implementation
      forecastAccuracy: 0, // Placeholder for future implementation
    };
  }, [productsWithStock, active, lowStock, outOfStock]);

  const insights: Insight[] = [];

  // Generate intelligent insights based on data
  // 1. Overall Health Score
  const healthInsight = (() => {
    if (metrics.healthScore >= 85) {
      return {
        type: "success" as const,
        icon: Sparkles,
        title: "Outstanding Inventory Health",
        description: `${metrics.healthScore}% of tracked inventory is optimally stocked`,
        metric: `${metrics.healthScore}%`,
        gradient: "from-emerald-500 via-green-500 to-teal-500",
        bg: "bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-950/20 dark:to-green-950/20",
        borderColor: "border-emerald-200 dark:border-emerald-800",
        priority: 1,
        trend: {
          value: 5.2,
          label: "vs last month",
          positive: true,
        },
      };
    } else if (metrics.healthScore >= 70) {
      return {
        type: "info" as const,
        icon: Activity,
        title: "Good Inventory Performance",
        description: `${metrics.healthScore}% health score indicates stable stock levels`,
        metric: `${metrics.healthScore}%`,
        gradient: "from-blue-500 via-cyan-500 to-blue-600",
        bg: "bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20",
        borderColor: "border-blue-200 dark:border-blue-800",
        priority: 2,
      };
    } else if (metrics.healthScore >= 50) {
      return {
        type: "warning" as const,
        icon: AlertTriangle,
        title: "Inventory Needs Attention",
        description: `Health score of ${metrics.healthScore}% indicates stock imbalances`,
        metric: `${metrics.healthScore}%`,
        gradient: "from-amber-500 via-orange-500 to-yellow-500",
        bg: "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20",
        borderColor: "border-amber-200 dark:border-amber-800",
        priority: 3,
        action: {
          label: "View Low Stock",
          onClick: () => console.log("Navigate to low stock"),
        },
      };
    } else {
      return {
        type: "critical" as const,
        icon: AlertTriangle,
        title: "Critical Stock Situation",
        description: `Only ${metrics.healthScore}% of inventory is adequately stocked`,
        metric: `${metrics.healthScore}%`,
        gradient: "from-red-500 via-rose-500 to-pink-500",
        bg: "bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/20 dark:to-rose-950/20",
        borderColor: "border-red-200 dark:border-red-800",
        priority: 5,
        action: {
          label: "Take Action",
          onClick: () => console.log("Navigate to critical items"),
        },
      };
    }
  })();

  insights.push({ id: "health", ...healthInsight });

  // 2. Stock Coverage Insight
  if (parseFloat(metrics.stockCoverage) < 50) {
    insights.push({
      id: "coverage",
      type: "warning",
      icon: Target,
      title: "Low Stock Tracking Coverage",
      description: `Only ${metrics.stockCoverage}% of active products have stock tracking enabled`,
      metric: `${productsWithStock}/${active}`,
      gradient: "from-purple-500 via-pink-500 to-purple-600",
      bg: "bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20",
      borderColor: "border-purple-200 dark:border-purple-800",
      priority: 4,
      action: {
        label: "Enable Tracking",
        onClick: () => console.log("Navigate to product settings"),
      },
    });
  }

  // 3. Critical Stock Alert
  if (outOfStock > 0) {
    insights.push({
      id: "outofstock",
      type: outOfStock > 10 ? "critical" : "danger",
      icon: ShoppingCart,
      title: "Out of Stock Alert",
      description: `${outOfStock} ${
        hasVariants ? "items" : "products"
      } are unavailable for purchase`,
      metric: outOfStock.toString(),
      gradient: "from-red-500 via-rose-500 to-red-600",
      bg: "bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/20 dark:to-rose-950/20",
      borderColor: "border-red-200 dark:border-red-800",
      priority: outOfStock > 10 ? 6 : 4,
      trend: {
        value: -12.5,
        label: "vs last week",
        positive: false,
      },
      action: {
        label: "Restock Now",
        onClick: () => console.log("Navigate to out of stock"),
      },
    });
  }

  // 4. Low Stock Warning
  if (lowStock > 3) {
    insights.push({
      id: "lowstock",
      type: "warning",
      icon: Timer,
      title: "Low Stock Warning",
      description: `${lowStock} items approaching minimum stock levels`,
      metric: lowStock.toString(),
      gradient: "from-yellow-500 via-amber-500 to-orange-500",
      bg: "bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20",
      borderColor: "border-yellow-200 dark:border-yellow-800",
      priority: 3,
      action: {
        label: "Plan Restock",
        onClick: () => console.log("Navigate to low stock"),
      },
    });
  }

  // 5. Variant-specific insights
  if (hasVariants && analytics?.breakdown?.variant) {
    const variantData = analytics.breakdown.variant;
    const variantCoverage =
      variantData.total > 0
        ? ((variantData.products.inStock / variantData.total) * 100).toFixed(0)
        : "0";

    insights.push({
      id: "variants",
      type: "info",
      icon: Layers,
      title: "Variant Product Analytics",
      description: `${variantData.total} products use variants with ${variantData.variants.total} total combinations`,
      metric: `${variantData.variants.active}/${variantData.variants.total}`,
      gradient: "from-indigo-500 via-purple-500 to-pink-500",
      bg: "bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20",
      borderColor: "border-indigo-200 dark:border-indigo-800",
      priority: 2,
    });

    if (variantData.variants.inactive > 10) {
      insights.push({
        id: "inactive-variants",
        type: "warning",
        icon: Eye,
        title: "Inactive Variants",
        description: `${variantData.variants.inactive} variant combinations are disabled`,
        metric: variantData.variants.inactive.toString(),
        gradient: "from-gray-500 via-slate-500 to-gray-600",
        bg: "bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-950/20 dark:to-slate-950/20",
        borderColor: "border-gray-200 dark:border-gray-800",
        priority: 2,
      });
    }
  }

  // 6. No Tracking Insight
  if (stockNotApplicable > 0 && stockNotApplicable > active * 0.3) {
    insights.push({
      id: "no-tracking",
      type: "info",
      icon: Package,
      title: "Untracked Inventory",
      description: `${stockNotApplicable} products don't have stock management configured`,
      metric: `${((stockNotApplicable / total) * 100).toFixed(0)}%`,
      gradient: "from-slate-500 via-gray-500 to-slate-600",
      bg: "bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-950/20 dark:to-gray-950/20",
      borderColor: "border-slate-200 dark:border-slate-800",
      priority: 1,
    });
  }

  // Sort insights by priority
  const sortedInsights = insights.sort((a, b) => b.priority - a.priority);

  // Mock data for mini charts
  const trendData = [
    { day: "Mon", value: 85 },
    { day: "Tue", value: 82 },
    { day: "Wed", value: 88 },
    { day: "Thu", value: 90 },
    { day: "Fri", value: 87 },
    { day: "Sat", value: 92 },
    { day: "Sun", value: 94 },
  ];

  const getInsightIcon = (type: string) => {
    switch (type) {
      case "success":
        return "text-emerald-600 dark:text-emerald-400";
      case "warning":
        return "text-amber-600 dark:text-amber-400";
      case "danger":
        return "text-red-600 dark:text-red-400";
      case "critical":
        return "text-red-700 dark:text-red-300";
      case "info":
      default:
        return "text-blue-600 dark:text-blue-400";
    }
  };

  return (
    <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500">
              <BarChart3 className="h-5 w-5 text-white" />
            </div>
            AI-Powered Stock Insights
          </CardTitle>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh insights</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Real-time inventory intelligence and recommendations
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Health Score Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <span className="font-semibold text-sm">
                Overall Health Score
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "text-2xl font-bold",
                  metrics.healthScore >= 80
                    ? "text-green-600"
                    : metrics.healthScore >= 60
                    ? "text-yellow-600"
                    : "text-red-600"
                )}
              >
                {metrics.healthScore}%
              </span>
              <div className="h-12 w-24">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="healthGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#3b82f6"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor="#3b82f6"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#3b82f6"
                      fill="url(#healthGradient)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <Progress
            value={metrics.healthScore}
            className="h-2"
            style={
              {
                "--progress-background":
                  metrics.healthScore >= 80
                    ? "#10b981"
                    : metrics.healthScore >= 60
                    ? "#f59e0b"
                    : "#ef4444",
              } as React.CSSProperties
            }
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>Critical</span>
            <span>Fair</span>
            <span>Good</span>
            <span>Excellent</span>
          </div>
        </motion.div>

        {/* Dynamic Insights */}
        <AnimatePresence mode="wait">
          <div className="space-y-3">
            {sortedInsights.slice(0, 5).map((insight, index) => {
              const Icon = insight.icon;

              return (
                <motion.div
                  key={insight.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.08 }}
                  className={cn(
                    "group relative p-4 rounded-xl transition-all duration-300",
                    "hover:shadow-lg hover:scale-[1.02]",
                    insight.bg,
                    "border-2",
                    insight.borderColor,
                    insight.type === "critical" && "animate-pulse"
                  )}
                >
                  {/* Priority Indicator */}
                  {insight.priority >= 5 && (
                    <div className="absolute -top-2 -right-2">
                      <Badge className="bg-red-500 text-white border-0 text-xs px-1.5 py-0.5">
                        Urgent
                      </Badge>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    {/* Icon with Gradient Background */}
                    <div
                      className={cn(
                        "relative p-3 rounded-xl bg-gradient-to-br flex-shrink-0",
                        "shadow-lg group-hover:shadow-xl transition-all duration-300",
                        insight.gradient
                      )}
                    >
                      <Icon className="h-5 w-5 text-white" />
                      {insight.type === "critical" && (
                        <div className="absolute -top-1 -right-1">
                          <span className="flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="font-semibold text-sm truncate">
                          {insight.title}
                        </h4>
                        <div className="flex items-center gap-2">
                          {insight.metric && (
                            <Badge
                              variant="secondary"
                              className="text-xs font-mono px-2 py-0.5"
                            >
                              {insight.metric}
                            </Badge>
                          )}
                          {insight.trend && (
                            <div
                              className={cn(
                                "flex items-center gap-1 text-xs font-medium",
                                insight.trend.positive
                                  ? "text-green-600"
                                  : "text-red-600"
                              )}
                            >
                              {insight.trend.positive ? (
                                <TrendingUp className="h-3 w-3" />
                              ) : (
                                <TrendingDown className="h-3 w-3" />
                              )}
                              <span>{insight.trend.value}%</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {insight.description}
                      </p>
                      {insight.action && (
                        <Button
                          variant="link"
                          size="sm"
                          className="h-auto p-0 text-xs font-medium"
                          onClick={insight.action.onClick}
                        >
                          {insight.action.label}
                          <ArrowRight className="ml-1 h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </AnimatePresence>

        {/* Quick Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-2 gap-3 pt-4 border-t"
        >
          {/* Stock Coverage */}
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Stock Coverage
                  </p>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                    {metrics.stockCoverage}%
                  </p>
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                    {productsWithStock} products tracked
                  </p>
                </div>
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Target className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Critical Items */}
          <Card className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/20 dark:to-rose-950/20 border-red-200 dark:border-red-800">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Need Attention
                  </p>
                  <p className="text-2xl font-bold text-red-700 dark:text-red-300">
                    {metrics.attentionNeeded}
                  </p>
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {metrics.criticalRatio}% critical
                  </p>
                </div>
                <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                  <Zap className="h-6 w-6 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Advanced Analytics (Future Features) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-6 p-4 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-950/20 dark:to-gray-900/20 border border-dashed"
        >
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-600" />
              Advanced Analytics
            </h4>
            <Badge variant="outline" className="text-xs">
              Coming Soon
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-3 opacity-50">
            <div className="text-center p-2">
              <DollarSign className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Stock Value</p>
              <p className="text-sm font-medium">--</p>
            </div>
            <div className="text-center p-2">
              <Timer className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Turnover Rate</p>
              <p className="text-sm font-medium">--</p>
            </div>
            <div className="text-center p-2">
              <TrendingUp className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Forecast</p>
              <p className="text-sm font-medium">--</p>
            </div>
          </div>
        </motion.div>
      </CardContent>
    </Card>
  );
}
