// frontend/app/admin/analytics/stock/components/stock-trends-chart.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  AlertCircle,
  Info,
  Download,
  RefreshCw,
  Package,
  Layers,
  Activity,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { useStockTrends } from "@/hooks/use-stock-analytics";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useState, useMemo } from "react";
import { format } from "date-fns";

interface StockTrendsChartProps {
  filters: any;
  isLoading: boolean;
}

type ChartType = "line" | "area" | "bar";
type ProductType = "all" | "regular" | "variant";
type ColorType = "green" | "amber" | "red" | "blue";
type TrendType = "up" | "down" | "warning" | "neutral";

export function StockTrendsChart({
  filters,
  isLoading: parentLoading,
}: StockTrendsChartProps) {
  const [chartType, setChartType] = useState<ChartType>("area");
  const [productType, setProductType] = useState<ProductType>("all");

  const {
    data: trendsResponse,
    isLoading: trendsLoading,
    refetch,
  } = useStockTrends(filters);

  const isLoading = parentLoading || trendsLoading;
  const trendsData = trendsResponse?.trends || [];

  // Process data based on selected product type
  const processedData = useMemo(() => {
    return trendsData.map((item: any) => {
      const regularTotal =
        (item.regularProducts?.inStock || 0) +
        (item.regularProducts?.lowStock || 0) +
        (item.regularProducts?.outOfStock || 0);

      const variantTotal =
        (item.variantProducts?.inStock || 0) +
        (item.variantProducts?.lowStock || 0) +
        (item.variantProducts?.outOfStock || 0);

      const allTotal = regularTotal + variantTotal;

      return {
        ...item,
        // Combined data
        allInStock:
          (item.regularProducts?.inStock || 0) +
          (item.variantProducts?.inStock || 0),
        allLowStock:
          (item.regularProducts?.lowStock || 0) +
          (item.variantProducts?.lowStock || 0),
        allOutOfStock:
          (item.regularProducts?.outOfStock || 0) +
          (item.variantProducts?.outOfStock || 0),
        allTotal,

        // Regular products
        regularInStock: item.regularProducts?.inStock || 0,
        regularLowStock: item.regularProducts?.lowStock || 0,
        regularOutOfStock: item.regularProducts?.outOfStock || 0,
        regularTotal,

        // Variant products
        variantInStock: item.variantProducts?.inStock || 0,
        variantLowStock: item.variantProducts?.lowStock || 0,
        variantOutOfStock: item.variantProducts?.outOfStock || 0,
        variantTotal,

        // Variant details
        variantCount: item.variants?.total || 0,
        inactiveVariants: item.variants?.inactive || 0,
      };
    });
  }, [trendsData]);

  // Calculate trend statistics
  const trendStats = useMemo(() => {
    if (!processedData.length) return null;

    const firstDay = processedData[0];
    const lastDay = processedData[processedData.length - 1];
    const midPoint = processedData[Math.floor(processedData.length / 2)];

    return {
      stockHealth: {
        start: firstDay.allInStock,
        end: lastDay.allInStock,
        change: lastDay.allInStock - firstDay.allInStock,
        changePercent:
          firstDay.allInStock > 0
            ? (
                ((lastDay.allInStock - firstDay.allInStock) /
                  firstDay.allInStock) *
                100
              ).toFixed(1)
            : "0",
        trend:
          lastDay.allInStock > firstDay.allInStock
            ? ("up" as const)
            : ("down" as const),
      },
      lowStock: {
        start: firstDay.allLowStock,
        end: lastDay.allLowStock,
        change: lastDay.allLowStock - firstDay.allLowStock,
        changePercent:
          firstDay.allLowStock > 0
            ? (
                ((lastDay.allLowStock - firstDay.allLowStock) /
                  firstDay.allLowStock) *
                100
              ).toFixed(1)
            : "0",
        trend:
          lastDay.allLowStock > firstDay.allLowStock
            ? ("up" as const)
            : ("down" as const),
      },
      outOfStock: {
        start: firstDay.allOutOfStock,
        end: lastDay.allOutOfStock,
        change: lastDay.allOutOfStock - firstDay.allOutOfStock,
        changePercent:
          firstDay.allOutOfStock > 0
            ? (
                ((lastDay.allOutOfStock - firstDay.allOutOfStock) /
                  firstDay.allOutOfStock) *
                100
              ).toFixed(1)
            : "0",
        trend:
          lastDay.allOutOfStock > firstDay.allOutOfStock
            ? ("up" as const)
            : ("down" as const),
      },
      averages: {
        inStock: Math.round(
          processedData.reduce(
            (acc: number, curr: any) => acc + curr.allInStock,
            0
          ) / processedData.length
        ),
        lowStock: Math.round(
          processedData.reduce(
            (acc: number, curr: any) => acc + curr.allLowStock,
            0
          ) / processedData.length
        ),
        outOfStock: Math.round(
          processedData.reduce(
            (acc: number, curr: any) => acc + curr.allOutOfStock,
            0
          ) / processedData.length
        ),
      },
    };
  }, [processedData]);

  const handleExport = () => {
    // TODO: Implement CSV export
    console.log("Exporting trends data...");
  };

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background/95 backdrop-blur border rounded-lg shadow-xl p-3 space-y-2">
          <p className="font-semibold text-sm">{label}</p>
          <div className="space-y-1">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center gap-2 text-xs">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-muted-foreground">{entry.name}:</span>
                <span className="font-medium">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Stock Trends Analysis
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Track inventory patterns over time
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={productType}
            onValueChange={(value: ProductType) => setProductType(value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Product type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Products</SelectItem>
              <SelectItem value="regular">Regular Only</SelectItem>
              <SelectItem value="variant">Variants Only</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </div>

      {/* Trend Summary Cards */}
      {trendStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <TrendCard
            title="Stock Health"
            value={trendStats.stockHealth.end}
            change={trendStats.stockHealth.change}
            changePercent={trendStats.stockHealth.changePercent}
            trend={trendStats.stockHealth.trend}
            average={trendStats.averages.inStock}
            color="green"
            icon={TrendingUp}
          />
          <TrendCard
            title="Low Stock Items"
            value={trendStats.lowStock.end}
            change={trendStats.lowStock.change}
            changePercent={trendStats.lowStock.changePercent}
            trend={trendStats.lowStock.trend}
            average={trendStats.averages.lowStock}
            color="amber"
            icon={AlertCircle}
          />
          <TrendCard
            title="Out of Stock"
            value={trendStats.outOfStock.end}
            change={trendStats.outOfStock.change}
            changePercent={trendStats.outOfStock.changePercent}
            trend={trendStats.outOfStock.trend}
            average={trendStats.averages.outOfStock}
            color="red"
            icon={AlertCircle}
          />
          <TrendCard
            title="Period"
            value={trendsResponse?.period || filters.dateRange}
            icon={Calendar}
            color="blue"
            showChange={false}
          />
        </div>
      )}

      {/* Main Chart */}
      <Card className="shadow-lg border-0 overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle className="text-lg">Stock Level Trends</CardTitle>
            <div className="flex items-center gap-2">
              <Tabs
                value={chartType}
                onValueChange={(value) => {
                  if (value === "line" || value === "area" || value === "bar") {
                    setChartType(value);
                  }
                }}
              >
                <TabsList className="grid grid-cols-3 h-8">
                  <TabsTrigger value="line" className="text-xs px-2">
                    <LineChartIcon className="h-3 w-3" />
                  </TabsTrigger>
                  <TabsTrigger value="area" className="text-xs px-2">
                    <BarChart3 className="h-3 w-3" />
                  </TabsTrigger>
                  <TabsTrigger value="bar" className="text-xs px-2">
                    <PieChart className="h-3 w-3" />
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 sm:p-6">
          <div className="h-[300px] sm:h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "line" ? (
                <LineChart
                  data={processedData}
                  margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="dateFormatted"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ paddingTop: "20px" }}
                    iconType="line"
                  />
                  {productType === "all" && (
                    <>
                      <Line
                        type="monotone"
                        dataKey="allInStock"
                        stroke="#10b981"
                        strokeWidth={2}
                        name="In Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="allLowStock"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        name="Low Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="allOutOfStock"
                        stroke="#ef4444"
                        strokeWidth={2}
                        name="Out of Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    </>
                  )}
                  {productType === "regular" && (
                    <>
                      <Line
                        type="monotone"
                        dataKey="regularInStock"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        name="Regular In Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="regularLowStock"
                        stroke="#60a5fa"
                        strokeWidth={2}
                        name="Regular Low Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="regularOutOfStock"
                        stroke="#93c5fd"
                        strokeWidth={2}
                        name="Regular Out of Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    </>
                  )}
                  {productType === "variant" && (
                    <>
                      <Line
                        type="monotone"
                        dataKey="variantInStock"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        name="Variant In Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="variantLowStock"
                        stroke="#a78bfa"
                        strokeWidth={2}
                        name="Variant Low Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="variantOutOfStock"
                        stroke="#c4b5fd"
                        strokeWidth={2}
                        name="Variant Out of Stock"
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    </>
                  )}
                </LineChart>
              ) : chartType === "area" ? (
                <AreaChart
                  data={processedData}
                  margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="dateFormatted"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ paddingTop: "20px" }}
                    iconType="rect"
                  />
                  {productType === "all" && (
                    <>
                      <Area
                        type="monotone"
                        dataKey="allOutOfStock"
                        stackId="1"
                        stroke="#ef4444"
                        fill="#ef4444"
                        fillOpacity={0.6}
                        name="Out of Stock"
                      />
                      <Area
                        type="monotone"
                        dataKey="allLowStock"
                        stackId="1"
                        stroke="#f59e0b"
                        fill="#f59e0b"
                        fillOpacity={0.6}
                        name="Low Stock"
                      />
                      <Area
                        type="monotone"
                        dataKey="allInStock"
                        stackId="1"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.6}
                        name="In Stock"
                      />
                    </>
                  )}
                  {productType === "regular" && (
                    <>
                      <Area
                        type="monotone"
                        dataKey="regularOutOfStock"
                        stackId="1"
                        stroke="#93c5fd"
                        fill="#93c5fd"
                        fillOpacity={0.6}
                        name="Regular Out of Stock"
                      />
                      <Area
                        type="monotone"
                        dataKey="regularLowStock"
                        stackId="1"
                        stroke="#60a5fa"
                        fill="#60a5fa"
                        fillOpacity={0.6}
                        name="Regular Low Stock"
                      />
                      <Area
                        type="monotone"
                        dataKey="regularInStock"
                        stackId="1"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.6}
                        name="Regular In Stock"
                      />
                    </>
                  )}
                  {productType === "variant" && (
                    <>
                      <Area
                        type="monotone"
                        dataKey="variantOutOfStock"
                        stackId="1"
                        stroke="#c4b5fd"
                        fill="#c4b5fd"
                        fillOpacity={0.6}
                        name="Variant Out of Stock"
                      />
                      <Area
                        type="monotone"
                        dataKey="variantLowStock"
                        stackId="1"
                        stroke="#a78bfa"
                        fill="#a78bfa"
                        fillOpacity={0.6}
                        name="Variant Low Stock"
                      />
                      <Area
                        type="monotone"
                        dataKey="variantInStock"
                        stackId="1"
                        stroke="#8b5cf6"
                        fill="#8b5cf6"
                        fillOpacity={0.6}
                        name="Variant In Stock"
                      />
                    </>
                  )}
                </AreaChart>
              ) : (
                <BarChart
                  data={processedData}
                  margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="dateFormatted"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ paddingTop: "20px" }}
                    iconType="rect"
                  />
                  {productType === "all" && (
                    <>
                      <Bar
                        dataKey="allInStock"
                        fill="#10b981"
                        name="In Stock"
                      />
                      <Bar
                        dataKey="allLowStock"
                        fill="#f59e0b"
                        name="Low Stock"
                      />
                      <Bar
                        dataKey="allOutOfStock"
                        fill="#ef4444"
                        name="Out of Stock"
                      />
                    </>
                  )}
                  {productType === "regular" && (
                    <>
                      <Bar
                        dataKey="regularInStock"
                        fill="#3b82f6"
                        name="Regular In Stock"
                      />
                      <Bar
                        dataKey="regularLowStock"
                        fill="#60a5fa"
                        name="Regular Low Stock"
                      />
                      <Bar
                        dataKey="regularOutOfStock"
                        fill="#93c5fd"
                        name="Regular Out of Stock"
                      />
                    </>
                  )}
                  {productType === "variant" && (
                    <>
                      <Bar
                        dataKey="variantInStock"
                        fill="#8b5cf6"
                        name="Variant In Stock"
                      />
                      <Bar
                        dataKey="variantLowStock"
                        fill="#a78bfa"
                        name="Variant Low Stock"
                      />
                      <Bar
                        dataKey="variantOutOfStock"
                        fill="#c4b5fd"
                        name="Variant Out of Stock"
                      />
                    </>
                  )}
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Product Type Breakdown */}
      {productType === "all" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ProductTypeBreakdown
            title="Regular Products Trend"
            data={processedData}
            dataKeys={[
              "regularInStock",
              "regularLowStock",
              "regularOutOfStock",
            ]}
            colors={["#3b82f6", "#60a5fa", "#93c5fd"]}
          />
          <ProductTypeBreakdown
            title="Variant Products Trend"
            data={processedData}
            dataKeys={[
              "variantInStock",
              "variantLowStock",
              "variantOutOfStock",
            ]}
            colors={["#8b5cf6", "#a78bfa", "#c4b5fd"]}
          />
        </div>
      )}

      {/* Insights Card */}
      <Card className="shadow-sm border-0 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Info className="h-4 w-4" />
            Key Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {trendStats && (
              <>
                <InsightItem
                  title="Stock Health Trend"
                  description={`Stock levels ${
                    trendStats.stockHealth.trend === "up"
                      ? "improved"
                      : "declined"
                  } by ${Math.abs(
                    Number(trendStats.stockHealth.changePercent)
                  )}% over the period`}
                  icon={
                    trendStats.stockHealth.trend === "up"
                      ? ArrowUpRight
                      : ArrowDownRight
                  }
                  trend={trendStats.stockHealth.trend}
                />
                <InsightItem
                  title="Critical Items"
                  description={`${
                    trendStats.averages.lowStock +
                    trendStats.averages.outOfStock
                  } products on average need attention`}
                  icon={AlertCircle}
                  trend="warning"
                />
                <InsightItem
                  title="Data Period"
                  description={`Showing ${processedData.length} days of stock movement data`}
                  icon={Calendar}
                  trend="neutral"
                />
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Trend Card Component
interface TrendCardProps {
  title: string;
  value: string | number;
  change?: number;
  changePercent?: string;
  trend?: "up" | "down";
  average?: number;
  color: ColorType;
  icon: React.ComponentType<{ className?: string }>;
  showChange?: boolean;
}

function TrendCard({
  title,
  value,
  change,
  changePercent,
  trend,
  average,
  color,
  icon: Icon,
  showChange = true,
}: TrendCardProps) {
  const colorStyles: Record<ColorType, string> = {
    green:
      "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/20",
    amber:
      "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20",
    red: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20",
    blue: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
    >
      <Card className="shadow-sm border-0 h-full">
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-start justify-between mb-3">
            <div className={cn("p-2 rounded-lg", colorStyles[color])}>
              <Icon className="h-5 w-5" />
            </div>
            {showChange && trend && (
              <Badge
                variant={trend === "up" ? "default" : "destructive"}
                className="text-xs"
              >
                {trend === "up" ? (
                  <ArrowUpRight className="h-3 w-3 mr-1" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 mr-1" />
                )}
                {changePercent}%
              </Badge>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">
              {typeof value === "number" ? value.toLocaleString() : value}
            </p>

            {showChange && change !== undefined && (
              <div className="flex items-center justify-between text-xs pt-2">
                <span className="text-muted-foreground">
                  Change: {change > 0 ? "+" : ""}
                  {change}
                </span>
                {average !== undefined && (
                  <span className="text-muted-foreground">Avg: {average}</span>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Product Type Breakdown Component
interface ProductTypeBreakdownProps {
  title: string;
  data: any[];
  dataKeys: string[];
  colors: string[];
}

function ProductTypeBreakdown({
  title,
  data,
  dataKeys,
  colors,
}: ProductTypeBreakdownProps) {
  return (
    <Card className="shadow-sm border-0">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis
                dataKey="dateFormatted"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip content={<MiniTooltip />} />
              {dataKeys.map((key: string, index: number) => (
                <Area
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={colors[index]}
                  fill={colors[index]}
                  fillOpacity={0.3}
                  strokeWidth={1.5}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

// Mini Tooltip Component
function MiniTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background/95 backdrop-blur border rounded shadow-lg p-2">
        <p className="text-xs font-medium mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-xs">
            <span
              className="inline-block w-2 h-2 rounded-full mr-1"
              style={{ backgroundColor: entry.color }}
            />
            {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
}

// Insight Item Component
interface InsightItemProps {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  trend: TrendType;
}

function InsightItem({
  title,
  description,
  icon: Icon,
  trend,
}: InsightItemProps) {
  const trendColors: Record<TrendType, string> = {
    up: "text-green-600 dark:text-green-400",
    down: "text-red-600 dark:text-red-400",
    warning: "text-amber-600 dark:text-amber-400",
    neutral: "text-blue-600 dark:text-blue-400",
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      className="p-4 bg-white/50 dark:bg-gray-900/50 rounded-lg border backdrop-blur"
    >
      <div className="flex items-start gap-3">
        <div className={cn("mt-0.5", trendColors[trend])}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-1">
          <h4 className="font-medium text-sm">{title}</h4>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
    </motion.div>
  );
}

// Loading Skeleton Component
function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>

      {/* Trend Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-3">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="h-6 w-16" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Chart Skeleton */}
      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex justify-between items-center">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-8 w-32" />
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[400px] w-full" />
        </CardContent>
      </Card>

      {/* Product Type Cards Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <Card key={i} className="shadow-sm">
            <CardHeader>
              <Skeleton className="h-5 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[200px] w-full" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Insights Skeleton */}
      <Card className="shadow-sm">
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 rounded-lg border">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-5 w-5 rounded" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
