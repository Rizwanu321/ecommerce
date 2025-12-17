"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EnhancedProductsTable } from "./products-table";
import { EnhancedProductFilters } from "./product-filters";
import { EnhancedProductStats } from "./product-stats";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Plus, 
  RefreshCw, 
  Download, 
  Upload,
  Sparkles,
  Package,
  TrendingUp 
} from "lucide-react";
import { useProducts } from "@/hooks/use-products";
import { useQueryClient } from "@tanstack/react-query";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

export function EnhancedProductManagement() {
  const router = useRouter();
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    status: "all",
    includeDeleted: false,
    sortBy: "createdAt",
    sortOrder: "desc" as "asc" | "desc",
  });
  const [page, setPage] = useState(1);

  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useProducts({
    ...filters,
    page,
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["product-stats"] });
  };

  const handleFiltersChange = (newFilters: any) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleProductUpdate = () => {
    refetch();
    queryClient.invalidateQueries({ queryKey: ["product-stats"] });
  };

  const handleAddProduct = () => {
    router.push("/admin/products/add");
  };

  const totalProducts = data?.products?.length || 0;
  const hasProducts = totalProducts > 0 || filters.search || filters.category;

  return (
    <div className="space-y-6">
      {/* Enhanced Stats Section */}
      <EnhancedProductStats includeDeleted={filters.includeDeleted} />

      {/* Main Content Card */}
      <Card className="border-2 shadow-sm">
        <div className="p-6 space-y-6">
          {/* Header Section with Gradient Background */}
          <div className="relative -m-6 mb-6 overflow-hidden rounded-t-lg bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 p-6 text-white">
            <div className="absolute inset-0 bg-black/10" />
            <div className="relative flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                    <Package className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Product Catalog</h2>
                    <p className="text-sm text-blue-100">
                      Manage your product inventory with ease
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleRefresh}
                        className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm"
                      >
                        <RefreshCw className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Refresh</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Refresh product list</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-white/90 hover:bg-white text-blue-600 font-medium"
                  onClick={handleAddProduct}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              </div>
            </div>

            {/* Quick Stats Bar */}
            <div className="relative mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <div>
                    <p className="text-xs text-blue-100">Total</p>
                    <p className="text-lg font-bold">{data?.total || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  <div>
                    <p className="text-xs text-blue-100">Active</p>
                    <p className="text-lg font-bold">{data?.products?.filter((p: any) => p.isActive && !p.isDeleted).length || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  <div>
                    <p className="text-xs text-blue-100">Showing</p>
                    <p className="text-lg font-bold">{totalProducts}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <div>
                    <p className="text-xs text-blue-100">Page</p>
                    <p className="text-lg font-bold">{page} / {data?.totalPages || 1}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filters Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-1 bg-gradient-to-b from-blue-500 to-purple-500 rounded-full" />
              <h3 className="text-lg font-semibold">Filters & Search</h3>
              {(filters.search || filters.category !== "" || filters.status !== "all" || filters.includeDeleted) && (
                <Badge variant="secondary" className="ml-auto">
                  Active Filters
                </Badge>
              )}
            </div>
            <EnhancedProductFilters
              filters={filters}
              onFiltersChange={handleFiltersChange}
            />
          </div>

          {/* Products Table Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-1 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full" />
                <h3 className="text-lg font-semibold">Products List</h3>
                {totalProducts > 0 && (
                  <Badge variant="outline">
                    {totalProducts} {totalProducts === 1 ? 'item' : 'items'}
                  </Badge>
                )}
              </div>

              {/* Quick Actions */}
              <div className="flex gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="sm" className="hidden sm:flex">
                        <Download className="h-4 w-4 mr-2" />
                        Export
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Export products to CSV</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="sm" className="hidden sm:flex">
                        <Upload className="h-4 w-4 mr-2" />
                        Import
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Bulk import products</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            <EnhancedProductsTable
              products={data?.products || []}
              isLoading={isLoading}
              currentPage={page}
              totalPages={data?.totalPages || 1}
              includeDeleted={filters.includeDeleted}
              onPageChange={setPage}
              onProductUpdate={handleProductUpdate}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
