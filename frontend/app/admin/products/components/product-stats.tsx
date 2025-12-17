"use client";

import { Card, CardContent } from "@/components/ui/card";
import {
  Package,
  Eye,
  EyeOff,
  TrendingUp,
  Star,
  Image,
  Tag,
  Calendar,
  Sparkles,
  DollarSign,
  ShoppingBag,
  BarChart3,
} from "lucide-react";
import { useProductStats } from "@/hooks/use-products";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface ProductStatsProps {
  includeDeleted?: boolean;
}

export function EnhancedProductStats({
  includeDeleted = false,
}: ProductStatsProps) {
  const {
    data: stats,
    isLoading,
    error,
  } = useProductStats(includeDeleted);

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Main Stats Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {[...Array(4)].map((_, i) => (
          <Card key={i} className="overflow-hidden">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-16" />
              </div>
            </CardContent>
          </Card>
        ))}
        </div>

        {/* Secondary Stats Skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-6 w-6 mb-2" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-12 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 dark:border-red-800">
        <CardContent className="p-6">
          <div className="text-center text-red-600 dark:text-red-400">
                  <p className="font-medium">Failed to load statistics</p>
            <p className="text-sm text-muted-foreground mt-1">
              Please try refreshing the page
            </p>
            </div>
          </CardContent>
        </Card>
    );
  }

  const totalProducts = stats?.total ?? 0;
  const activeProducts = stats?.active ?? 0;
  const inactiveProducts = stats?.inactive ?? 0;
  const deletedProducts = stats?.deleted ?? 0;
  
  // Calculate percentages
  const activePercentage = totalProducts > 0 ? (activeProducts / totalProducts) * 100 : 0;
  const inactivePercentage = totalProducts > 0 ? (inactiveProducts / totalProducts) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Main Stats Grid - Hero Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {/* Total Products Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700" />
          <CardContent className="relative p-6 text-white">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl w-fit group-hover:scale-110 transition-transform duration-300">
                  <Package className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-blue-100">
                    Total Products
                  </p>
                  <h3 className="text-4xl font-bold mt-2 tabular-nums">
                    {totalProducts.toLocaleString()}
                  </h3>
                  <p className="text-xs text-blue-200 mt-2">
                    Complete inventory
                  </p>
                </div>
              </div>
              <div className="p-2 bg-white/10 rounded-lg">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Active Products Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500 via-green-600 to-emerald-700" />
          <CardContent className="relative p-6 text-white">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl w-fit group-hover:scale-110 transition-transform duration-300">
                  <Eye className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-green-100">
                    Active Products
                  </p>
                  <h3 className="text-4xl font-bold mt-2 tabular-nums">
                    {activeProducts.toLocaleString()}
                  </h3>
                  <div className="flex items-center gap-2 mt-2">
                    <Progress 
                      value={activePercentage} 
                      className="h-1.5 bg-white/20"
                      indicatorClassName="bg-white"
                    />
                    <span className="text-xs text-green-200 whitespace-nowrap">
                      {activePercentage.toFixed(0)}%
                </span>
                  </div>
                </div>
              </div>
              <div className="p-2 bg-white/10 rounded-lg">
                <BarChart3 className="h-5 w-5" />
              </div>
              </div>
          </CardContent>
        </Card>

        {/* Inactive Products Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700" />
          <CardContent className="relative p-6 text-white">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl w-fit group-hover:scale-110 transition-transform duration-300">
                  <EyeOff className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-orange-100">
                    Inactive Products
                  </p>
                  <h3 className="text-4xl font-bold mt-2 tabular-nums">
                    {inactiveProducts.toLocaleString()}
                  </h3>
                  <div className="flex items-center gap-2 mt-2">
                    <Progress 
                      value={inactivePercentage} 
                      className="h-1.5 bg-white/20"
                      indicatorClassName="bg-white"
                    />
                    <span className="text-xs text-orange-200 whitespace-nowrap">
                      {inactivePercentage.toFixed(0)}%
                </span>
                  </div>
                </div>
              </div>
              <div className="p-2 bg-white/10 rounded-lg">
                <ShoppingBag className="h-5 w-5" />
              </div>
              </div>
          </CardContent>
        </Card>

        {/* Featured/Special Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500 via-purple-600 to-pink-600" />
          <CardContent className="relative p-6 text-white">
                  <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl w-fit group-hover:scale-110 transition-transform duration-300">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-purple-100">
                    Product Catalog
                  </p>
                  <h3 className="text-4xl font-bold mt-2 tabular-nums">
                    {activeProducts > 0 ? "Live" : "Setup"}
                  </h3>
                  <p className="text-xs text-purple-200 mt-2">
                    {activeProducts > 0 
                      ? `${activeProducts} products live` 
                      : "Add products to get started"}
                  </p>
                </div>
              </div>
              <Badge className="bg-white/20 text-white border-0 hover:bg-white/30">
                {activeProducts > 0 ? "Active" : "Pending"}
              </Badge>
            </div>
          </CardContent>
        </Card>
                      </div>

      {/* Secondary Stats - Compact Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Products This Month */}
        <Card className="hover:shadow-md transition-shadow duration-200 border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">
                  This Month
                </p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  {stats?.recentProducts ?? 0}
                </p>
                      </div>
                    </div>
          </CardContent>
        </Card>

        {/* Categories */}
        <Card className="hover:shadow-md transition-shadow duration-200 border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-50 dark:bg-green-950 rounded-lg">
                <Tag className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">
                  Categories
                </p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400 tabular-nums">
                  {stats?.totalCategories ?? 0}
                </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

        {/* Products with Images */}
        <Card className="hover:shadow-md transition-shadow duration-200 border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 dark:bg-purple-950 rounded-lg">
                <Image className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">
                  With Images
                </p>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                  {stats?.productsWithImages ?? activeProducts}
                </p>
                  </div>
                </div>
              </CardContent>
            </Card>

        {/* Average Rating */}
        <Card className="hover:shadow-md transition-shadow duration-200 border-l-4 border-l-yellow-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                <Star className="h-5 w-5 text-yellow-600 dark:text-yellow-400 fill-yellow-600 dark:fill-yellow-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">
                  Avg. Rating
                </p>
                <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 tabular-nums">
                  {stats?.averageRating ?? "N/A"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Overview */}
      <Card className="border-2">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold">Product Status Overview</h3>
              <p className="text-sm text-muted-foreground">
                Distribution of products across different states
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              Total: {totalProducts}
            </Badge>
          </div>

          <div className="space-y-4">
            {/* Active Products Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-600" />
                  <span className="font-medium">Active Products</span>
                </div>
                <span className="text-muted-foreground">
                  {activeProducts} ({activePercentage.toFixed(1)}%)
                </span>
              </div>
              <Progress 
                value={activePercentage} 
                className="h-2.5 bg-green-100 dark:bg-green-950"
                indicatorClassName="bg-gradient-to-r from-green-500 to-emerald-600"
              />
            </div>

            {/* Inactive Products Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gradient-to-r from-orange-500 to-orange-600" />
                  <span className="font-medium">Inactive Products</span>
                  </div>
                <span className="text-muted-foreground">
                  {inactiveProducts} ({inactivePercentage.toFixed(1)}%)
                        </span>
                      </div>
              <Progress 
                value={inactivePercentage} 
                className="h-2.5 bg-orange-100 dark:bg-orange-950"
                indicatorClassName="bg-gradient-to-r from-orange-500 to-orange-600"
              />
            </div>

            {/* Deleted Products (if viewing) */}
            {includeDeleted && deletedProducts > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-gradient-to-r from-red-500 to-red-600" />
                    <span className="font-medium">Deleted Products</span>
                      </div>
                  <span className="text-muted-foreground">
                    {deletedProducts} ({((deletedProducts / (totalProducts + deletedProducts)) * 100).toFixed(1)}%)
                        </span>
                </div>
                <Progress 
                  value={(deletedProducts / (totalProducts + deletedProducts)) * 100} 
                  className="h-2.5 bg-red-100 dark:bg-red-950"
                  indicatorClassName="bg-gradient-to-r from-red-500 to-red-600"
                />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

      {/* Quick Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  Catalog Health
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                  {activePercentage > 70 
                    ? "Excellent - Most products are active" 
                    : activePercentage > 50 
                    ? "Good - Keep optimizing" 
                    : "Needs attention - Activate more products"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-200 dark:border-green-800">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Package className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                  Catalog Size
                </p>
                <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                  {totalProducts === 0 
                    ? "Start adding products" 
                    : totalProducts < 10 
                    ? "Growing catalog" 
                    : totalProducts < 50 
                    ? "Moderate catalog" 
                    : "Large catalog"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-800">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-purple-900 dark:text-purple-100">
                  Recent Activity
                </p>
                <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                  {(stats?.recentProducts ?? 0) > 0 
                    ? `${stats.recentProducts} products added this month` 
                    : "No products added this month"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
          </div>
      </div>
  );
}
