// frontend/app/(shop)/products/page.tsx
"use client";

import type React from "react";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ProductCard } from "./components/product-card";
import { ProductFilters } from "./components/product-filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { transformProductData } from "@/lib/product-utils";
import { LayoutGrid, LayoutList, Package, Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

function ProductsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchValue, setSearchValue] = useState(
    searchParams.get("search") || ""
  );
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Initialize filters from URL params
  const [filters, setFilters] = useState({
    category: searchParams.get("category") || "",
    subcategory: searchParams.get("subcategory") || "",
    minPrice: Number.parseInt(searchParams.get("minPrice") || "0"),
    maxPrice: Number.parseInt(searchParams.get("maxPrice") || "100000"),
    rating: Number.parseInt(searchParams.get("rating") || "0"),
    brand: searchParams.get("brand") || "",
    inStock: searchParams.get("inStock") === "true",
    search: searchParams.get("search") || "",
  });

  const [sortBy, setSortBy] = useState(searchParams.get("sortBy") || "newest");
  const [page, setPage] = useState(
    Number.parseInt(searchParams.get("page") || "1")
  );

  // Build query parameters
  const buildQueryParams = () => {
    const params = new URLSearchParams();

    if (filters.category) params.append("category", filters.category);
    if (filters.subcategory) params.append("subcategory", filters.subcategory);
    if (filters.minPrice > 0)
      params.append("minPrice", filters.minPrice.toString());
    if (filters.maxPrice < 100000)
      params.append("maxPrice", filters.maxPrice.toString());
    if (filters.rating > 0) params.append("rating", filters.rating.toString());
    if (filters.brand) params.append("brand", filters.brand);
    if (filters.inStock) params.append("inStock", "true");
    if (filters.search) params.append("search", filters.search);
    if (sortBy !== "newest") params.append("sortBy", sortBy);
    if (page > 1) params.append("page", page.toString());

    // Add sorting parameters
    switch (sortBy) {
      case "price-asc":
        params.append("sortBy", "price");
        params.append("sortOrder", "asc");
        break;
      case "price-desc":
        params.append("sortBy", "price");
        params.append("sortOrder", "desc");
        break;
      case "name":
        params.append("sortBy", "name");
        params.append("sortOrder", "asc");
        break;
      default:
        params.append("sortBy", "createdAt");
        params.append("sortOrder", "desc");
    }

    params.append("limit", "12");

    return params;
  };

  // Fetch products
  const { data, isLoading, error } = useQuery({
    queryKey: ["products", filters, sortBy, page],
    queryFn: async () => {
      const params = buildQueryParams();
      const { data } = await api.get(`/products?${params}`);
      return data;
    },
  });

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();

    if (filters.category) params.set("category", filters.category);
    if (filters.subcategory) params.set("subcategory", filters.subcategory);
    if (filters.minPrice > 0)
      params.set("minPrice", filters.minPrice.toString());
    if (filters.maxPrice < 100000)
      params.set("maxPrice", filters.maxPrice.toString());
    if (filters.rating > 0) params.set("rating", filters.rating.toString());
    if (filters.brand) params.set("brand", filters.brand);
    if (filters.inStock) params.set("inStock", "true");
    if (filters.search) params.set("search", filters.search);
    if (sortBy !== "newest") params.set("sortBy", sortBy);
    if (page > 1) params.set("page", page.toString());

    router.push(`/products?${params.toString()}`, { scroll: false });
  }, [filters, sortBy, page, router]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({ ...filters, search: searchValue });
    setPage(1);
  };

  const handleFiltersChange = (newFilters: typeof filters) => {
    setFilters(newFilters);
    setPage(1); // Reset to first page when filters change
  };

  const products =
    data?.products?.map((p: any) => transformProductData(p)).filter(Boolean) ||
    [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="border-b bg-white dark:bg-gray-900 sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          {/* Breadcrumb */}
          <Breadcrumb className="mb-4">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-semibold">
                  Products
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                type="search"
                placeholder="Search for products, brands, categories..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="pl-12 pr-12 h-12 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg"
              />
              {searchValue && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                  onClick={() => {
                    setSearchValue("");
                    setFilters({ ...filters, search: "" });
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </form>

          {/* Toolbar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                All Products
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {/* View Mode Toggle */}
              <div className="hidden md:flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  className="h-9 w-9 p-0"
                  onClick={() => setViewMode("grid")}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  className="h-9 w-9 p-0"
                  onClick={() => setViewMode("list")}
                >
                  <LayoutList className="h-4 w-4" />
                </Button>
              </div>

              {/* Sort Select */}
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[160px] sm:w-[200px] h-10 bg-white dark:bg-gray-800">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                  <SelectItem value="name">Name: A to Z</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Sidebar Filters - Desktop */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <ProductFilters
              filters={filters}
              onFiltersChange={handleFiltersChange}
              maxPrice={100000}
            />
          </aside>

          {/* Products Section */}
          <main className="flex-1 min-w-0">
            {/* Mobile Filters & Results Info */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1">
                {/* Mobile Filter Button */}
                <div className="lg:hidden">
                  <ProductFilters
                    filters={filters}
                    onFiltersChange={handleFiltersChange}
                    maxPrice={100000}
                    isMobile
                  />
                </div>
                
                {!isLoading && (
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {data?.totalProducts || 0} Products
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Page {page} of {totalPages}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Products Display */}
            {isLoading ? (
              <div
                className={cn(
                  "grid gap-4 sm:gap-6",
                  viewMode === "grid"
                    ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
                    : "grid-cols-1"
                )}
              >
                {[...Array(12)].map((_, i) => (
                  <ProductSkeleton key={i} viewMode={viewMode} />
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-lg border">
                <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  Failed to load products
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Something went wrong. Please try again.
                </p>
                <Button onClick={() => router.refresh()}>
                  Try Again
                </Button>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-lg border">
                <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  No products found
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Try adjusting your filters or search terms.
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilters({
                      category: "",
                      subcategory: "",
                      minPrice: 0,
                      maxPrice: 100000,
                      rating: 0,
                      brand: "",
                      inStock: false,
                      search: "",
                    });
                    setSearchValue("");
                  }}
                >
                  Clear all filters
                </Button>
              </div>
            ) : (
              <>
                <div
                  className={cn(
                    "grid gap-4 sm:gap-6",
                    viewMode === "grid"
                      ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
                      : "grid-cols-1"
                  )}
                >
                  {products.map((product: any, index: number) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      viewMode={viewMode}
                      index={index}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-8 flex justify-center">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(Math.max(1, page - 1))}
                        disabled={page === 1}
                        className="gap-2"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>

                      {/* Page Numbers */}
                      <div className="hidden sm:flex items-center gap-1">
                        {[...Array(Math.min(5, totalPages))].map((_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (page <= 3) {
                            pageNum = i + 1;
                          } else if (page >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = page - 2 + i;
                          }

                          if (pageNum > totalPages) return null;

                          return (
                            <Button
                              key={pageNum}
                              variant={page === pageNum ? "default" : "outline"}
                              size="sm"
                              className="w-9 h-9"
                              onClick={() => setPage(pageNum)}
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>

                      {/* Mobile Page Indicator */}
                      <span className="sm:hidden text-sm px-3">
                        {page} / {totalPages}
                      </span>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(Math.min(totalPages, page + 1))}
                        disabled={page === totalPages}
                        className="gap-2"
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsPageSkeleton />}>
      <ProductsPageContent />
    </Suspense>
  );
}

function ProductsPageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="border-b bg-white dark:bg-gray-900 sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <Skeleton className="h-4 w-64 mb-4" />
          <Skeleton className="h-12 w-full mb-4" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-lg border overflow-hidden">
              <Skeleton className="aspect-square" />
              <div className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductSkeleton({ viewMode }: { viewMode: "grid" | "list" }) {
  if (viewMode === "list") {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-lg border p-4">
        <div className="flex gap-4">
          <Skeleton className="h-32 w-32 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border overflow-hidden">
      <Skeleton className="aspect-square" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}
