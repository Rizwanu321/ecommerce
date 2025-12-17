// frontend/app/admin/analytics/stock/components/stock-analytics-management.tsx
"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { StockOverviewCards } from "./stock-overview-cards";
import { StockDistributionChart } from "./stock-distribution-chart";
import { LowStockAlerts } from "./low-stock-alerts";
import { StockTrendsChart } from "./stock-trends-chart";
import { StockReportTable } from "./stock-report-table";
import { StockAnalyticsFilters } from "./stock-analytics-filters";
import { VariantStockAnalyticsWrapper as VariantStockAnalytics } from "./variant-stock-analytics";
import { RegularProductsAnalytics } from "./regular-products-analytics";
import { CheckCircle, XCircle, Info, Settings, History } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StockInsights } from "./stock-insights";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StockHistoryTab } from "./stock-history/StockHistoryTab";
import {
  RefreshCw,
  Download,
  Calendar,
  FileText,
  Package,
  Layers,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  Eye,
  Activity,
  Sparkles,
} from "lucide-react";
import { useStockAnalytics } from "@/hooks/use-stock-analytics";
import { useVariantAnalytics } from "@/hooks/use-variant-analytics";
import { useQueryClient } from "@tanstack/react-query";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import CountUp from "react-countup";

export function EnhancedStockAnalytics() {
  const [filters, setFilters] = useState({
    includeDeleted: false,
    dateRange: "30d",
    stockStatus: "all",
    category: "all",
  });

  const router = useRouter();
  const queryClient = useQueryClient();

  // Use both hooks to get complete data
  const {
    data: analytics,
    isLoading: analyticsLoading,
    error: analyticsError,
    refetch: refetchAnalytics,
  } = useStockAnalytics(filters.includeDeleted);

  const {
    data: variantData,
    isLoading: variantLoading,
    error: variantError,
    refetch: refetchVariants,
  } = useVariantAnalytics();

  const isLoading = analyticsLoading || variantLoading;
  const error = analyticsError || variantError;

  // Determine product types from variant analytics data
  const productBreakdown = useMemo(() => {
    if (!analytics && !variantData) return null;

    // Use variant analytics data for breakdown
    if (variantData?.breakdown) {
      const regular = variantData.breakdown.regular || {};
      const variant = variantData.breakdown.variant || {};

      const regularTotal = regular.total || 0;
      const variantTotal = variant.total || 0;

      const hasRegularProducts = regularTotal > 0;
      const hasVariantProducts = variantTotal > 0;

      // Get variant fields from either source
      const hasVariantFields =
        variantData?.hasVariantFields ||
        analytics?.settings?.stockManagement?.hasVariantFields ||
        false;

      console.log("Product Breakdown from Variant Analytics:", {
        regularTotal,
        variantTotal,
        hasRegularProducts,
        hasVariantProducts,
        hasVariantFields,
      });

      return {
        hasRegularProducts,
        hasVariantProducts,
        hasVariantFields,
        hasMixedInventory: hasRegularProducts && hasVariantProducts,
        regularCount: regularTotal,
        variantCount: variantTotal,
        regularPercentage:
          regularTotal + variantTotal > 0
            ? Math.round((regularTotal / (regularTotal + variantTotal)) * 100)
            : 0,
        variantPercentage:
          regularTotal + variantTotal > 0
            ? Math.round((variantTotal / (regularTotal + variantTotal)) * 100)
            : 0,
        breakdown: variantData.breakdown,
      };
    }

    // Fallback: try to determine from analytics data
    const hasVariantFields =
      analytics?.settings?.stockManagement?.hasVariantFields || false;
    const total = analytics?.total || 0;

    // If we don't have breakdown data, show tabs based on variant fields setting
    return {
      hasRegularProducts: total > 0,
      hasVariantProducts: hasVariantFields && total > 0,
      hasVariantFields,
      hasMixedInventory: hasVariantFields && total > 0,
      regularCount: total,
      variantCount: 0,
      regularPercentage: 100,
      variantPercentage: 0,
    };
  }, [analytics, variantData]);

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["stock-analytics"] });
    queryClient.invalidateQueries({ queryKey: ["stock-report"] });
    queryClient.invalidateQueries({ queryKey: ["variant-analytics"] });
    toast.success("Analytics refreshed");
    refetchAnalytics();
    refetchVariants();
  };

  const handleExportReport = () => {
    toast.info("Exporting stock report...");
    // TODO: Implement CSV export
  };

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center justify-center h-96"
      >
        <Card className="max-w-md w-full shadow-xl border-0">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1">
                Failed to Load Analytics
              </h3>
              <p className="text-sm text-muted-foreground">
                Unable to fetch stock analytics data
              </p>
            </div>
            <Button onClick={handleRefresh} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Enhanced Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between gap-6 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-2xl p-6 border shadow-sm"
        >
          <div className="flex items-start gap-4">
            <div className="hidden sm:block">
              <div className="h-16 w-1 bg-gradient-to-b from-blue-500 via-purple-500 to-pink-500 rounded-full shadow-lg" />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Stock Analytics Dashboard
              </h2>
              <p className="text-sm text-muted-foreground">
                {productBreakdown?.hasMixedInventory
                  ? "Mixed inventory with variant and regular products"
                  : productBreakdown?.hasVariantProducts
                  ? "Primarily variant-based inventory"
                  : productBreakdown?.hasRegularProducts
                  ? "Standard inventory tracking"
                  : "Configure your inventory settings to get started"}
              </p>

              {/* Inventory Composition */}
              {productBreakdown &&
                (productBreakdown.regularCount > 0 ||
                  productBreakdown.variantCount > 0) && (
                  <div className="flex items-center gap-3 mt-3">
                    {productBreakdown.regularCount > 0 && (
                      <Badge variant="secondary" className="gap-1.5">
                        <Package className="h-3 w-3" />
                        {productBreakdown.regularCount} Regular
                      </Badge>
                    )}
                    {productBreakdown.variantCount > 0 && (
                      <Badge variant="secondary" className="gap-1.5">
                        <Layers className="h-3 w-3" />
                        {productBreakdown.variantCount} Variant
                      </Badge>
                    )}
                  </div>
                )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading}
              className="shadow-sm bg-white/80 dark:bg-gray-800/80 backdrop-blur"
            >
              <RefreshCw
                className={cn("h-4 w-4", isLoading && "animate-spin")}
              />
              <span className="hidden sm:inline ml-2">Refresh</span>
            </Button>

            <Button
              variant="outline"
              onClick={handleExportReport}
              size="sm"
              className="shadow-sm bg-white/80 dark:bg-gray-800/80 backdrop-blur"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline ml-2">Export</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="shadow-sm bg-white/80 dark:bg-gray-800/80 backdrop-blur"
            >
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline ml-2">Schedule</span>
            </Button>
          </div>
        </motion.div>

        {/* Filters */}
        <StockAnalyticsFilters filters={filters} onFiltersChange={setFilters} />

        {/* Overview Cards */}
        <StockOverviewCards analytics={analytics} isLoading={isLoading} />

        {/* Enhanced Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="w-full h-auto p-1.5 bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-inner flex flex-wrap gap-1">
            <TabsTrigger
              value="overview"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-md transition-all flex-1 sm:flex-initial"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Overview</span>
              <span className="sm:hidden">Overview</span>
            </TabsTrigger>

            {/* Show Variants tab if there are variant products */}
            {productBreakdown?.hasVariantProducts && (
              <TabsTrigger
                value="variants"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-md transition-all flex-1 sm:flex-initial"
              >
                <Layers className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Variants</span>
                <span className="sm:hidden">Variants</span>
                {productBreakdown.variantCount > 0 && (
                  <Badge variant="secondary" className="ml-2 text-xs">
                    {productBreakdown.variantCount}
                  </Badge>
                )}
              </TabsTrigger>
            )}

            {/* Show Products tab if there are regular products */}
            {productBreakdown?.hasRegularProducts && (
              <TabsTrigger
                value="regular"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-md transition-all flex-1 sm:flex-initial"
              >
                <Package className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Products</span>
                <span className="sm:hidden">Regular</span>
                {productBreakdown.regularCount > 0 && (
                  <Badge variant="secondary" className="ml-2 text-xs">
                    {productBreakdown.regularCount}
                  </Badge>
                )}
              </TabsTrigger>
            )}

            <TabsTrigger
              value="alerts"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-md transition-all flex-1 sm:flex-initial"
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Alerts</span>
              <span className="sm:hidden">Alerts</span>
              {(analytics?.lowStock || 0) + (analytics?.outOfStock || 0) >
                0 && (
                <Badge
                  variant="destructive"
                  className="ml-2 text-xs animate-pulse"
                >
                  {(analytics?.lowStock || 0) + (analytics?.outOfStock || 0)}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="reports"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-md transition-all flex-1 sm:flex-initial"
            >
              <FileText className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Reports</span>
              <span className="sm:hidden">Reports</span>
            </TabsTrigger>

            <TabsTrigger
              value="trends"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-md transition-all flex-1 sm:flex-initial"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Trends</span>
              <span className="sm:hidden">Trends</span>
            </TabsTrigger>

            <TabsTrigger
              value="history"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-md transition-all flex-1 sm:flex-initial"
            >
              <History className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Stock History</span>
              <span className="sm:hidden">History</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab Contents */}
          <TabsContent value="overview" className="space-y-6 mt-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Product Type Distribution Card */}
              {productBreakdown?.hasMixedInventory && (
                <ProductTypeDistribution
                  breakdown={productBreakdown}
                  analytics={analytics}
                  variantData={variantData}
                />
              )}

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <StockDistributionChart
                  analytics={analytics}
                  isLoading={isLoading}
                />
                <StockInsights analytics={analytics} isLoading={isLoading} />
              </div>
            </motion.div>
          </TabsContent>

          {/* Variant Products Tab */}
          {productBreakdown?.hasVariantProducts && (
            <TabsContent value="variants" className="space-y-6 mt-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <VariantStockAnalytics />
              </motion.div>
            </TabsContent>
          )}

          {/* Regular Products Tab */}
          {productBreakdown?.hasRegularProducts && (
            <TabsContent value="regular" className="space-y-6 mt-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <RegularProductsAnalytics
                  analytics={analytics}
                  filters={filters}
                  isLoading={isLoading}
                />
              </motion.div>
            </TabsContent>
          )}

          <TabsContent value="alerts" className="space-y-6 mt-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <LowStockAlerts analytics={analytics} isLoading={isLoading} />
            </motion.div>
          </TabsContent>

          <TabsContent value="reports" className="space-y-6 mt-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <StockReportTable filters={filters} isLoading={isLoading} />
            </motion.div>
          </TabsContent>

          <TabsContent value="trends" className="space-y-6 mt-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <StockTrendsChart filters={filters} isLoading={isLoading} />
            </motion.div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6 mt-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <StockHistoryTab filters={filters} />
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </TooltipProvider>
  );
}

