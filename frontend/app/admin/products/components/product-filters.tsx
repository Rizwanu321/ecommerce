// frontend/app/admin/products/components/product-filters.tsx
"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Search,
  Filter,
  X,
  ArrowUpDown,
  Layers,
  Trash2,
  Eye,
  EyeOff,
  Tag,
  Sparkles,
  SlidersHorizontal,
} from "lucide-react";
import { useCategories } from "@/hooks/use-categories";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface EnhancedProductFiltersProps {
  filters: {
    search: string;
    category: string;
    status: string;
    includeDeleted: boolean;
    sortBy: string;
    sortOrder: "asc" | "desc";
  };
  onFiltersChange: (filters: any) => void;
}

export function EnhancedProductFilters({
  filters,
  onFiltersChange,
}: EnhancedProductFiltersProps) {
  const [searchInput, setSearchInput] = useState(filters.search || "");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const { data: categoriesData, isLoading: categoriesLoading } =
    useCategories();

  // Update local search input when filters change externally
  useEffect(() => {
    setSearchInput(filters.search || "");
  }, [filters.search]);

  const handleSearch = () => {
    onFiltersChange({ ...filters, search: searchInput.trim() });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleClearFilters = () => {
    setSearchInput("");
    onFiltersChange({
      search: "",
      category: "",
      status: "all",
      includeDeleted: false,
      sortBy: "createdAt",
      sortOrder: "desc",
    });
  };

  const handleSortChange = (sortBy: string, sortOrder: "asc" | "desc") => {
    onFiltersChange({
      ...filters,
      sortBy,
      sortOrder,
    });
  };

  const handleToggleDeleted = (includeDeleted: boolean) => {
    onFiltersChange({
      ...filters,
      includeDeleted,
    });
  };

  // Flatten categories with hierarchy
  const flattenCategories = (
    categories: any[],
    parentPath = "",
    level = 0
  ): any[] => {
    let flattened: any[] = [];

    categories?.forEach((cat) => {
      const fullPath = parentPath ? `${parentPath} > ${cat.name}` : cat.name;
      const prefix = "  ".repeat(level);

      flattened.push({
        _id: cat._id,
        name: cat.name,
        displayName: `${prefix}${cat.name}`,
        fullPath,
        level,
        hasChildren: cat.subcategories && cat.subcategories.length > 0,
        descendantCount: calculateDescendants(cat),
      });

      if (cat.subcategories && cat.subcategories.length > 0) {
        flattened = flattened.concat(
          flattenCategories(cat.subcategories, fullPath, level + 1)
        );
      }
    });

    return flattened;
  };

  const calculateDescendants = (category: any): number => {
    if (!category.subcategories || category.subcategories.length === 0) {
      return 1;
    }

    return (
      1 +
      category.subcategories.reduce(
        (sum: number, sub: any) => sum + calculateDescendants(sub),
        0
      )
    );
  };

  const flatCategories = flattenCategories(categoriesData?.categories || []);

  const selectedCategory = flatCategories.find(
    (cat) => cat._id === filters.category
  );

  const selectedInfo = {
    display: selectedCategory?.name || "All Categories",
    hierarchyInfo: selectedCategory
      ? {
          fullPath: selectedCategory.fullPath,
          level: selectedCategory.level,
          descendantCount: selectedCategory.descendantCount,
        }
      : null,
  };

  const hasActiveFilters =
    filters.search ||
    filters.category !== "" ||
    filters.status !== "all" ||
    filters.includeDeleted ||
    filters.sortBy !== "createdAt" ||
    filters.sortOrder !== "desc";

  const activeFilterCount = [
    filters.search,
    filters.category !== "",
    filters.status !== "all",
    filters.includeDeleted,
    filters.sortBy !== "createdAt" || filters.sortOrder !== "desc",
  ].filter(Boolean).length;

  const sortOptions = [
    { value: "name-asc", label: "Name (A-Z)", sortBy: "name", sortOrder: "asc" as const },
    { value: "name-desc", label: "Name (Z-A)", sortBy: "name", sortOrder: "desc" as const },
    { value: "price-asc", label: "Price (Low to High)", sortBy: "price", sortOrder: "asc" as const },
    { value: "price-desc", label: "Price (High to Low)", sortBy: "price", sortOrder: "desc" as const },
    { value: "createdAt-desc", label: "Newest First", sortBy: "createdAt", sortOrder: "desc" as const },
    { value: "createdAt-asc", label: "Oldest First", sortBy: "createdAt", sortOrder: "asc" as const },
    { value: "updatedAt-desc", label: "Recently Updated", sortBy: "updatedAt", sortOrder: "desc" as const },
  ];

  const getCurrentSortValue = () => {
    return `${filters.sortBy}-${filters.sortOrder}`;
  };

  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Deleted Products Warning */}
        {filters.includeDeleted && (
          <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
            <Trash2 className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800 dark:text-red-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-sm">
                  Showing deleted products. They appear with reduced opacity and limited actions.
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleDeleted(false)}
                  className="w-fit border-red-300 hover:bg-red-100 dark:border-red-700"
                >
                  <X className="h-3 w-3 mr-1" />
                  Hide Deleted
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Hierarchy Info Display */}
        {selectedInfo.hierarchyInfo && (
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                  Category Filter Active
                </span>
                <Badge variant="secondary" className="ml-auto bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  Hierarchical
                </Badge>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="text-blue-700 dark:text-blue-300 font-medium min-w-[80px]">
                    Selected:
                  </span>
                  <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded text-xs flex-1">
                    {selectedInfo.hierarchyInfo.fullPath}
                  </code>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-blue-700 dark:text-blue-300 font-medium min-w-[80px]">
                    Includes:
                  </span>
                  <Badge variant="outline" className="text-xs border-blue-300 dark:border-blue-700">
                    {selectedInfo.hierarchyInfo.descendantCount} categories
                  </Badge>
                  {selectedInfo.hierarchyInfo.level > 0 && (
                    <Badge variant="outline" className="text-xs border-blue-300 dark:border-blue-700">
                      Level {selectedInfo.hierarchyInfo.level + 1}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                  💡 Products from this category and all subcategories will be shown
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Main Filters */}
        <Card className="border-2">
          <div className="p-4 space-y-4">
            {/* Search Row */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                <Input
                  placeholder="Search by product name, SKU, description..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className="pl-10 pr-10 h-11 border-2 focus:border-primary"
                />
                {searchInput && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                    onClick={() => {
                      setSearchInput("");
                      if (filters.search) {
                        onFiltersChange({ ...filters, search: "" });
                      }
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <Button 
                onClick={handleSearch} 
                size="lg"
                className="sm:w-auto w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </div>

            {/* Quick Filters Row */}
            <div className="flex flex-wrap gap-3">
              {/* Category Filter */}
              <div className="flex-1 min-w-[200px]">
                <Select
                  value={filters.category || "all"}
                  onValueChange={(value) => {
                    onFiltersChange({
                      ...filters,
                      category: value === "all" ? "" : value,
                    });
                  }}
                  disabled={categoriesLoading}
                >
                  <SelectTrigger className="h-10 border-2">
                    <Tag className="h-4 w-4 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    <SelectItem value="all">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4" />
                        All Categories
                      </div>
                    </SelectItem>
                    {flatCategories.length === 0 ? (
                      <SelectItem value="no-categories" disabled>
                        No categories available
                      </SelectItem>
                    ) : (
                      flatCategories.map((category) => (
                        <SelectItem key={category._id} value={category._id}>
                          <div className="flex items-center gap-2">
                            {category.level > 0 && (
                              <span className="text-muted-foreground">└─</span>
                            )}
                            <span>{category.name}</span>
                            {category.hasChildren && (
                              <Badge variant="secondary" className="text-xs ml-auto">
                                +{category.descendantCount - 1}
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div className="flex-1 min-w-[150px]">
                <Select
                  value={filters.status}
                  onValueChange={(value) =>
                    onFiltersChange({ ...filters, status: value })
                  }
                >
                  <SelectTrigger className="h-10 border-2">
                    <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4" />
                        All Products
                      </div>
                    </SelectItem>
                    <SelectItem value="active">
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-green-600" />
                        Active Only
                      </div>
                    </SelectItem>
                    <SelectItem value="inactive">
                      <div className="flex items-center gap-2">
                        <EyeOff className="h-4 w-4 text-orange-600" />
                        Inactive Only
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Sort Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="h-10 border-2">
                    <ArrowUpDown className="h-4 w-4 mr-2" />
                    Sort
                    {(filters.sortBy !== "createdAt" || filters.sortOrder !== "desc") && (
                      <Badge variant="secondary" className="ml-2">1</Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Sort Products By</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {sortOptions.map((option) => (
                    <DropdownMenuItem
                      key={option.value}
                      onClick={() => handleSortChange(option.sortBy, option.sortOrder)}
                      className={getCurrentSortValue() === option.value ? "bg-accent" : ""}
                    >
                      {option.label}
                      {getCurrentSortValue() === option.value && (
                        <Badge variant="secondary" className="ml-auto">✓</Badge>
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Advanced Filters Toggle */}
              <Button
                variant="outline"
                className="h-10 border-2"
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              >
                <SlidersHorizontal className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Advanced</span>
                {showAdvancedFilters && (
                  <Badge variant="secondary" className="ml-2 hidden sm:inline-flex">On</Badge>
                )}
              </Button>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleClearFilters}
                      className="h-10 w-10 border-2 border-dashed hover:border-solid"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Clear all filters</p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>

            {/* Advanced Filters */}
            {showAdvancedFilters && (
              <Card className="bg-muted/30 border-dashed">
                <div className="p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4" />
                    <h4 className="font-semibold text-sm">Advanced Options</h4>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${filters.includeDeleted ? 'bg-red-100 dark:bg-red-950' : 'bg-muted'}`}>
                        <Trash2 className={`h-4 w-4 ${filters.includeDeleted ? 'text-red-600' : 'text-muted-foreground'}`} />
                      </div>
                      <div>
                        <Label htmlFor="show-deleted" className="font-medium cursor-pointer">
                          Show Deleted Products
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Include soft-deleted products in the list
                        </p>
                      </div>
                    </div>
                    <Switch
                      id="show-deleted"
                      checked={filters.includeDeleted}
                      onCheckedChange={handleToggleDeleted}
                    />
                  </div>
                </div>
              </Card>
            )}

            {/* Active Filters Summary */}
            {hasActiveFilters && (
              <div className="flex flex-wrap gap-2 items-center pt-2 border-t">
                <span className="text-sm text-muted-foreground font-medium">
                  Active Filters ({activeFilterCount}):
                </span>
                {filters.search && (
                  <Badge variant="secondary" className="gap-1">
                    Search: "{filters.search}"
                    <X
                      className="h-3 w-3 cursor-pointer hover:text-destructive"
                      onClick={() =>
                        onFiltersChange({ ...filters, search: "" })
                      }
                    />
                  </Badge>
                )}
                {filters.category && (
                  <Badge variant="secondary" className="gap-1">
                    Category: {selectedInfo.display}
                    <X
                      className="h-3 w-3 cursor-pointer hover:text-destructive"
                      onClick={() =>
                        onFiltersChange({ ...filters, category: "" })
                      }
                    />
                  </Badge>
                )}
                {filters.status !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    Status: {filters.status}
                    <X
                      className="h-3 w-3 cursor-pointer hover:text-destructive"
                      onClick={() =>
                        onFiltersChange({ ...filters, status: "all" })
                      }
                    />
                  </Badge>
                )}
                {filters.includeDeleted && (
                  <Badge variant="destructive" className="gap-1">
                    Including Deleted
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => handleToggleDeleted(false)}
                    />
                  </Badge>
                )}
                {(filters.sortBy !== "createdAt" || filters.sortOrder !== "desc") && (
                  <Badge variant="secondary" className="gap-1">
                    Sort: {sortOptions.find(o => o.value === getCurrentSortValue())?.label}
                    <X
                      className="h-3 w-3 cursor-pointer hover:text-destructive"
                      onClick={() => handleSortChange("createdAt", "desc")}
                    />
                  </Badge>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>
    </TooltipProvider>
  );
}
