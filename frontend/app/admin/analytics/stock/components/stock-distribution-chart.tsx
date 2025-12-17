// frontend/app/admin/analytics/stock/components/stock-distribution-chart.tsx
"use client";

import { cn } from "@/lib/utils";
import { Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Package,
  Settings,
  TrendingUp,
  Info,
  Layers,
  BarChart3,
  PieChartIcon,
  AlertTriangle,
  CheckCircle,
  XCircle,
  HelpCircle,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";

interface StockDistributionChartProps {
  analytics: any;
  isLoading: boolean;
}

export function StockDistributionChart({
  analytics,
  isLoading,
}: StockDistributionChartProps) {
  if (isLoading) {
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent>
          <div className="h-80 flex items-center justify-center">
            <Skeleton className="h-64 w-64 rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analytics?.stockManagementEnabled) {
    return (
      <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Stock Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 flex flex-col items-center justify-center space-y-4">
            <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-full flex items-center justify-center animate-pulse">
              <Settings className="h-10 w-10 text-muted-foreground" />
            </div>
            <div className="text-center space-y-2">
              <p className="font-medium">Stock Management Disabled</p>
              <p className="text-sm text-muted-foreground max-w-sm">
                Enable stock management in settings to view distribution
                analytics
              </p>
            </div>
            <Badge variant="outline" className="bg-gray-100 dark:bg-gray-800">
              Configuration Required
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Prepare data based on what's actually in the response
  const total = analytics?.total || 0;
  const productsWithStock = analytics?.productsWithStock || 0;
  const productsWithoutStock = analytics?.productsWithoutStock || 0;
  const lowStock = analytics?.lowStock || 0;
  const outOfStock = analytics?.outOfStock || 0;
  const active = analytics?.active || 0;

  // Calculate in-stock properly
  const inStock = productsWithStock - lowStock - outOfStock;

  // Main distribution data
  const stockData = [
    {
      name: "In Stock",
      value: Math.max(0, inStock),
      color: "#10b981",
      icon: CheckCircle,
      description: "Adequate inventory levels",
      percentage:
        active > 0 ? ((Math.max(0, inStock) / active) * 100).toFixed(1) : "0",
    },
    {
      name: "Low Stock",
      value: lowStock,
      color: "#f59e0b",
      icon: AlertTriangle,
      description: `Below ${analytics?.lowStockThreshold || 10} units`,
      percentage: active > 0 ? ((lowStock / active) * 100).toFixed(1) : "0",
    },
    {
      name: "Out of Stock",
      value: outOfStock,
      color: "#ef4444",
      icon: XCircle,
      description: "Zero inventory",
      percentage: active > 0 ? ((outOfStock / active) * 100).toFixed(1) : "0",
    },
    {
      name: "No Tracking",
      value: productsWithoutStock,
      color: "#6b7280",
      icon: HelpCircle,
      description: "Stock not monitored",
      percentage:
        active > 0 ? ((productsWithoutStock / active) * 100).toFixed(1) : "0",
    },
  ].filter((item) => item.value > 0);

  // Status breakdown data for bar chart
  const statusData = [
    { status: "Active", count: analytics?.active || 0, color: "#10b981" },
    { status: "Inactive", count: analytics?.inactive || 0, color: "#6b7280" },
    { status: "Deleted", count: analytics?.deleted || 0, color: "#ef4444" },
  ];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const Icon = data.icon;
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-background/95 backdrop-blur-sm border rounded-xl shadow-2xl p-4 min-w-[200px]"
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${data.color}20` }}
            >
              {Icon && (
                <Icon className="h-5 w-5" style={{ color: data.color }} />
              )}
            </div>
            <div>
              <span className="font-semibold text-sm">{data.name}</span>
              <p className="text-xs text-muted-foreground">
                {data.description}
              </p>
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Count:</span>
              <span className="font-bold text-sm">{data.value}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Percentage:</span>
              <span className="font-bold text-sm">{data.percentage}%</span>
            </div>
          </div>
        </motion.div>
      );
    }
    return null;
  };

  // Calculate stock health score
  const stockHealthScore =
    productsWithStock > 0
      ? Math.round(((inStock + lowStock * 0.5) / productsWithStock) * 100)
      : 0;

  const getHealthColor = (score: number) => {
    if (score >= 80) return "text-green-600 dark:text-green-400";
    if (score >= 60) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getHealthLabel = (score: number) => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Fair";
    return "Critical";
  };

  if (stockData.length === 0 && productsWithStock === 0) {
    return (
      <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            Stock Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 flex flex-col items-center justify-center space-y-4">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/20 dark:to-purple-900/20 rounded-full flex items-center justify-center"
            >
              <Package className="h-12 w-12 text-blue-600 dark:text-blue-400" />
            </motion.div>
            <div className="text-center space-y-2">
              <p className="font-medium text-lg">
                Stock Tracking Not Configured
              </p>
              <p className="text-sm text-muted-foreground max-w-sm">
                {productsWithoutStock} products don't have stock tracking
                enabled. Enable stock field for products to see distribution.
              </p>
            </div>
            <Badge variant="secondary" className="gap-1">
              <Info className="w-3 h-3" />
              {productsWithoutStock} Products without tracking
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500">
              <BarChart3 className="h-5 w-5 text-white" />
            </div>
            Stock Distribution Analysis
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-medium">
              {total} Total Products
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "text-xs font-medium",
                getHealthColor(stockHealthScore)
              )}
            >
              {getHealthLabel(stockHealthScore)} Health
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="pie" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pie" className="text-xs">
              <PieChartIcon className="w-4 h-4 mr-2" />
              Distribution
            </TabsTrigger>
            <TabsTrigger value="details" className="text-xs">
              <BarChart3 className="w-4 h-4 mr-2" />
              Details
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pie" className="space-y-4">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    {stockData.map((entry, index) => (
                      <linearGradient
                        key={`gradient-${index}`}
                        id={`gradient-${entry.name.replace(/\s+/g, "")}`}
                      >
                        <stop
                          offset="0%"
                          stopColor={entry.color}
                          stopOpacity={0.8}
                        />
                        <stop
                          offset="100%"
                          stopColor={entry.color}
                          stopOpacity={1}
                        />
                      </linearGradient>
                    ))}
                  </defs>
                  <Pie
                    data={stockData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    animationBegin={0}
                    animationDuration={800}
                  >
                    {stockData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={`url(#gradient-${entry.name.replace(
                          /\s+/g,
                          ""
                        )})`}
                        stroke={entry.color}
                        strokeWidth={1}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legend with Progress Bars */}
            <div className="space-y-3">
              {stockData.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="group"
                  >
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-800/50 dark:to-gray-700/30 border hover:shadow-md transition-all duration-200 hover:scale-[1.02]">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm"
                        style={{ backgroundColor: `${item.color}20` }}
                      >
                        <Icon
                          className="h-5 w-5"
                          style={{ color: item.color }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">
                            {item.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold">
                              {item.value}
                            </span>
                            <Badge
                              variant="secondary"
                              className="text-xs px-1.5 py-0"
                            >
                              {item.percentage}%
                            </Badge>
                          </div>
                        </div>
                        <Progress
                          value={parseFloat(item.percentage)}
                          className="h-1.5 mb-1"
                          style={
                            {
                              "--progress-background": item.color,
                            } as React.CSSProperties
                          }
                        />
                        <span className="text-xs text-muted-foreground">
                          {item.description}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Stock Health Indicator */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-6 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border"
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Stock Health Score
                </h4>
                <span
                  className={cn(
                    "text-2xl font-bold",
                    getHealthColor(stockHealthScore)
                  )}
                >
                  {stockHealthScore}%
                </span>
              </div>
              <Progress
                value={stockHealthScore}
                className="h-2"
                style={
                  {
                    "--progress-background":
                      stockHealthScore >= 80
                        ? "#10b981"
                        : stockHealthScore >= 60
                        ? "#f59e0b"
                        : "#ef4444",
                  } as React.CSSProperties
                }
              />
              <p className="text-xs text-muted-foreground mt-2">
                Based on stock availability across {productsWithStock} tracked
                products
              </p>
            </motion.div>
          </TabsContent>

          <TabsContent value="details" className="space-y-4">
            {/* Summary Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-200 dark:border-green-800">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Products with Stock
                      </p>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                        {productsWithStock}
                      </p>
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                        {((productsWithStock / total) * 100).toFixed(1)}% of
                        total
                      </p>
                    </div>
                    <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                      <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-950/20 dark:to-slate-950/20 border-gray-200 dark:border-gray-800">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        No Stock Tracking
                      </p>
                      <p className="text-2xl font-bold text-gray-700 dark:text-gray-300">
                        {productsWithoutStock}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {((productsWithoutStock / total) * 100).toFixed(1)}% of
                        total
                      </p>
                    </div>
                    <div className="p-3 bg-gray-100 dark:bg-gray-900/30 rounded-lg">
                      <HelpCircle className="h-6 w-6 text-gray-600 dark:text-gray-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Breakdown */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <h4 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  Detailed Stock Breakdown
                </h4>
                <div className="space-y-3">
                  {stockData.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: `${item.color}20` }}
                          >
                            <Icon
                              className="h-4 w-4"
                              style={{ color: item.color }}
                            />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.description}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{item.value}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.percentage}%
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Product Status Breakdown */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <h4 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Product Status Overview
                </h4>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={statusData}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="opacity-30"
                      />
                      <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Insights Section */}
        <AnimatePresence>
          {(outOfStock > 0 || lowStock > 5) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-4 rounded-xl bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20 border border-yellow-200 dark:border-yellow-800"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                    Attention Required
                  </p>
                  <p className="text-xs text-yellow-800 dark:text-yellow-200">
                    {outOfStock > 0 &&
                      `${outOfStock} products are out of stock. `}
                    {lowStock > 5 &&
                      `${lowStock} products have low stock levels.`}
                  </p>
                  <button className="text-xs font-medium text-yellow-700 dark:text-yellow-300 hover:underline mt-1">
                    View affected products →
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {stockHealthScore >= 80 && outOfStock === 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border border-green-200 dark:border-green-800"
            >
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <p className="text-sm font-medium text-green-900 dark:text-green-100">
                    Excellent Stock Health
                  </p>
                  <p className="text-xs text-green-800 dark:text-green-200">
                    Your inventory is well-maintained with{" "}
                    {((inStock / productsWithStock) * 100).toFixed(1)}% of
                    tracked products having adequate stock levels.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