// Product Type Distribution Component - Updated to use variant data
function ProductTypeDistribution({ breakdown, analytics, variantData }: any) {
  // Use variant data for accurate stats
  const variantBreakdown = variantData?.breakdown || breakdown.breakdown || {};
  const router = useRouter();

  const data = [
    {
      id: "regular-products-stat",
      name: "Regular Products",
      value: breakdown.regularCount,
      percentage: breakdown.regularPercentage,
      color: "#3b82f6",
      icon: Package,
      stats: {
        active: variantBreakdown.regular?.active || 0,
        inStock: variantBreakdown.regular?.inStock || 0,
        lowStock: variantBreakdown.regular?.lowStock || 0,
        outOfStock: variantBreakdown.regular?.outOfStock || 0,
      },
    },
    {
      id: "variant-products-stat",
      name: "Variant Products",
      value: breakdown.variantCount,
      percentage: breakdown.variantPercentage,
      color: "#8b5cf6",
      icon: Layers,
      stats: {
        active: variantBreakdown.variant?.active || 0,
        inStock: variantBreakdown.variant?.products?.inStock || 0,
        lowStock: variantBreakdown.variant?.products?.lowStock || 0,
        outOfStock: variantBreakdown.variant?.products?.outOfStock || 0,
      },
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="overflow-hidden border-0 shadow-xl bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <CardTitle>Inventory Composition</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Product type distribution across your inventory
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {data.map((item, index) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: index === 0 ? -20 : 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + index * 0.1 }}
                  className="relative group"
                >
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-700 opacity-50 group-hover:opacity-100 transition-opacity" />

                  <div className="relative p-6 space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="p-3 rounded-xl shadow-md"
                          style={{ backgroundColor: `${item.color}20` }}
                        >
                          <Icon
                            className="h-6 w-6"
                            style={{ color: item.color }}
                          />
                        </div>
                        <div>
                          <h3 className="font-semibold">{item.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {item.percentage}% of inventory
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-bold">
                          <CountUp end={item.value} duration={1} />
                        </p>
                        <p className="text-xs text-muted-foreground">
                          products
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-2">
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.percentage}%` }}
                          transition={{ duration: 1, delay: 0.3 }}
                          className="h-full rounded-full transition-all"
                          style={{ backgroundColor: item.color }}
                        />
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            Active
                          </span>
                          <Eye className="h-3 w-3 text-green-600" />
                        </div>
                        <p className="text-lg font-semibold mt-1">
                          {item.stats.active}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            In Stock
                          </span>
                          <Activity className="h-3 w-3 text-blue-600" />
                        </div>
                        <p className="text-lg font-semibold mt-1">
                          {item.stats.inStock}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            Low Stock
                          </span>
                          <AlertTriangle className="h-3 w-3 text-amber-600" />
                        </div>
                        <p className="text-lg font-semibold mt-1">
                          {item.stats.lowStock}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-white dark:bg-gray-900 border">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            Out of Stock
                          </span>
                          <AlertTriangle className="h-3 w-3 text-red-600" />
                        </div>
                        <p className="text-lg font-semibold mt-1">
                          {item.stats.outOfStock}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Info className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium text-sm">
                    Mixed Inventory Management
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Track both regular and variant-based products efficiently
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => router.push("/admin/settings/product-fields")}
              >
                <Settings className="h-4 w-4" />
                Configure Settings
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
