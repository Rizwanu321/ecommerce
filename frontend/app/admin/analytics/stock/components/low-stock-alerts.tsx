// frontend/app/admin/analytics/stock/components/low-stock-alerts.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  XCircle,
  ExternalLink,
  Package,
  Settings,
  Layers,
  ChevronDown,
  ChevronRight,
  Search,
  Filter,
  TrendingDown,
  Clock,
  Bell,
  BellOff,
  ArrowUpRight,
  BarChart3,
  Info,
  CheckCircle,
  RefreshCw,
  Eye,
  TrendingUp,
  ShoppingCart,
  Zap,
  Sparkles,
  AlertOctagon,
  Minus,
} from "lucide-react";
import { useStockReport } from "@/hooks/use-stock-analytics";
import { useRouter } from "next/navigation";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import Image from "next/image";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  AreaChart,
  Area,
} from "recharts";
import CountUp from "react-countup";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface LowStockAlertsProps {
  analytics: any;
  isLoading: boolean;
}

interface AlertProduct {
  _id: string;
  name: string;
  stockStatus: string;
  stockValue?: number | null;
  hasVariants: boolean;
  totalStock?: number;
  lowestStock?: number;
  activeVariants?: number;
  variantDetails?: any[];
  images?: string[];
  categoryName?: string;
  lastUpdated: string;
}

interface AlertStats {
  critical: number;
  warning: number;
  total: number;
  percentageOfTotal: number;
  trend: "up" | "down" | "stable";
}

