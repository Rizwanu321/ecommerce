// frontend/app/(shop)/products/components/product-filters.tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Star,
  X,
  SlidersHorizontal,
  Check,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";
import { useStoreSettings } from "@/contexts/store-settings-context";

interface ProductFiltersProps {
  filters: {
    category: string;
    subcategory?: string;
    minPrice: number;
    maxPrice: number;
    rating: number;
    brand?: string;
    inStock?: boolean;
    search?: string;
  };
  onFiltersChange: (filters: any) => void;
  maxPrice?: number;
  isMobile?: boolean;
}

export function ProductFilters({
  filters,
  onFiltersChange,
  maxPrice = 100000,
  isMobile = false,
}: ProductFiltersProps) {
  const [priceRange, setPriceRange] = useState([
    filters.minPrice,
    filters.maxPrice,
  ]);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const { formatPrice } = useStoreSettings();

  // Toggle category expansion
  const toggleCategoryExpansion = (categoryId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  // Fetch categories
  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories-filter"],
    queryFn: async () => {
      const { data } = await api.get("/categories");
      return data.categories || [];
    },
  });

  // Fetch brands
  const { data: brandsData, isLoading: brandsLoading } = useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const { data } = await api.get("/products/brands/list");
      return data.brands || [];
    },
  });

  // Update price range when filters change
  useEffect(() => {
    setPriceRange([filters.minPrice, filters.maxPrice]);
  }, [filters.minPrice, filters.maxPrice]);

  const handlePriceChange = (value: number[]) => {
    setPriceRange(value);
  };

  const handlePriceCommit = () => {
    onFiltersChange({
      ...filters,
      minPrice: priceRange[0],
      maxPrice: priceRange[1],
    });
  };

  const handleCategoryChange = (categoryId: string) => {
    onFiltersChange({
      ...filters,
      category: filters.category === categoryId ? "" : categoryId,
      subcategory: "",
    });
  };

  const handleBrandChange = (brand: string) => {
    onFiltersChange({
      ...filters,
      brand: filters.brand === brand ? "" : brand,
    });
  };

  const handleRatingChange = (rating: string) => {
    onFiltersChange({
      ...filters,
      rating: parseInt(rating),
    });
  };

  const handleStockToggle = () => {
    onFiltersChange({
      ...filters,
      inStock: !filters.inStock,
    });
  };

  const handleClearFilters = () => {
    setPriceRange([0, maxPrice]);
    onFiltersChange({
      category: "",
      subcategory: "",
      minPrice: 0,
      maxPrice,
      rating: 0,
      brand: "",
      inStock: false,
      search: "",
    });
  };

  const activeFiltersCount = 
    (filters.category ? 1 : 0) +
    (filters.brand ? 1 : 0) +
    (filters.rating > 0 ? 1 : 0) +
    (filters.inStock ? 1 : 0) +
    (filters.minPrice > 0 || filters.maxPrice < maxPrice ? 1 : 0);

  // Recursive category renderer
  const CategoryItem = ({ category, level = 0 }: { category: any; level?: number }) => {
    const hasSubcategories = category.subcategories && category.subcategories.length > 0;
    const isExpanded = expandedCategories.includes(category._id);
    const isSelected = filters.category === category._id;
    const indentClass = level > 0 ? `ml-${level * 4}` : '';

    return (
      <div key={category._id}>
        {/* Category Button */}
        <div className="flex items-center">
          {hasSubcategories && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 mr-1 hover:bg-gray-100 dark:hover:bg-gray-800"
              onClick={(e) => toggleCategoryExpansion(category._id, e)}
            >
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
          
          <Button
            variant="ghost"
            className={cn(
              "flex-1 justify-start h-9 px-3",
              level > 0 && "text-xs h-8",
              !hasSubcategories && level > 0 && "ml-9",
              isSelected && "bg-primary/10 text-primary font-semibold"
            )}
            onClick={() => handleCategoryChange(category._id)}
            style={{ marginLeft: hasSubcategories ? 0 : level > 0 ? `${level * 16}px` : 0 }}
          >
            <div className="flex items-center justify-between w-full">
              <span className="truncate flex items-center gap-1.5">
                {level > 0 && (
                  <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                )}
                {category.name}
              </span>
              <div className="flex items-center gap-1">
                {hasSubcategories && (
                  <span className="text-xs text-gray-500">
                    ({category.subcategories.length})
                  </span>
                )}
                {isSelected && (
                  <Check className={cn("flex-shrink-0", level > 0 ? "h-3 w-3" : "h-4 w-4")} />
                )}
              </div>
            </div>
          </Button>
        </div>

        {/* Subcategories (Recursive) */}
        {hasSubcategories && isExpanded && (
          <div className="mt-0.5 space-y-0.5">
            {category.subcategories.map((subcat: any) => (
              <CategoryItem key={subcat._id} category={subcat} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  const FiltersContent = () => (
    <div className="space-y-6">
      {/* Active Filters Summary */}
      {activeFiltersCount > 0 && (
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {activeFiltersCount} {activeFiltersCount === 1 ? "Filter" : "Filters"} Active
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="h-7 text-xs hover:text-red-600"
            >
              Clear All
            </Button>
          </div>
        </div>
      )}

      <Accordion type="multiple" defaultValue={["price", "category", "rating"]} className="w-full">
        {/* Price Filter */}
        <AccordionItem value="price">
          <AccordionTrigger className="text-sm font-semibold">
            Price Range
          </AccordionTrigger>
          <AccordionContent className="pt-4 space-y-4">
            <Slider
              value={priceRange}
              onValueChange={handlePriceChange}
              onValueCommit={handlePriceCommit}
              max={maxPrice}
              step={100}
              className="w-full"
            />
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {formatPrice(priceRange[0])}
              </span>
              <span className="text-gray-500">to</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {formatPrice(priceRange[1])}
              </span>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Category Filter with Nested Subcategories */}
        <AccordionItem value="category">
          <AccordionTrigger className="text-sm font-semibold">
            Categories
          </AccordionTrigger>
          <AccordionContent className="pt-2">
            {categoriesLoading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-9 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-0.5 max-h-96 overflow-y-auto pr-2">
                {categoriesData?.map((category: any) => (
                  <CategoryItem key={category._id} category={category} level={0} />
                ))}
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Brand Filter */}
        {brandsData && brandsData.length > 0 && (
          <AccordionItem value="brand">
            <AccordionTrigger className="text-sm font-semibold">
              Brands
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              {brandsLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-9 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {brandsData?.map((brand: string) => (
                    <Button
                      key={brand}
                      variant="ghost"
                      className={cn(
                        "w-full justify-start h-9 px-3",
                        filters.brand === brand && "bg-primary/10 text-primary font-semibold"
                      )}
                      onClick={() => handleBrandChange(brand)}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-sm truncate">{brand}</span>
                        {filters.brand === brand && (
                          <Check className="h-4 w-4 flex-shrink-0" />
                        )}
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Rating Filter */}
        <AccordionItem value="rating">
          <AccordionTrigger className="text-sm font-semibold">
            Customer Ratings
          </AccordionTrigger>
          <AccordionContent className="pt-2">
            <RadioGroup
              value={filters.rating.toString()}
              onValueChange={handleRatingChange}
            >
              <div className="space-y-2">
                {[4, 3, 2, 1].map((rating) => (
                  <div key={rating} className="flex items-center space-x-2">
                    <RadioGroupItem
                      value={rating.toString()}
                      id={`rating-${rating}`}
                    />
                    <Label
                      htmlFor={`rating-${rating}`}
                      className="flex items-center gap-1 cursor-pointer flex-1"
                    >
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-4 w-4",
                              i < rating
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-gray-300"
                            )}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        & Up
                      </span>
                    </Label>
                  </div>
                ))}
                {filters.rating > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRatingChange("0")}
                    className="text-xs h-7 text-gray-500 hover:text-red-600"
                  >
                    Clear Rating
                  </Button>
                )}
              </div>
            </RadioGroup>
          </AccordionContent>
        </AccordionItem>

        {/* Stock Availability */}
        <AccordionItem value="stock">
          <AccordionTrigger className="text-sm font-semibold">
            Availability
          </AccordionTrigger>
          <AccordionContent className="pt-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="inStock"
                checked={filters.inStock}
                onCheckedChange={handleStockToggle}
              />
              <Label
                htmlFor="inStock"
                className="text-sm font-medium cursor-pointer flex items-center gap-2"
              >
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                In Stock Only
              </Label>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );

  // Mobile Sheet
  if (isMobile) {
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" className="gap-2 relative">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFiltersCount > 0 && (
              <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[300px] sm:w-[400px]">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5" />
              Filters
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6">
            <FiltersContent />
          </div>
          <SheetFooter className="mt-6">
            <Button
              variant="outline"
              onClick={handleClearFilters}
              className="flex-1"
            >
              Clear All
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop Sidebar
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4 sticky top-24">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-primary" />
          Filters
        </h3>
        {activeFiltersCount > 0 && (
          <Badge variant="secondary" className="text-xs">
            {activeFiltersCount}
          </Badge>
        )}
      </div>
      <Separator className="mb-4" />
      <FiltersContent />
    </div>
  );
}
