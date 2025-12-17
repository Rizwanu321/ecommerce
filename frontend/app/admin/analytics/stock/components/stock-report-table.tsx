// frontend/app/admin/analytics/stock/components/stock-report-table.tsx
"use client";

import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  ArrowUpDown,
  ExternalLink,
  Download,
  Filter,
  AlertTriangle,
  XCircle,
  CheckCircle,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Layers,
  Package,
} from "lucide-react";
import { useStockReport } from "@/hooks/use-stock-analytics";
import { useRouter } from "next/navigation";
import { useCategories } from "@/hooks/use-categories";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { QuickVariantStockEditor } from "./QuickVariantStockEditor";
import { useQueryClient } from "@tanstack/react-query";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

interface StockReportTableProps {
  filters: any;
  isLoading: boolean;
}

export function StockReportTable({
  filters,
  isLoading,
}: StockReportTableProps) {
  // ============================================
  // ALL HOOKS MUST BE HERE - NEVER CONDITIONAL
  // ============================================

  // State hooks
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(
    new Set()
  );

  // Router hook
  const router = useRouter();
  const queryClient = useQueryClient();

  // Data hooks
  const { data: categoriesData } = useCategories();
  const { data: reportData, isLoading: reportLoading } = useStockReport({
    ...filters,
    search,
    stockStatus: statusFilter !== "all" ? statusFilter : undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
  });

  // Constants
  const itemsPerPage = 10;

  // Flatten categories - FIRST useMemo (ALWAYS CALLED)
  const flatCategories = useMemo(() => {
    const flattenCategories = (categories: any[]): any[] => {
      const flattened: any[] = [];
      const addCategory = (cat: any, prefix = "") => {
        flattened.push({
          id: cat._id,
          name: prefix + cat.name,
        });
        if (cat.subcategories) {
          cat.subcategories.forEach((sub: any) => {
            addCategory(sub, prefix + cat.name + " > ");
          });
        }
      };
      categories?.forEach((cat) => addCategory(cat));
      return flattened;
    };

    return flattenCategories(categoriesData?.categories || []);
  }, [categoriesData]);

  // Get all products - MUST BE BEFORE SECOND useMemo
  const allProducts = useMemo(() => {
    if (!reportData?.products) return [];

    return Array.isArray(reportData.products)
      ? reportData.products
      : [
          ...(reportData.products.inStock || []),
          ...(reportData.products.lowStock || []),
          ...(reportData.products.outOfStock || []),
          ...(reportData.products.noTracking || []),
        ];
  }, [reportData]);

  // Filter and sort - SECOND useMemo (ALWAYS CALLED)
  const filteredProducts = useMemo(() => {
    return allProducts
      .filter((product: any) => {
        const matchesSearch =
          search === "" ||
          product.name.toLowerCase().includes(search.toLowerCase());
        const matchesStatus =
          statusFilter === "all" || product.stockStatus === statusFilter;
        const matchesCategory =
          categoryFilter === "all" || product.categoryId === categoryFilter;
        return matchesSearch && matchesStatus && matchesCategory;
      })
      .sort((a: any, b: any) => {
        let aValue, bValue;

        switch (sortBy) {
          case "name":
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
            break;
          case "stock":
            aValue = a.hasVariants ? a.totalStock || 0 : a.stockValue || 0;
            bValue = b.hasVariants ? b.totalStock || 0 : b.stockValue || 0;
            break;
          case "status":
            aValue = a.stockStatus;
            bValue = b.stockStatus;
            break;
          case "lastUpdated":
            aValue = new Date(a.lastUpdated).getTime();
            bValue = new Date(b.lastUpdated).getTime();
            break;
          default:
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
        }

        if (sortOrder === "asc") {
          return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        } else {
          return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
        }
      });
  }, [allProducts, search, statusFilter, categoryFilter, sortBy, sortOrder]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // ============================================
  // ALL OTHER FUNCTIONS (NOT HOOKS)
  // ============================================

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };

  const toggleProductExpansion = (productId: string) => {
    const newExpanded = new Set(expandedProducts);
    if (newExpanded.has(productId)) {
      newExpanded.delete(productId);
    } else {
      newExpanded.add(productId);
    }
    setExpandedProducts(newExpanded);
  };

  const getStatusBadge = (status: string, hasVariants: boolean = false) => {
    const statusConfig: Record<
      string,
      { icon: any; className: string; label: string }
    > = {
      "in-stock": {
        icon: CheckCircle,
        className:
          "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
        label: "In Stock",
      },
      "low-stock": {
        icon: AlertTriangle,
        className:
          "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300",
        label: "Low Stock",
      },
      "out-of-stock": {
        icon: XCircle,
        className:
          "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300",
        label: "Out of Stock",
      },
      inactive: {
        icon: HelpCircle,
        className:
          "bg-gray-100 text-gray-800 dark:bg-gray-900/50 dark:text-gray-300",
        label: "Inactive",
      },
      "no-tracking": {
        icon: HelpCircle,
        className:
          "bg-gray-100 text-gray-800 dark:bg-gray-900/50 dark:text-gray-300",
        label: "No Tracking",
      },
    };

    const config = statusConfig[status] || statusConfig["no-tracking"];
    const Icon = config.icon;

    return (
      <Badge variant="secondary" className={config.className}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const handleExportReport = () => {
    console.log("Exporting stock report...");
  };

  // ============================================
  // EARLY RETURNS (AFTER ALL HOOKS)
  // ============================================

  if (isLoading || reportLoading) {
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-40" />
            </div>
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!reportData?.stockManagementEnabled) {
    return (
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Stock Report</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 space-y-4">
            <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-full flex items-center justify-center mx-auto">
              <HelpCircle className="h-10 w-10 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <p className="font-medium">Stock Management Disabled</p>
              <p className="text-sm text-muted-foreground">
                Enable stock management to view detailed stock reports
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push("/admin/settings")}
            >
              Enable Stock Management
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500">
              <Filter className="h-5 w-5 text-white" />
            </div>
            <div>
              <CardTitle className="flex items-center gap-2">
                Detailed Stock Report
                {reportData?.hasVariantFields && (
                  <Badge variant="secondary" className="text-xs">
                    <Layers className="w-3 h-3 mr-1" />
                    Variants
                  </Badge>
                )}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                {filteredProducts.length} products found
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportReport}>
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-3 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full lg:w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="in-stock">In Stock</SelectItem>
              <SelectItem value="low-stock">Low Stock</SelectItem>
              <SelectItem value="out-of-stock">Out of Stock</SelectItem>
              <SelectItem value="no-tracking">No Tracking</SelectItem>
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full lg:w-48">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {flatCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 p-4 bg-gradient-to-br from-gray-50 to-blue-50/30 dark:from-gray-900 dark:to-blue-950/30 rounded-lg border">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {reportData?.summary?.inStock || 0}
            </div>
            <div className="text-xs text-muted-foreground">In Stock</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {reportData?.summary?.lowStock || 0}
            </div>
            <div className="text-xs text-muted-foreground">Low Stock</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {reportData?.summary?.outOfStock || 0}
            </div>
            <div className="text-xs text-muted-foreground">Out of Stock</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-600 dark:text-gray-400">
              {reportData?.summary?.noTracking || 0}
            </div>
            <div className="text-xs text-muted-foreground">No Tracking</div>
          </div>
        </div>

        {/* Table */}
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-12"></TableHead>
                <TableHead className="w-16">Image</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("name")}
                    className="h-8 p-0 font-semibold hover:bg-transparent"
                  >
                    Product Name
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Type</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("stock")}
                    className="h-8 p-0 font-semibold hover:bg-transparent"
                  >
                    Stock Level
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("status")}
                    className="h-8 p-0 font-semibold hover:bg-transparent"
                  >
                    Status
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("lastUpdated")}
                    className="h-8 p-0 font-semibold hover:bg-transparent"
                  >
                    Last Updated
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12">
                    <div className="space-y-3">
                      <Search className="h-12 w-12 text-muted-foreground mx-auto opacity-50" />
                      <p className="text-muted-foreground font-medium">
                        {search ||
                        statusFilter !== "all" ||
                        categoryFilter !== "all"
                          ? "No products match your filters"
                          : "No products found"}
                      </p>
                      {(search ||
                        statusFilter !== "all" ||
                        categoryFilter !== "all") && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSearch("");
                            setStatusFilter("all");
                            setCategoryFilter("all");
                          }}
                        >
                          Clear Filters
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {paginatedProducts.map((product: any) => {
                    const isExpanded = expandedProducts.has(product._id);
                    const hasVariants =
                      product.hasVariants && product.variantDetails;

                    return (
                      <React.Fragment key={product._id}>
                        {/* Main Product Row */}
                        <TableRow className="hover:bg-muted/50">
                          <TableCell>
                            {hasVariants && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() =>
                                  toggleProductExpansion(product._id)
                                }
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronRight className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                          </TableCell>
                          <TableCell>
                            {product.images?.[0] ? (
                              <div className="relative w-12 h-12 rounded-lg overflow-hidden border bg-muted">
                                <Image
                                  src={product.images[0]}
                                  alt={product.name}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                                <Package className="h-6 w-6 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {product.name}
                              </span>
                              {product.categoryName && (
                                <span className="text-xs text-muted-foreground">
                                  {product.categoryName}
                                </span>
                              )}
                              {!product.isActive && (
                                <Badge
                                  variant="secondary"
                                  className="mt-1 w-fit text-xs"
                                >
                                  Inactive
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {hasVariants ? (
                              <Badge variant="outline" className="gap-1">
                                <Layers className="w-3 h-3" />
                                Variant Product
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="gap-1">
                                <Package className="w-3 h-3" />
                                Regular
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {hasVariants ? (
                              <div className="space-y-1">
                                <div className="font-semibold text-lg">
                                  {product.totalStock || 0}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {product.activeVariants || 0} active variants
                                </div>
                                {product.inactiveVariants > 0 && (
                                  <div className="text-xs text-muted-foreground">
                                    {product.inactiveVariants} inactive
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span
                                className={`font-semibold text-lg ${
                                  product.stockValue === 0
                                    ? "text-red-600 dark:text-red-400"
                                    : product.stockValue <= 10
                                    ? "text-yellow-600 dark:text-yellow-400"
                                    : "text-green-600 dark:text-green-400"
                                }`}
                              >
                                {product.stockValue !== null
                                  ? product.stockValue
                                  : "--"}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(product.stockStatus, hasVariants)}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {new Date(product.lastUpdated).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                }
                              )}
                            </span>
                          </TableCell>
                          <TableCell>
                            <TooltipProvider>
                              <div className="flex items-center gap-1">
                                {/* View Product Button */}
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        router.push(
                                          `/admin/products/${product._id}`
                                        )
                                      }
                                      className="h-8 w-8 p-0 hover:bg-blue-50 dark:hover:bg-blue-950 transition-colors"
                                    >
                                      <ExternalLink className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="left">
                                    <p>View product details</p>
                                  </TooltipContent>
                                </Tooltip>

                                {/* Quick Stock Management for Variant Products */}
                                {hasVariants && (
                                  <QuickVariantStockEditor
                                    product={product}
                                    onSuccess={() => {
                                      // Refresh data after successful update
                                      queryClient.invalidateQueries({
                                        queryKey: ["stock-report"],
                                      });
                                      toast.success(
                                        "Stock updated successfully"
                                      );
                                    }}
                                  />
                                )}
                              </div>
                            </TooltipProvider>
                          </TableCell>
                        </TableRow>

                        {/* Variant Details Rows */}
                        <AnimatePresence>
                          {hasVariants && isExpanded && (
                            <TableRow>
                              <TableCell
                                colSpan={8}
                                className="p-0 bg-muted/30"
                              >
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden"
                                >
                                  <div className="p-4 space-y-2">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Layers className="h-4 w-4 text-purple-600" />
                                      <span className="font-semibold text-sm">
                                        Variant Details (
                                        {product.variantDetails.length})
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                      {product.variantDetails.map(
                                        (variant: any, idx: number) => (
                                          <motion.div
                                            key={variant.variantId}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: idx * 0.05 }}
                                            className="flex items-center justify-between p-3 bg-background rounded-lg border hover:shadow-sm transition-shadow"
                                          >
                                            <div className="flex items-center gap-3 flex-1">
                                              <div className="flex flex-wrap gap-1">
                                                {Object.entries(
                                                  variant.attributes || {}
                                                ).map(([key, value]) => (
                                                  <Badge
                                                    key={key}
                                                    variant="secondary"
                                                    className="text-xs capitalize"
                                                  >
                                                    {key}: {value as string}
                                                  </Badge>
                                                ))}
                                              </div>
                                              {!variant.isActive && (
                                                <Badge
                                                  variant="outline"
                                                  className="text-xs"
                                                >
                                                  Inactive
                                                </Badge>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-4">
                                              <div className="text-right">
                                                <div
                                                  className={`font-semibold ${
                                                    variant.stock === 0
                                                      ? "text-red-600"
                                                      : variant.stock <= 10
                                                      ? "text-yellow-600"
                                                      : "text-green-600"
                                                  }`}
                                                >
                                                  {variant.stock || 0} units
                                                </div>
                                              </div>
                                              {getStatusBadge(
                                                variant.status,
                                                true
                                              )}
                                            </div>
                                          </motion.div>
                                        )
                                      )}
                                    </div>

                                    {/* Variant Summary */}
                                    <div className="mt-4 pt-4 border-t grid grid-cols-2 sm:grid-cols-4 gap-3">
                                      <div className="text-center p-2 rounded bg-background">
                                        <div className="text-sm font-semibold">
                                          {product.lowestStock || 0}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          Lowest Stock
                                        </div>
                                      </div>
                                      <div className="text-center p-2 rounded bg-background">
                                        <div className="text-sm font-semibold">
                                          {product.highestStock || 0}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          Highest Stock
                                        </div>
                                      </div>
                                      <div className="text-center p-2 rounded bg-background">
                                        <div className="text-sm font-semibold">
                                          {product.averageStock || 0}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          Average Stock
                                        </div>
                                      </div>
                                      <div className="text-center p-2 rounded bg-background">
                                        <div className="text-sm font-semibold">
                                          {product.totalStock || 0}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          Total Stock
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </motion.div>
                              </TableCell>
                            </TableRow>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    );
                  })}
                </>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
            <div className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to{" "}
              {Math.min(startIndex + itemsPerPage, filteredProducts.length)} of{" "}
              {filteredProducts.length} products
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                      className="w-10 h-10 p-0"
                    >
                      {page}
                    </Button>
                  );
                })}
                {totalPages > 5 && (
                  <>
                    <span className="text-muted-foreground px-2">...</span>
                    <Button
                      variant={
                        currentPage === totalPages ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => setCurrentPage(totalPages)}
                      className="w-10 h-10 p-0"
                    >
                      {totalPages}
                    </Button>
                  </>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
