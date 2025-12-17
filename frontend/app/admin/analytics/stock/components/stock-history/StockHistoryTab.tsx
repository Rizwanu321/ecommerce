// frontend/app/admin/analytics/stock/components/stock-history/StockHistoryTab.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  History,
  Download,
  Calendar as CalendarIcon,
  Filter,
  TrendingUp,
  TrendingDown,
  Package,
  Layers,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Activity,
  ArrowRight,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { StockHistoryChart } from "./StockHistoryChart";
import { StockMovementSummary } from "./StockMovementSummary";
import { StockHistoryResponse } from "@/hooks/use-stock-history";
import { DateRange } from "react-day-picker";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

interface StockHistoryTabProps {
  productId?: string;
  filters?: any;
}

interface StockHistoryEntry {
  _id: string;
  productId: string;
  variantId?: string;
  actionType: string;
  previousStock: number;
  newStock: number;
  quantity: number;
  reason?: string;
  notes?: string;
  performedBy: any;
  performedByName?: string;
  createdAt: string;
  variantAttributes?: Record<string, string>;
}

export function StockHistoryTab({
  productId: initialProductId,
  filters,
}: StockHistoryTabProps) {
  const [selectedProduct, setSelectedProduct] = useState(
    initialProductId || ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isProductSelectorOpen, setIsProductSelectorOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined,
  });
  const [actionTypeFilter, setActionTypeFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Create a proper handler for the calendar
  const handleDateRangeSelect = (range: DateRange | undefined) => {
    setDateRange(range);
  };

  const {
    data: historyData,
    isLoading,
    refetch,
  } = useQuery<StockHistoryResponse>({
    queryKey: [
      "stock-history",
      selectedProduct,
      dateRange,
      actionTypeFilter,
      currentPage,
    ],
    queryFn: async () => {
      if (!selectedProduct) return null as any;

      const params = new URLSearchParams();
      if (dateRange?.from)
        params.append("startDate", dateRange.from.toISOString());
      if (dateRange?.to) params.append("endDate", dateRange.to.toISOString());
      if (actionTypeFilter !== "all")
        params.append("actionType", actionTypeFilter);
      params.append("page", currentPage.toString());

      const { data } = await api.get(
        `/products/${selectedProduct}/stock-history?${params}`
      );
      return data;
    },
    enabled: !!selectedProduct,
  });

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case "add":
      case "import":
        return <ArrowUp className="h-4 w-4 text-green-600" />;
      case "subtract":
      case "sale":
        return <ArrowDown className="h-4 w-4 text-red-600" />;
      case "adjustment":
        return <RefreshCw className="h-4 w-4 text-blue-600" />;
      case "return":
        return <TrendingUp className="h-4 w-4 text-purple-600" />;
      default:
        return <Activity className="h-4 w-4 text-gray-600" />;
    }
  };

  const getActionBadge = (actionType: string) => {
    const variants: Record<string, string> = {
      add: "default",
      subtract: "destructive",
      adjustment: "secondary",
      sale: "destructive",
      return: "outline",
      import: "default",
      set: "secondary",
    };

    return (
      <Badge variant={(variants[actionType] as any) || "outline"}>
        {actionType}
      </Badge>
    );
  };

  // Fetch products for selection
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["products-for-history", debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedSearch) params.append("search", debouncedSearch);
      params.append("limit", "20");

      const { data } = await api.get(`/products?${params}`);
      return data;
    },
  });

  // Update selected product when prop changes
  useEffect(() => {
    if (initialProductId) {
      setSelectedProduct(initialProductId);
    }
  }, [initialProductId]);

  // If no product is selected, show product selector
  if (!selectedProduct) {
    return (
      <div className="space-y-6">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Select Product for Stock History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Products List */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {productsLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : productsData?.products?.length > 0 ? (
                  productsData.products.map((product: any) => (
                    <motion.div
                      key={product._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => setSelectedProduct(product._id)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">
                            {product.customFields?.find(
                              (f: any) => f.fieldKey === "name"
                            )?.value || "Unnamed Product"}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {product.hasVariants ? (
                                <>
                                  <Layers className="h-3 w-3 mr-1" /> Variant
                                  Product
                                </>
                              ) : (
                                <>
                                  <Package className="h-3 w-3 mr-1" /> Regular
                                  Product
                                </>
                              )}
                            </Badge>
                            {product.stockInfo && (
                              <Badge variant="secondary" className="text-xs">
                                Stock:{" "}
                                {product.stockInfo.totalStock ||
                                  product.stockInfo.value ||
                                  0}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="h-5 w-5 text-muted-foreground" />
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    {searchQuery
                      ? "No products found matching your search"
                      : "No products available"}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Package className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">
                  Selected Product
                </p>
                <p className="font-medium">
                  {historyData?.product?.name || "Loading..."}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedProduct("")}
            >
              Change Product
            </Button>
          </div>
        </CardContent>
      </Card>
      {/* Header with Filters */}
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-col lg:flex-row justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Stock Movement History
              </CardTitle>
              {historyData?.product && (
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline">
                    {historyData.product.hasVariants ? (
                      <>
                        <Layers className="h-3 w-3 mr-1" /> Variant Product
                      </>
                    ) : (
                      <>
                        <Package className="h-3 w-3 mr-1" /> Regular Product
                      </>
                    )}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {historyData.product.name}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {/* Date Range Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <CalendarIcon className="h-4 w-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "LLL dd, y")} -{" "}
                          {format(dateRange.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(dateRange.from, "LLL dd, y")
                      )
                    ) : (
                      "Pick a date range"
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={handleDateRangeSelect}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>

              {/* Action Type Filter */}
              <Select
                value={actionTypeFilter}
                onValueChange={setActionTypeFilter}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="add">Stock Added</SelectItem>
                  <SelectItem value="subtract">Stock Removed</SelectItem>
                  <SelectItem value="adjustment">Adjustments</SelectItem>
                  <SelectItem value="sale">Sales</SelectItem>
                  <SelectItem value="return">Returns</SelectItem>
                  <SelectItem value="import">Imports</SelectItem>
                </SelectContent>
              </Select>

              {/* Export Button */}
              <Button variant="outline" size="sm" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Summary and Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StockMovementSummary
          data={historyData?.summary}
          isLoading={isLoading}
        />
        <StockHistoryChart productId={selectedProduct} />
      </div>

      {/* History Table */}
      <Card className="shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Previous Stock</TableHead>
                    <TableHead>Change</TableHead>
                    <TableHead>New Stock</TableHead>
                    {historyData?.product?.hasVariants && (
                      <TableHead>Variant</TableHead>
                    )}
                    <TableHead>Reason</TableHead>
                    <TableHead>Performed By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historyData?.history?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <div className="text-muted-foreground">
                          No stock history found for the selected filters
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    historyData?.history?.map((entry: StockHistoryEntry) => (
                      <motion.tr
                        key={entry._id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="hover:bg-muted/50"
                      >
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {format(
                                new Date(entry.createdAt),
                                "MMM dd, yyyy"
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {format(new Date(entry.createdAt), "hh:mm a")}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getActionIcon(entry.actionType)}
                            {getActionBadge(entry.actionType)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono">
                            {entry.previousStock}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div
                            className={cn(
                              "font-mono font-medium",
                              entry.quantity > 0
                                ? "text-green-600"
                                : "text-red-600"
                            )}
                          >
                            {entry.quantity > 0 ? "+" : ""}
                            {entry.quantity}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono font-semibold">
                            {entry.newStock}
                          </span>
                        </TableCell>
                        {historyData?.product?.hasVariants && (
                          <TableCell>
                            {entry.variantAttributes && (
                              <div className="flex flex-wrap gap-1">
                                {Object.entries(entry.variantAttributes).map(
                                  ([key, value]) => (
                                    <Badge
                                      key={key}
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {key}: {String(value)}
                                    </Badge>
                                  )
                                )}
                              </div>
                            )}
                          </TableCell>
                        )}
                        <TableCell>
                          <div>
                            <p className="text-sm">{entry.reason || "-"}</p>
                            {entry.notes && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {entry.notes}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {entry.performedByName ||
                              entry.performedBy?.name ||
                              "System"}
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {historyData?.pagination && historyData.pagination.pages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t">
              <p className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * historyData.pagination.limit + 1}{" "}
                to{" "}
                {Math.min(
                  currentPage * historyData.pagination.limit,
                  historyData.pagination.total
                )}{" "}
                of {historyData.pagination.total} entries
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => p + 1)}
                  disabled={currentPage === historyData.pagination.pages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
