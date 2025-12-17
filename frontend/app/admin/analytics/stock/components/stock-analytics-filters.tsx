// frontend/app/admin/analytics/stock/components/stock-analytics-filters.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCategories } from "@/hooks/use-categories";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useMemo } from "react";

interface StockAnalyticsFiltersProps {
  filters: {
    includeDeleted: boolean;
    dateRange: string;
    stockStatus: string;
    category: string;
  };
  onFiltersChange: (filters: any) => void;
}

export function StockAnalyticsFilters({
  filters,
  onFiltersChange,
}: StockAnalyticsFiltersProps) {
  const { data: categoriesData } = useCategories();

  const handleFilterChange = (key: string, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      includeDeleted: false,
      dateRange: "30d",
      stockStatus: "all",
      category: "all", // Changed from "" to "all"
    });
  };

  // Flatten categories for the filter dropdown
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

  const flatCategories = useMemo(
    () => flattenCategories(categoriesData?.categories || []),
    [categoriesData]
  );

  const hasActiveFilters =
    filters.includeDeleted ||
    filters.dateRange !== "30d" ||
    filters.stockStatus !== "all" ||
    (filters.category !== "" && filters.category !== "all"); // Updated condition

  return (
    <Card className="shadow-sm">
      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Filter Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Filters</h3>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="h-8 text-xs"
              >
                <X className="h-3 w-3 mr-1" />
                Clear All
              </Button>
            )}
          </div>

          {/* Filter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Include Deleted Toggle */}
            <div className="flex items-center space-x-2 p-3 rounded-lg border bg-muted/30">
              <Switch
                id="include-deleted"
                checked={filters.includeDeleted}
                onCheckedChange={(checked) =>
                  handleFilterChange("includeDeleted", checked)
                }
              />
              <div className="flex-1">
                <Label
                  htmlFor="include-deleted"
                  className="text-sm font-medium cursor-pointer"
                >
                  Include Deleted
                </Label>
                <p className="text-xs text-muted-foreground">
                  Show deleted products
                </p>
              </div>
            </div>

            {/* Date Range Filter */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Time Period</Label>
              <Select
                value={filters.dateRange}
                onValueChange={(value) =>
                  handleFilterChange("dateRange", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="90d">Last 90 days</SelectItem>
                  <SelectItem value="1y">Last year</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Stock Status Filter */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Stock Status</Label>
              <Select
                value={filters.stockStatus}
                onValueChange={(value) =>
                  handleFilterChange("stockStatus", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Products</SelectItem>
                  <SelectItem value="in-stock">In Stock</SelectItem>
                  <SelectItem value="low-stock">Low Stock</SelectItem>
                  <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                  <SelectItem value="no-tracking">No Tracking</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Category Filter - FIXED */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Category</Label>
              <Select
                value={filters.category || "all"} // Default to "all" if empty
                onValueChange={(value) => handleFilterChange("category", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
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
          </div>

          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 pt-2">
              {filters.includeDeleted && (
                <Badge
                  variant="secondary"
                  className="text-xs cursor-pointer hover:bg-secondary/80"
                  onClick={() => handleFilterChange("includeDeleted", false)}
                >
                  Including Deleted
                  <X className="ml-1 h-3 w-3" />
                </Badge>
              )}
              {filters.stockStatus !== "all" && (
                <Badge
                  variant="outline"
                  className="text-xs cursor-pointer hover:bg-muted"
                  onClick={() => handleFilterChange("stockStatus", "all")}
                >
                  Status:{" "}
                  {filters.stockStatus
                    .replace("-", " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                  <X className="ml-1 h-3 w-3" />
                </Badge>
              )}
              {filters.category && filters.category !== "all" && (
                <Badge
                  variant="outline"
                  className="text-xs cursor-pointer hover:bg-muted"
                  onClick={() => handleFilterChange("category", "all")}
                >
                  Category:{" "}
                  {flatCategories.find((c) => c.id === filters.category)?.name}
                  <X className="ml-1 h-3 w-3" />
                </Badge>
              )}
              {filters.dateRange !== "30d" && (
                <Badge
                  variant="outline"
                  className="text-xs cursor-pointer hover:bg-muted"
                  onClick={() => handleFilterChange("dateRange", "30d")}
                >
                  Period:{" "}
                  {filters.dateRange
                    .replace("d", " days")
                    .replace("y", " year")}
                  <X className="ml-1 h-3 w-3" />
                </Badge>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