export function LowStockAlerts({ analytics, isLoading }: LowStockAlertsProps) {
  // ALL HOOKS MUST BE DECLARED FIRST
  const router = useRouter();
  const { data: stockReport, isLoading: reportLoading } = useStockReport({
    includeDeleted: false,
  });

  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(
    new Set()
  );
  const [filterType, setFilterType] = useState<"all" | "critical" | "warning">(
    "all"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(
    new Set()
  );
  const [viewMode, setViewMode] = useState<"grid" | "list" | "compact">("grid");
  const [selectedTab, setSelectedTab] = useState("overview");

  // Process products from report
  const allProducts = useMemo(() => {
    if (!stockReport?.products) return [];

    if (Array.isArray(stockReport.products)) {
      return stockReport.products;
    }

    return [
      ...(stockReport.products.lowStock || []),
      ...(stockReport.products.outOfStock || []),
      ...(stockReport.products.inStock || []),
    ].filter(
      (p) => p.stockStatus === "low-stock" || p.stockStatus === "out-of-stock"
    );
  }, [stockReport]);

  const criticalProducts = useMemo(
    () => allProducts.filter((p: any) => p.stockStatus === "out-of-stock"),
    [allProducts]
  );

  const warningProducts = useMemo(
    () => allProducts.filter((p: any) => p.stockStatus === "low-stock"),
    [allProducts]
  );

  // Calculate statistics
  const alertStats: AlertStats = useMemo(() => {
    const total = criticalProducts.length + warningProducts.length;
    const percentageOfTotal =
      analytics?.active > 0 ? Math.round((total / analytics.active) * 100) : 0;

    // Calculate trend based on historical data (mock for now)
    let trend: "up" | "down" | "stable" = "stable";
    if (total > 15) trend = "up";
    else if (total < 10 && total > 0) trend = "down";

    return {
      critical: criticalProducts.length,
      warning: warningProducts.length,
      total,
      percentageOfTotal,
      trend,
    };
  }, [criticalProducts, warningProducts, analytics]);

  // Filter products
  const filteredProducts = useMemo(() => {
    let products = [...allProducts];

    if (filterType === "critical") {
      products = products.filter((p) => p.stockStatus === "out-of-stock");
    } else if (filterType === "warning") {
      products = products.filter((p) => p.stockStatus === "low-stock");
    }

    if (searchTerm) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.categoryName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return products;
  }, [allProducts, filterType, searchTerm]);

  // Mock trend data for charts
  const trendData = useMemo(
    () => [
      { date: "Mon", critical: 8, warning: 12, total: 20 },
      { date: "Tue", critical: 10, warning: 15, total: 25 },
      { date: "Wed", critical: 7, warning: 11, total: 18 },
      { date: "Thu", critical: 12, warning: 18, total: 30 },
      { date: "Fri", critical: 9, warning: 14, total: 23 },
      { date: "Sat", critical: 11, warning: 16, total: 27 },
      {
        date: "Today",
        critical: alertStats.critical,
        warning: alertStats.warning,
        total: alertStats.total,
      },
    ],
    [alertStats]
  );

  // Handler functions
  const toggleExpand = (productId: string) => {
    const newExpanded = new Set(expandedProducts);
    if (newExpanded.has(productId)) {
      newExpanded.delete(productId);
    } else {
      newExpanded.add(productId);
    }
    setExpandedProducts(newExpanded);
  };

  const toggleSelection = (productId: string) => {
    const newSelection = new Set(selectedProducts);
    if (newSelection.has(productId)) {
      newSelection.delete(productId);
    } else {
      newSelection.add(productId);
    }
    setSelectedProducts(newSelection);
  };

  const selectAll = () => {
    setSelectedProducts(new Set(filteredProducts.map((p) => p._id)));
  };

  const clearSelection = () => {
    setSelectedProducts(new Set());
  };

  // Loading state
  if (isLoading || reportLoading) {
    return <LoadingSkeleton />;
  }

  // Disabled state
  if (!analytics?.stockManagementEnabled) {
    return (
      <DisabledState onConfigure={() => router.push("/admin/settings/store")} />
    );
  }

  // Main render
  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Enhanced Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <SummaryCard
            title="Critical Alerts"
            value={alertStats.critical}
            icon={AlertOctagon}
            color="red"
            trend={alertStats.critical > 5 ? "up" : "stable"}
            onClick={() => setFilterType("critical")}
            description="Out of stock items"
            alert={alertStats.critical > 0}
          />
          <SummaryCard
            title="Warning Alerts"
            value={alertStats.warning}
            icon={AlertTriangle}
            color="amber"
            trend={alertStats.warning > 10 ? "up" : "stable"}
            onClick={() => setFilterType("warning")}
            description="Low stock items"
          />
          <SummaryCard
            title="Total Alerts"
            value={alertStats.total}
            icon={Bell}
            color="blue"
            trend={alertStats.trend}
            description={`${alertStats.percentageOfTotal}% of inventory`}
            chart={
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData.slice(-4)}>
                  <defs>
                    <linearGradient
                      id="alertGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#alertGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            }
          />
          <SummaryCard
            title="Alert Rate"
            value={`${alertStats.percentageOfTotal}%`}
            icon={BarChart3}
            color="purple"
            trend={alertStats.percentageOfTotal > 20 ? "up" : "down"}
            description="Of total inventory"
            suffix=""
          />
        </div>

        {/* Main Alert Section */}
        {alertStats.total > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50">
              <CardHeader className="pb-0">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg">
                      <Bell className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl">Alert Center</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Monitor and manage stock alerts
                      </p>
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedProducts.size > 0 && (
                      <div className="flex items-center gap-2 p-1 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                        <span className="text-sm font-medium px-2">
                          {selectedProducts.size} selected
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearSelection}
                          className="h-7"
                        >
                          Clear
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            /* Handle bulk restock */
                          }}
                          className="h-7"
                        >
                          <ShoppingCart className="h-3 w-3 mr-1" />
                          Bulk Restock
                        </Button>
                      </div>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.reload()}
                      className="h-8"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Tabs for different views */}
                <Tabs
                  value={selectedTab}
                  onValueChange={setSelectedTab}
                  className="mt-6"
                >
                  <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
                    <TabsTrigger value="overview" className="gap-2">
                      <BarChart3 className="h-4 w-4" />
                      <span className="hidden sm:inline">Overview</span>
                    </TabsTrigger>
                    <TabsTrigger value="alerts" className="gap-2">
                      <Bell className="h-4 w-4" />
                      <span className="hidden sm:inline">Alerts</span>
                    </TabsTrigger>
                    <TabsTrigger value="trends" className="gap-2">
                      <TrendingUp className="h-4 w-4" />
                      <span className="hidden sm:inline">Trends</span>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="mt-6">
                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="p-4 rounded-xl bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-950/20 dark:to-pink-950/20 border border-red-200 dark:border-red-800"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                            <Zap className="h-5 w-5 text-red-600 dark:text-red-400" />
                          </div>
                          <Badge variant="destructive" className="text-xs">
                            Urgent
                          </Badge>
                        </div>
                        <p className="text-2xl font-bold text-red-700 dark:text-red-300">
                          {criticalProducts.slice(0, 5).length}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Items need immediate restocking
                        </p>
                        <Progress
                          value={
                            (criticalProducts.slice(0, 5).length / 5) * 100
                          }
                          className="mt-2 h-1"
                        />
                      </motion.div>

                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border border-amber-200 dark:border-amber-800"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                            <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                          </div>
                          <Badge
                            variant="secondary"
                            className="text-xs bg-amber-100 dark:bg-amber-900/30"
                          >
                            This Week
                          </Badge>
                        </div>
                        <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                          {
                            warningProducts.filter((p: any) => {
                              const lastUpdated = new Date(p.lastUpdated);
                              const weekAgo = new Date();
                              weekAgo.setDate(weekAgo.getDate() - 7);
                              return lastUpdated >= weekAgo;
                            }).length
                          }
                        </p>
                        <p className="text-sm text-muted-foreground">
                          New alerts this week
                        </p>
                      </motion.div>

                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="p-4 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border border-green-200 dark:border-green-800"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                            <TrendingDown className="h-5 w-5 text-green-600 dark:text-green-400" />
                          </div>
                          <Badge
                            variant="secondary"
                            className="text-xs bg-green-100 dark:bg-green-900/30"
                          >
                            Trend
                          </Badge>
                        </div>
                        <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                          {alertStats.trend === "down"
                            ? "↓"
                            : alertStats.trend === "up"
                            ? "↑"
                            : "→"}
                          {Math.abs(alertStats.total - 20)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          vs. last period
                        </p>
                      </motion.div>
                    </div>

                    {/* Alert Trend Chart */}
                    <Card className="p-4 border-0 shadow-sm bg-gradient-to-br from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
                      <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-purple-600" />
                        Weekly Alert Trend
                      </h3>
                      <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={trendData}>
                            <defs>
                              <linearGradient
                                id="criticalGradient"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor="#ef4444"
                                  stopOpacity={0.3}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#ef4444"
                                  stopOpacity={0}
                                />
                              </linearGradient>
                              <linearGradient
                                id="warningGradient"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor="#f59e0b"
                                  stopOpacity={0.3}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#f59e0b"
                                  stopOpacity={0}
                                />
                              </linearGradient>
                            </defs>
                            <RechartsTooltip
                              content={({ active, payload }) => {
                                if (active && payload?.[0]) {
                                  return (
                                    <div className="bg-background/95 backdrop-blur border rounded-lg p-3 shadow-lg">
                                      <p className="text-sm font-medium mb-1">
                                        {payload[0].payload.date}
                                      </p>
                                      {payload.map(
                                        (entry: any, index: number) => (
                                          <div
                                            key={index}
                                            className="flex items-center gap-2 text-xs"
                                          >
                                            <div
                                              className="w-2 h-2 rounded-full"
                                              style={{
                                                backgroundColor: entry.color,
                                              }}
                                            />
                                            <span className="capitalize">
                                              {entry.name}:
                                            </span>
                                            <span className="font-medium">
                                              {entry.value}
                                            </span>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="critical"
                              stackId="1"
                              stroke="#ef4444"
                              fill="url(#criticalGradient)"
                              name="Critical"
                            />
                            <Area
                              type="monotone"
                              dataKey="warning"
                              stackId="1"
                              stroke="#f59e0b"
                              fill="url(#warningGradient)"
                              name="Warning"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </TabsContent>

                  <TabsContent value="alerts" className="mt-6 space-y-4">
                    {/* Filters and Search */}
                    <div className="flex flex-col md:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                        <Input
                          placeholder="Search products..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10 h-10"
                        />
                      </div>

                      <Select
                        value={filterType}
                        onValueChange={(v: any) => setFilterType(v)}
                      >
                        <SelectTrigger className="w-full md:w-48 h-10">
                          <Filter className="h-4 w-4 mr-2" />
                          <SelectValue placeholder="Filter alerts" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-gray-500" />
                              All Alerts ({alertStats.total})
                            </div>
                          </SelectItem>
                          <SelectItem value="critical">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-red-500" />
                              Critical ({alertStats.critical})
                            </div>
                          </SelectItem>
                          <SelectItem value="warning">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-amber-500" />
                              Warning ({alertStats.warning})
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={viewMode}
                        onValueChange={(v: any) => setViewMode(v)}
                      >
                        <SelectTrigger className="w-full md:w-32 h-10">
                          <Eye className="h-4 w-4 mr-2" />
                          <SelectValue placeholder="View" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="grid">Grid View</SelectItem>
                          <SelectItem value="list">List View</SelectItem>
                          <SelectItem value="compact">Compact</SelectItem>
                        </SelectContent>
                      </Select>

                      {filteredProducts.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={selectAll}
                          className="h-10"
                        >
                          Select All
                        </Button>
                      )}
                    </div>

                    {/* Alert List */}
                    <div
                      className={cn(
                        "transition-all duration-300",
                        viewMode === "grid"
                          ? "grid grid-cols-1 lg:grid-cols-2 gap-4"
                          : viewMode === "list"
                          ? "space-y-3"
                          : "space-y-2"
                      )}
                    >
                      <AnimatePresence mode="popLayout">
                        {filteredProducts.length === 0 ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="col-span-full text-center py-12"
                          >
                            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                            <p className="text-muted-foreground">
                              No alerts match your filters
                            </p>
                          </motion.div>
                        ) : (
                          filteredProducts.map(
                            (product: AlertProduct, idx: number) => (
                              <motion.div
                                key={product._id}
                                layout
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{
                                  delay: Math.min(idx * 0.05, 0.3),
                                }}
                              >
                                {viewMode === "compact" ? (
                                  <CompactAlertItem
                                    product={product}
                                    isSelected={selectedProducts.has(
                                      product._id
                                    )}
                                    onToggleSelection={() =>
                                      toggleSelection(product._id)
                                    }
                                    onViewDetails={() =>
                                      router.push(
                                        `/admin/products/${product._id}`
                                      )
                                    }
                                  />
                                ) : viewMode === "list" ? (
                                  <ListAlertItem
                                    product={product}
                                    isExpanded={expandedProducts.has(
                                      product._id
                                    )}
                                    isSelected={selectedProducts.has(
                                      product._id
                                    )}
                                    onToggleExpand={() =>
                                      toggleExpand(product._id)
                                    }
                                    onToggleSelection={() =>
                                      toggleSelection(product._id)
                                    }
                                    onViewDetails={() =>
                                      router.push(
                                        `/admin/products/${product._id}`
                                      )
                                    }
                                    lowStockThreshold={
                                      analytics?.lowStockThreshold || 10
                                    }
                                  />
                                ) : (
                                  <GridAlertItem
                                    product={product}
                                    isExpanded={expandedProducts.has(
                                      product._id
                                    )}
                                    isSelected={selectedProducts.has(
                                      product._id
                                    )}
                                    onToggleExpand={() =>
                                      toggleExpand(product._id)
                                    }
                                    onToggleSelection={() =>
                                      toggleSelection(product._id)
                                    }
                                    onViewDetails={() =>
                                      router.push(
                                        `/admin/products/${product._id}`
                                      )
                                    }
                                    lowStockThreshold={
                                      analytics?.lowStockThreshold || 10
                                    }
                                  />
                                )}
                              </motion.div>
                            )
                          )
                        )}
                      </AnimatePresence>
                    </div>
                  </TabsContent>

                  <TabsContent value="trends" className="mt-6">
                    <TrendsAnalysis
                      criticalCount={alertStats.critical}
                      warningCount={alertStats.warning}
                      trendData={trendData}
                    />
                  </TabsContent>
                </Tabs>
              </CardHeader>
            </Card>
          </motion.div>
        ) : (
          <NoAlertsState
            onViewProducts={() => router.push("/admin/products")}
          />
        )}

        {/* Alert Configuration */}
        {alertStats.total > 0 && (
          <AlertConfiguration
            lowStockThreshold={analytics?.lowStockThreshold || 10}
            onConfigure={() => router.push("/admin/settings/inventory")}
          />
        )}
      </div>
    </TooltipProvider>
  );
}

// Component for Summary Cards
function SummaryCard({
  title,
  value,
  icon: Icon,
  color,
  trend,
  onClick,
  description,
  alert,
  chart,
  suffix = "",
}: {
  title: string;
  value: number | string;
  icon: any;
  color: "red" | "amber" | "blue" | "purple" | "green";
  trend?: "up" | "down" | "stable";
  onClick?: () => void;
  description: string;
  alert?: boolean;
  chart?: React.ReactNode;
  suffix?: string;
}) {
  const colorClasses = {
    red: "from-red-500 to-pink-500",
    amber: "from-amber-500 to-orange-500",
    blue: "from-blue-500 to-cyan-500",
    purple: "from-purple-500 to-pink-500",
    green: "from-green-500 to-emerald-500",
  };

  const bgClasses = {
    red: "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800",
    amber:
      "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800",
    blue: "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800",
    purple:
      "bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800",
    green:
      "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800",
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "relative cursor-pointer group",
        alert && "animate-pulse-subtle"
      )}
    >
      <Card
        className={cn(
          "relative overflow-hidden border-2 transition-all duration-300 hover:shadow-2xl",
          bgClasses[color],
          alert && "ring-2 ring-red-500/20 ring-offset-2"
        )}
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div
            className={cn(
              "absolute -top-24 -right-24 w-48 h-48 rounded-full bg-gradient-to-br",
              colorClasses[color]
            )}
          />
          <div
            className={cn(
              "absolute -bottom-24 -left-24 w-48 h-48 rounded-full bg-gradient-to-tr",
              colorClasses[color]
            )}
          />
        </div>

        <CardContent className="relative pt-6">
          <div className="flex items-start justify-between mb-4">
            <div
              className={cn(
                "p-3 rounded-2xl bg-gradient-to-br shadow-lg group-hover:shadow-xl transition-all",
                colorClasses[color]
              )}
            >
              <Icon className="h-6 w-6 text-white" />
            </div>

            {trend && (
              <div
                className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium",
                  trend === "up"
                    ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    : trend === "down"
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400"
                )}
              >
                {trend === "up" ? (
                  <TrendingUp className="h-3 w-3" />
                ) : trend === "down" ? (
                  <TrendingDown className="h-3 w-3" />
                ) : (
                  <Minus className="h-3 w-3" />
                )}
                {trend !== "stable" && <span>{trend}</span>}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold tracking-tight">
              {typeof value === "number" ? (
                <CountUp end={value} duration={1} separator="," />
              ) : (
                value
              )}
              {suffix}
            </p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>

          {chart && (
            <div className="absolute bottom-0 right-0 w-24 h-12 opacity-50">
              {chart}
            </div>
          )}

          {alert && (
            <Badge
              variant="destructive"
              className="absolute top-2 right-2 text-xs animate-bounce"
            >
              Alert
            </Badge>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Grid View Alert Item
function GridAlertItem({
  product,
  isExpanded,
  isSelected,
  onToggleExpand,
  onToggleSelection,
  onViewDetails,
  lowStockThreshold,
}: any) {
  const isCritical = product.stockStatus === "out-of-stock";
  const hasVariants = product.hasVariants && product.variantDetails;

  return (
    <div
      className={cn(
        "group relative rounded-2xl border-2 overflow-hidden transition-all duration-300 hover:shadow-2xl",
        isCritical
          ? "bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-950/20 dark:to-pink-950/20 border-red-200 dark:border-red-800"
          : "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800",
        isSelected && "ring-2 ring-blue-500 ring-offset-2"
      )}
    >
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onToggleSelection}
            className="mt-1 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
          />

          {product.images?.[0] ? (
            <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 group-hover:scale-105 transition-transform">
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center flex-shrink-0">
              <Package className="h-8 w-8 text-gray-400" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-base line-clamp-2 mb-1 group-hover:text-blue-600 transition-colors">
              {product.name}
            </h4>

            <div className="flex flex-wrap items-center gap-2 text-sm">
              {hasVariants ? (
                <Badge variant="outline" className="text-xs">
                  <Layers className="w-3 h-3 mr-1" />
                  {product.activeVariants} variants
                </Badge>
              ) : null}

              {product.categoryName && (
                <span className="text-xs text-muted-foreground">
                  {product.categoryName}
                </span>
              )}
            </div>

            {/* Stock Level */}
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Stock Level</span>
                <span
                  className={cn(
                    "text-lg font-bold",
                    isCritical ? "text-red-600" : "text-amber-600"
                  )}
                >
                  {hasVariants
                    ? product.totalStock || 0
                    : product.stockValue || 0}{" "}
                  units
                </span>
              </div>

              <Progress
                value={
                  hasVariants
                    ? ((product.totalStock || 0) /
                        ((product.totalStock || 0) + lowStockThreshold)) *
                      100
                    : ((product.stockValue || 0) /
                        ((product.stockValue || 0) + lowStockThreshold)) *
                      100
                }
                className="h-2"
                indicatorClassName={cn(
                  isCritical ? "bg-red-500" : "bg-amber-500"
                )}
              />

              {hasVariants && product.lowestStock !== undefined && (
                <p className="text-xs text-muted-foreground">
                  Lowest variant: {product.lowestStock} units
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4">
          <Badge
            variant={isCritical ? "destructive" : "secondary"}
            className={cn(
              "text-xs",
              !isCritical &&
                "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200"
            )}
          >
            {isCritical ? "Out of Stock" : "Low Stock"}
          </Badge>

          <div className="flex-1" />

          {hasVariants && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onToggleExpand}
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onViewDetails}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>View details</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Expandable Variant Details */}
      <AnimatePresence>
        {hasVariants && isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "border-t overflow-hidden",
              isCritical
                ? "border-red-200 dark:border-red-800 bg-red-100/50 dark:bg-red-900/10"
                : "border-amber-200 dark:border-amber-800 bg-amber-100/50 dark:bg-amber-900/10"
            )}
          >
            <div className="p-4 space-y-3">
              <p className="text-sm font-medium mb-3">Affected Variants:</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {product.variantDetails
                  ?.filter((v: any) => v.status === product.stockStatus)
                  .slice(0, 5)
                  .map((variant: any) => (
                    <div
                      key={variant.variantId}
                      className="flex items-center justify-between p-2 bg-background/80 backdrop-blur rounded-lg"
                    >
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(variant.attributes || {}).map(
                          ([key, value]) => (
                            <Badge
                              key={key}
                              variant="outline"
                              className="text-xs"
                            >
                              {key}: {value as string}
                            </Badge>
                          )
                        )}
                      </div>
                      <span
                        className={cn(
                          "text-sm font-bold",
                          variant.stock === 0
                            ? "text-red-600"
                            : "text-amber-600"
                        )}
                      >
                        {variant.stock} units
                      </span>
                    </div>
                  ))}
              </div>

              <div className="flex gap-2 pt-3 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={onViewDetails}
                >
                  <Package className="h-3 w-3 mr-1" />
                  Manage Stock
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    /* Quick restock */
                  }}
                >
                  <ShoppingCart className="h-3 w-3 mr-1" />
                  Quick Restock
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// List View Alert Item
function ListAlertItem({
  product,
  isExpanded,
  isSelected,
  onToggleExpand,
  onToggleSelection,
  onViewDetails,
  lowStockThreshold,
}: any) {
  const isCritical = product.stockStatus === "out-of-stock";
  const hasVariants = product.hasVariants && product.variantDetails;

  return (
    <div
      className={cn(
        "rounded-xl border-2 overflow-hidden transition-all duration-300 hover:shadow-xl",
        isCritical
          ? "bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-950/20 dark:to-pink-950/20 border-red-200 dark:border-red-800"
          : "bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800",
        isSelected && "ring-2 ring-blue-500 ring-offset-2"
      )}
    >
      <div className="p-4">
        <div className="flex items-center gap-4">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onToggleSelection}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />

          {product.images?.[0] && (
            <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                className="object-cover"
              />
            </div>
          )}

          <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            <div className="md:col-span-2">
              <h4 className="font-semibold line-clamp-1">{product.name}</h4>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground">
                  {product.categoryName}
                </span>
                {hasVariants && (
                  <Badge variant="outline" className="text-xs">
                    <Layers className="w-3 h-3 mr-1" />
                    {product.activeVariants}
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              <span
                className={cn(
                  "font-bold",
                  isCritical ? "text-red-600" : "text-amber-600"
                )}
              >
                {hasVariants
                  ? product.totalStock || 0
                  : product.stockValue || 0}{" "}
                units
              </span>
            </div>

            <div className="flex items-center gap-2 justify-end">
              <Badge
                variant={isCritical ? "destructive" : "secondary"}
                className={cn(
                  "text-xs",
                  !isCritical && "bg-amber-100 text-amber-800"
                )}
              >
                {isCritical ? "Critical" : "Low Stock"}
              </Badge>

              {hasVariants && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={onToggleExpand}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              )}

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onViewDetails}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {hasVariants && isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50"
          >
            <div className="p-4">
              {/* Variant details similar to GridAlertItem */}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Compact View Alert Item
function CompactAlertItem({
  product,
  isSelected,
  onToggleSelection,
  onViewDetails,
}: any) {
  const isCritical = product.stockStatus === "out-of-stock";

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg border transition-all hover:shadow-md",
        isSelected && "ring-2 ring-blue-500 ring-offset-1"
      )}
    >
      <input
        type="checkbox"
        checked={isSelected}
        onChange={onToggleSelection}
        className="h-4 w-4 text-blue-600 rounded border-gray-300"
      />

      <div className="flex-1 flex items-center gap-3">
        <span className="font-medium text-sm line-clamp-1">{product.name}</span>
        <Badge variant="outline" className="text-xs">
          {product.hasVariants ? product.totalStock : product.stockValue} units
        </Badge>
      </div>

      <Badge
        variant={isCritical ? "destructive" : "secondary"}
        className="text-xs"
      >
        {isCritical ? "Critical" : "Low"}
      </Badge>

      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={onViewDetails}
      >
        <ExternalLink className="h-3 w-3" />
      </Button>
    </div>
  );
}

// Trends Analysis Component
function TrendsAnalysis({ criticalCount, warningCount, trendData }: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Alert Breakdown</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg bg-red-50 dark:bg-red-950/20">
              <div className="flex items-center gap-3">
                <AlertOctagon className="h-5 w-5 text-red-600" />
                <span className="font-medium">Critical Alerts</span>
              </div>
              <span className="text-2xl font-bold text-red-600">
                {criticalCount}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <span className="font-medium">Warning Alerts</span>
              </div>
              <span className="text-2xl font-bold text-amber-600">
                {warningCount}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">7-Day Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <RechartsTooltip />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{ fill: "#3b82f6", r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

// No Alerts State
function NoAlertsState({ onViewProducts }: { onViewProducts: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="shadow-xl border-0 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
        <CardContent className="py-16">
          <div className="text-center space-y-6 max-w-md mx-auto">
            <div className="relative inline-flex">
              <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center shadow-xl">
                <CheckCircle className="h-12 w-12 text-white" />
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring" }}
                className="absolute -top-2 -right-2"
              >
                <Badge className="bg-green-600 text-white border-0">
                  All Good!
                </Badge>
              </motion.div>
            </div>

            <div>
              <h3 className="text-2xl font-bold text-green-800 dark:text-green-200 mb-2">
                Excellent Inventory Health
              </h3>
              <p className="text-muted-foreground">
                No stock alerts at the moment. Your inventory levels are
                healthy.
              </p>
            </div>

            <Button onClick={onViewProducts} size="lg" className="gap-2">
              <Package className="h-5 w-5" />
              View Inventory
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Loading Skeleton
function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Summary Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="relative overflow-hidden">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Card Skeleton */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-2xl" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
            <Skeleton className="h-10 w-24" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-3">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-48" />
              <Skeleton className="h-10 w-32" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Disabled State
function DisabledState({ onConfigure }: { onConfigure: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="shadow-xl border-0 bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-900 dark:to-slate-900">
        <CardContent className="py-16">
          <div className="text-center space-y-6 max-w-md mx-auto">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="relative inline-flex"
            >
              <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-full flex items-center justify-center">
                <BellOff className="h-12 w-12 text-gray-500 dark:text-gray-400" />
              </div>
              <motion.div
                animate={{ rotate: [0, -10, 10, -10, 0] }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="absolute -top-1 -right-1"
              >
                <Settings className="h-6 w-6 text-gray-400" />
              </motion.div>
            </motion.div>

            <div className="space-y-2">
              <h3 className="text-2xl font-bold">Stock Alerts Disabled</h3>
              <p className="text-muted-foreground">
                Enable stock management in settings to start receiving low stock
                and out-of-stock alerts
              </p>
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                onClick={onConfigure}
                size="lg"
                className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Settings className="h-5 w-5" />
                Configure Settings
              </Button>
            </motion.div>

            <div className="grid grid-cols-3 gap-4 pt-8 mt-8 border-t">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <Bell className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="text-xs text-muted-foreground">
                  Real-time Alerts
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <BarChart3 className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
                <p className="text-xs text-muted-foreground">Stock Analytics</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <p className="text-xs text-muted-foreground">Trend Insights</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Alert Configuration Component
function AlertConfiguration({
  lowStockThreshold,
  onConfigure,
}: {
  lowStockThreshold: number;
  onConfigure: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
    >
      <Card className="relative overflow-hidden border-0 shadow-lg bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-400 to-purple-400 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-purple-400 to-pink-400 rounded-full blur-3xl" />
        </div>

        <CardContent className="relative p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg">
                <Info className="h-6 w-6 text-white" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-lg">Alert Configuration</h3>
                <p className="text-sm text-muted-foreground">
                  Customize your inventory alert settings
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 backdrop-blur">
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {lowStockThreshold}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Low Stock Alert
                  </p>
                </div>
                <div className="text-center p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 backdrop-blur">
                  <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    0
                  </p>
                  <p className="text-xs text-muted-foreground">Out of Stock</p>
                </div>
              </div>

              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  onClick={onConfigure}
                  variant="outline"
                  className="gap-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur hover:bg-white dark:hover:bg-gray-800"
                >
                  <Settings className="h-4 w-4" />
                  Configure
                </Button>
              </motion.div>
            </div>
          </div>

          {/* Additional Settings Info */}
          <div className="mt-6 pt-6 border-t grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <Bell className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium">Email Alerts</p>
                <p className="text-xs text-muted-foreground">Enabled</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <RefreshCw className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium">Auto-Reorder</p>
                <p className="text-xs text-muted-foreground">Disabled</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <Zap className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-medium">Real-time Sync</p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
