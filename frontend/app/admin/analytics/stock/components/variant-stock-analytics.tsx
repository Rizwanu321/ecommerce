// frontend/app/admin/analytics/stock/components/variant-stock-analytics.tsx
"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  RadialBarChart,
  RadialBar,
  AreaChart,
  Area,
} from "recharts";
import {
  Layers,
  Package,
  AlertTriangle,
  TrendingUp,
  Activity,
  Eye,
  EyeOff,
  ShoppingBag,
  Archive,
  Info,
  ArrowUp,
  ArrowDown,
  Minus,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Tooltip as TooltipUI,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { useVariantAnalytics } from "@/hooks/use-variant-analytics";

export function VariantStockAnalytics() {
  const { theme } = useTheme();
  const [selectedView, setSelectedView] = useState<"overview" | "detailed">(
    "overview"
  );

  // Use the dedicated variant analytics hook
  const { data: variantData, isLoading, error } = useVariantAnalytics();

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <Card className="shadow-sm">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertTriangle className="h-8 w-8 text-red-500 mb-4" />
          <h3 className="font-semibold text-lg mb-2">Error Loading Data</h3>
          <p className="text-muted-foreground">
            Failed to load variant analytics
          </p>
        </CardContent>
      </Card>
    );
  }

  // Correctly access the breakdown data
  const breakdown = variantData?.breakdown;
  const variantInfo = breakdown?.variant;
  const regularInfo = breakdown?.regular;
  const hasVariantData = variantInfo?.total > 0;

  if (!hasVariantData) {
    return <NoDataState />;
  }

  // Prepare data for charts with correct data paths
  const variantStockData = [
    {
      name: "In Stock",
      value: variantInfo?.variants?.inStock || 0,
      percentage: variantInfo?.variants?.total
        ? Math.round(
            (variantInfo.variants.inStock / variantInfo.variants.total) * 100
          )
        : 0,
      color: "#10b981",
      icon: "✓",
    },
    {
      name: "Low Stock",
      value: variantInfo?.variants?.lowStock || 0,
      percentage: variantInfo?.variants?.total
        ? Math.round(
            (variantInfo.variants.lowStock / variantInfo.variants.total) * 100
          )
        : 0,
      color: "#f59e0b",
      icon: "!",
    },
    {
      name: "Out of Stock",
      value: variantInfo?.variants?.outOfStock || 0,
      percentage: variantInfo?.variants?.total
        ? Math.round(
            (variantInfo.variants.outOfStock / variantInfo.variants.total) * 100
          )
        : 0,
      color: "#ef4444",
      icon: "×",
    },
    {
      name: "Inactive",
      value: variantInfo?.variants?.inactive || 0,
      percentage: variantInfo?.variants?.total
        ? Math.round(
            (variantInfo.variants.inactive / variantInfo.variants.total) * 100
          )
        : 0,
      color: "#6b7280",
      icon: "−",
    },
  ];

  const productTypeComparison = [
    {
      name: "Total",
      regular: regularInfo?.total || 0,
      variant: variantInfo?.total || 0,
    },
    {
      name: "Active",
      regular: regularInfo?.active || 0,
      variant: variantInfo?.active || 0,
    },
    {
      name: "In Stock",
      regular: regularInfo?.inStock || 0,
      variant: variantInfo?.products?.inStock || 0,
    },
    {
      name: "Low Stock",
      regular: regularInfo?.lowStock || 0,
      variant: variantInfo?.products?.lowStock || 0,
    },
    {
      name: "Out of Stock",
      regular: regularInfo?.outOfStock || 0,
      variant: variantInfo?.products?.outOfStock || 0,
    },
  ];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background/95 backdrop-blur-sm border rounded-lg shadow-lg p-3">
          <p className="font-medium mb-2">{label || payload[0].name}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="capitalize text-muted-foreground">
                {entry.name}:
              </span>
              <span className="font-semibold">
                {entry.value.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const getTrendIcon = (value: number, prevValue: number) => {
    if (value > prevValue)
      return <ArrowUp className="w-3 h-3 text-green-600" />;
    if (value < prevValue)
      return <ArrowDown className="w-3 h-3 text-red-600" />;
    return <Minus className="w-3 h-3 text-gray-600" />;
  };

  return (
    <div className="space-y-6">
      {/* View Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1">
            <Layers className="w-3 h-3" />
            Variant Analytics
          </Badge>
          {variantData?.hasVariantFields && (
            <Badge variant="outline" className="gap-1 text-xs">
              {variantData.variantFields.join(", ")}
            </Badge>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant={selectedView === "overview" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedView("overview")}
          >
            Overview
          </Button>
          <Button
            variant={selectedView === "detailed" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedView("detailed")}
          >
            Detailed
          </Button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {selectedView === "overview" ? (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                title="Variant Products"
                value={variantInfo?.total || 0}
                subValue={`${variantInfo?.active || 0} active`}
                icon={<Layers className="h-5 w-5" />}
                color="purple"
                trend={getTrendIcon(variantInfo?.total || 0, 0)}
              />
              <StatsCard
                title="Total Variants"
                value={variantInfo?.variants?.total || 0}
                subValue={`${variantInfo?.variants?.active || 0} active`}
                icon={<Activity className="h-5 w-5" />}
                color="indigo"
                trend={getTrendIcon(variantInfo?.variants?.total || 0, 0)}
              />
              <StatsCard
                title="Stock Health"
                value={`${Math.round(
                  ((variantInfo?.variants?.inStock || 0) /
                    (variantInfo?.variants?.active || 1)) *
                    100
                )}%`}
                subValue="variants in stock"
                icon={<TrendingUp className="h-5 w-5" />}
                color="green"
              />
              <StatsCard
                title="Attention Needed"
                value={
                  (variantInfo?.variants?.lowStock || 0) +
                  (variantInfo?.variants?.outOfStock || 0)
                }
                subValue="variants low/out"
                icon={<AlertTriangle className="h-5 w-5" />}
                color="orange"
                highlight
              />
            </div>

            {/* Main Charts Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Variant Distribution Chart */}
              <Card className="shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/20">
                        <Layers className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      </div>
                      Variant Stock Distribution
                    </span>
                    <TooltipUI>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-muted-foreground" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>
                          Distribution of all product variants by stock status
                        </p>
                      </TooltipContent>
                    </TooltipUI>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64 relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={variantStockData.filter(
                            (item) => item.value > 0
                          )}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={2}
                          dataKey="value"
                          animationBegin={0}
                          animationDuration={800}
                        >
                          {variantStockData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.color}
                              className="hover:opacity-80 transition-opacity cursor-pointer"
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>

                    {/* Center Stats */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="text-center">
                        <p className="text-2xl font-bold">
                          {variantInfo?.variants?.total || 0}
                        </p>
                        <p className="text-xs text-muted-foreground">Total</p>
                      </div>
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="grid grid-cols-2 gap-3 mt-6">
                    {variantStockData.map((item, index) => (
                      <motion.div
                        key={item.name}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-lg transition-colors cursor-pointer",
                          "hover:bg-muted/50"
                        )}
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                            style={{ backgroundColor: item.color }}
                          >
                            {item.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {item.name}
                            </p>
                            <p className="text-2xl font-bold">{item.value}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline" className="text-xs">
                            {item.percentage}%
                          </Badge>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Product Type Comparison */}
              <Card className="shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20">
                        <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      Regular vs Variant Products
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={productTypeComparison}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="opacity-30"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar
                          dataKey="regular"
                          fill="#3b82f6"
                          name="Regular Products"
                          radius={[8, 8, 0, 0]}
                          animationDuration={800}
                        />
                        <Bar
                          dataKey="variant"
                          fill="#8b5cf6"
                          name="Variant Products"
                          radius={[8, 8, 0, 0]}
                          animationDuration={800}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Progress Bars */}
                  <div className="mt-6 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          Variant Product Adoption
                        </span>
                        <span className="text-muted-foreground">
                          {Math.round(
                            (variantInfo?.total /
                              ((variantInfo?.total || 0) +
                                (regularInfo?.total || 0))) *
                              100
                          )}
                          %
                        </span>
                      </div>
                      <Progress
                        value={
                          (variantInfo?.total /
                            ((variantInfo?.total || 0) +
                              (regularInfo?.total || 0))) *
                          100
                        }
                        className="h-2"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">Variant Utilization</span>
                        <span className="text-muted-foreground">
                          {Math.round(
                            ((variantInfo?.variants?.active || 0) /
                              (variantInfo?.variants?.total || 1)) *
                              100
                          )}
                          %
                        </span>
                      </div>
                      <Progress
                        value={
                          ((variantInfo?.variants?.active || 0) /
                            (variantInfo?.variants?.total || 1)) *
                          100
                        }
                        className="h-2"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Stock Coverage Visualization */}
            <Card className="shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-emerald-600" />
                  Stock Coverage Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart
                          cx="50%"
                          cy="50%"
                          innerRadius="30%"
                          outerRadius="90%"
                          data={[
                            {
                              name: "Regular Stock",
                              value: regularInfo?.inStock || 0,
                              max: regularInfo?.total || 1,
                              fill: "#3b82f6",
                            },
                            {
                              name: "Variant Stock",
                              value: variantInfo?.products?.inStock || 0,
                              max: variantInfo?.total || 1,
                              fill: "#8b5cf6",
                            },
                          ]}
                        >
                          <RadialBar
                            dataKey="value"
                            cornerRadius={10}
                            fill="#8884d8"
                            animationDuration={1000}
                          />
                          <Tooltip />
                        </RadialBarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium text-sm">Key Insights</h4>
                    <div className="space-y-3">
                      <InsightCard
                        title="Mixed Stock Status"
                        value={`${variantInfo?.products?.mixed || 0} products`}
                        description="Have both in-stock and out-of-stock variants"
                        type="warning"
                      />
                      <InsightCard
                        title="Inactive Variants"
                        value={`${
                          variantInfo?.variants?.inactive || 0
                        } variants`}
                        description="Currently disabled and not available for purchase"
                        type="info"
                      />
                      <InsightCard
                        title="Stock Efficiency"
                        value={`${Math.round(
                          ((variantInfo?.variants?.inStock || 0) /
                            (variantInfo?.variants?.active || 1)) *
                            100
                        )}%`}
                        description="Of active variants have sufficient stock"
                        type="success"
                      />
                    </div>
                  </div>
                </div>

                {/* Top Variant Products */}
                {variantData?.topVariantProducts &&
                  variantData.topVariantProducts.length > 0 && (
                    <div className="mt-6 pt-6 border-t">
                      <h4 className="font-medium mb-4">Top Variant Products</h4>
                      <div className="space-y-2">
                        {variantData.topVariantProducts.map(
                          (product: any, index: number) => (
                            <div
                              key={product.id}
                              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-semibold text-muted-foreground">
                                  #{index + 1}
                                </span>
                                <div>
                                  <p className="font-medium">{product.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {product.variantCount} variants •{" "}
                                    {product.activeVariants} active
                                  </p>
                                </div>
                              </div>
                              <Badge variant="secondary">
                                {Math.round(
                                  (product.activeVariants /
                                    product.variantCount) *
                                    100
                                )}
                                % active
                              </Badge>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="detailed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Detailed Analysis View */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Variant Status Breakdown */}
              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">
                    Variant Status Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {variantStockData.map((status, index) => (
                      <motion.div
                        key={status.name}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: status.color }}
                            />
                            <span className="text-sm font-medium">
                              {status.name}
                            </span>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {status.value} ({status.percentage}%)
                          </span>
                        </div>
                        <Progress value={status.percentage} className="h-1.5" />
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Product Distribution by Status */}
              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">
                    Product Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                        <div className="flex items-center justify-between mb-2">
                          <Package className="h-4 w-4 text-blue-600" />
                          <Badge variant="secondary" className="text-xs">
                            Regular
                          </Badge>
                        </div>
                        <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                          {regularInfo?.total || 0}
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                          {regularInfo?.active || 0} active
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
                        <div className="flex items-center justify-between mb-2">
                          <Layers className="h-4 w-4 text-purple-600" />
                          <Badge variant="secondary" className="text-xs">
                            Variant
                          </Badge>
                        </div>
                        <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                          {variantInfo?.total || 0}
                        </p>
                        <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                          {variantInfo?.active || 0} active
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="text-sm font-medium mb-3">
                        Stock Status Comparison
                      </h4>
                      <div className="space-y-3">
                        {["In Stock", "Low Stock", "Out of Stock"].map(
                          (status) => {
                            const regularValue =
                              status === "In Stock"
                                ? regularInfo?.inStock
                                : status === "Low Stock"
                                ? regularInfo?.lowStock
                                : regularInfo?.outOfStock || 0;
                            const variantValue =
                              status === "In Stock"
                                ? variantInfo?.products?.inStock
                                : status === "Low Stock"
                                ? variantInfo?.products?.lowStock
                                : variantInfo?.products?.outOfStock || 0;

                            return (
                              <div
                                key={status}
                                className="flex items-center gap-3"
                              >
                                <div className="w-24 text-sm">{status}</div>
                                <div className="flex-1 flex items-center gap-2">
                                  <div className="flex-1 bg-blue-100 dark:bg-blue-900/20 rounded">
                                    <div
                                      className="h-6 bg-blue-500 rounded transition-all duration-500"
                                      style={{
                                        width: `${
                                          (regularValue /
                                            (regularInfo?.total || 1)) *
                                          100
                                        }%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-xs w-8 text-right">
                                    {regularValue}
                                  </span>
                                </div>
                                <div className="flex-1 flex items-center gap-2">
                                  <div className="flex-1 bg-purple-100 dark:bg-purple-900/20 rounded">
                                    <div
                                      className="h-6 bg-purple-500 rounded transition-all duration-500"
                                      style={{
                                        width: `${
                                          (variantValue /
                                            (variantInfo?.total || 1)) *
                                          100
                                        }%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-xs w-8 text-right">
                                    {variantValue}
                                  </span>
                                </div>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Variant Performance Metrics */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-indigo-600" />
                  Variant Performance Metrics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <MetricCard
                    title="Average Variants per Product"
                    value={
                      variantInfo?.total
                        ? Math.round(
                            variantInfo.variants.total / variantInfo.total
                          )
                        : 0
                    }
                    description="Across all variant products"
                    icon={<Layers className="h-4 w-4" />}
                  />
                  <MetricCard
                    title="Variant Activation Rate"
                    value={`${Math.round(
                      ((variantInfo?.variants?.active || 0) /
                        (variantInfo?.variants?.total || 1)) *
                        100
                    )}%`}
                    description="Currently active variants"
                    icon={<Eye className="h-4 w-4" />}
                  />
                  <MetricCard
                    title="Stock Fill Rate"
                    value={`${Math.round(
                      ((variantInfo?.variants?.inStock || 0) /
                        (variantInfo?.variants?.active || 1)) *
                        100
                    )}%`}
                    description="Active variants with stock"
                    icon={<ShoppingBag className="h-4 w-4" />}
                  />
                  <MetricCard
                    title="Critical Stock"
                    value={
                      (variantInfo?.variants?.lowStock || 0) +
                      (variantInfo?.variants?.outOfStock || 0)
                    }
                    description="Need immediate attention"
                    icon={<AlertTriangle className="h-4 w-4" />}
                    highlight
                  />
                </div>
              </CardContent>
            </Card>

            {/* Stock Trend Analysis */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Stock Level Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={[
                        { name: "Week 1", regular: 85, variant: 92 },
                        { name: "Week 2", regular: 88, variant: 88 },
                        { name: "Week 3", regular: 82, variant: 85 },
                        { name: "Week 4", regular: 90, variant: 87 },
                      ]}
                    >
                      <defs>
                        <linearGradient
                          id="colorRegular"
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
                        <linearGradient
                          id="colorVariant"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#8b5cf6"
                            stopOpacity={0.3}
                          />
                          <stop
                            offset="95%"
                            stopColor="#8b5cf6"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" fontSize={12} tickLine={false} />
                      <YAxis fontSize={12} tickLine={false} />
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="opacity-30"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="regular"
                        stroke="#3b82f6"
                        fillOpacity={1}
                        fill="url(#colorRegular)"
                        strokeWidth={2}
                        name="Regular Products"
                      />
                      <Area
                        type="monotone"
                        dataKey="variant"
                        stroke="#8b5cf6"
                        fillOpacity={1}
                        fill="url(#colorVariant)"
                        strokeWidth={2}
                        name="Variant Products"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Helper Components remain the same...
function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="shadow-sm">
            <CardContent className="pt-6">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-80 w-full" />
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-80 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function NoDataState() {
  return (
    <Card className="shadow-sm">
      <CardContent className="flex flex-col items-center justify-center py-12">
        <div className="p-4 rounded-full bg-muted mb-4">
          <Layers className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-lg mb-2">
          No Variant Data Available
        </h3>
        <p className="text-muted-foreground text-center max-w-sm">
          Variant analytics will appear here once you have products with
          variants enabled.
        </p>
      </CardContent>
    </Card>
  );
}

interface StatsCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: React.ReactNode;
  color: "purple" | "indigo" | "green" | "orange";
  trend?: React.ReactNode;
  highlight?: boolean;
}

function StatsCard({
  title,
  value,
  subValue,
  icon,
  color,
  trend,
  highlight,
}: StatsCardProps) {
  const colorClasses = {
    purple:
      "bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400",
    indigo:
      "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400",
    green:
      "bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400",
    orange:
      "bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400",
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <Card
        className={cn(
          "shadow-sm hover:shadow-lg transition-all",
          highlight && "ring-2 ring-orange-500"
        )}
      >
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                {title}
              </p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold">{value}</p>
                {trend}
              </div>
              {subValue && (
                <p className="text-xs text-muted-foreground">{subValue}</p>
              )}
            </div>
            <div className={cn("p-3 rounded-xl", colorClasses[color])}>
              {icon}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

interface InsightCardProps {
  title: string;
  value: string;
  description: string;
  type: "success" | "warning" | "info" | "error";
}

function InsightCard({ title, value, description, type }: InsightCardProps) {
  const typeClasses = {
    success:
      "bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800",
    warning:
      "bg-yellow-50 dark:bg-yellow-950/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800",
    info: "bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    error:
      "bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800",
  };

  const iconClasses = {
    success: "text-green-600 dark:text-green-400",
    warning: "text-yellow-600 dark:text-yellow-400",
    info: "text-blue-600 dark:text-blue-400",
    error: "text-red-600 dark:text-red-400",
  };

  return (
    <div className={cn("p-3 rounded-lg border", typeClasses[type])}>
      <div className="flex items-start gap-3">
        <Info className={cn("h-4 w-4 mt-0.5", iconClasses[type])} />
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{title}</p>
            <p className="text-sm font-semibold">{value}</p>
          </div>
          <p className="text-xs opacity-90">{description}</p>
        </div>
      </div>
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
  highlight?: boolean;
}

function MetricCard({
  title,
  value,
  description,
  icon,
  highlight,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "p-4 rounded-lg border bg-card transition-all hover:shadow-md",
        highlight && "border-orange-500 bg-orange-50/50 dark:bg-orange-950/20"
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className={cn(
            "p-2 rounded-lg",
            highlight
              ? "bg-orange-100 dark:bg-orange-900/50 text-orange-600 dark:text-orange-400"
              : "bg-muted text-muted-foreground"
          )}
        >
          {icon}
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <p className="text-xs text-muted-foreground/80">{description}</p>
      </div>
    </div>
  );
}

// Add TooltipProvider wrapper
export function VariantStockAnalyticsWrapper() {
  return (
    <TooltipProvider>
      <VariantStockAnalytics />
    </TooltipProvider>
  );
}
