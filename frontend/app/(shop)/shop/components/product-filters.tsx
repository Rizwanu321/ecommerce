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
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Star,
  ChevronRight,
  Filter,
  X,
  DollarSign,
  Package,
  Zap,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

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
  maxPrice = 10000,
  isMobile = false,
}: ProductFiltersProps) {
  const [priceRange, setPriceRange] = useState([
    filters.minPrice,
    filters.maxPrice,
  ]);
  const [openCategories, setOpenCategories] = useState<string[]>([]);

  // Fetch categories
  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories-filter"],
    queryFn: async () => {
      const { data } = await api.get("/categories?isActive=true");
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
      subcategory: "", // Reset subcategory when category changes
    });
  };

  const handleSubcategoryChange = (subcategoryId: string) => {
    onFiltersChange({
      ...filters,
      subcategory: filters.subcategory === subcategoryId ? "" : subcategoryId,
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

  const handleStockChange = (checked: boolean | string) => {
    onFiltersChange({
      ...filters,
      inStock: checked === true,
    });
  };

  const resetFilters = () => {
    onFiltersChange({
      category: "",
      subcategory: "",
      minPrice: 0,
      maxPrice: maxPrice,
      rating: 0,
      brand: "",
      inStock: false,
    });
    setPriceRange([0, maxPrice]);
  };

  const toggleCategoryOpen = (categoryId: string) => {
    setOpenCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  // Get selected category to show subcategories
  const selectedCategory = categoriesData?.find(
    (cat: any) => cat._id === filters.category
  );

  // Count active filters
  const activeFiltersCount = [
    filters.category,
    filters.subcategory,
    filters.brand,
    filters.rating > 0,
    filters.inStock,
    filters.minPrice > 0 || filters.maxPrice < maxPrice,
  ].filter(Boolean).length;

  const FilterContent = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5" />
          <h3 className="font-semibold text-lg">Filters</h3>
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-2">
              {activeFiltersCount}
            </Badge>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="h-8 px-2 text-xs"
          >
            Clear all
          </Button>
        )}
      </div>

      <Separator />

      <Accordion
        type="multiple"
        defaultValue={["categories", "price"]}
        className="w-full space-y-2"
      >
        {/* Categories */}
        <AccordionItem value="categories" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Categories
            </div>
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            {categoriesLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : (
              <ScrollArea className="h-[200px] pr-3">
                <div className="space-y-1">
                  {categoriesData?.map((category: any) => (
                    <div key={category._id}>
                      <div className="flex items-center space-x-2 py-1">
                        <Checkbox
                          id={category._id}
                          checked={filters.category === category._id}
                          onCheckedChange={() =>
                            handleCategoryChange(category._id)
                          }
                        />
                        <Label
                          htmlFor={category._id}
                          className="text-sm cursor-pointer flex-1 font-normal"
                        >
                          {category.name}
                        </Label>
                        {category.subcategories?.length > 0 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCategoryOpen(category._id);
                            }}
                          >
                            <ChevronRight
                              className={cn(
                                "h-3 w-3 transition-transform",
                                openCategories.includes(category._id) &&
                                  "rotate-90"
                              )}
                            />
                          </Button>
                        )}
                      </div>

                      {/* Subcategories */}
                      {openCategories.includes(category._id) &&
                        category.subcategories?.length > 0 && (
                          <div className="ml-6 space-y-1 mt-1">
                            {category.subcategories.map((sub: any) => (
                              <div
                                key={sub._id}
                                className="flex items-center space-x-2 py-1"
                              >
                                <Checkbox
                                  id={sub._id}
                                  checked={filters.subcategory === sub._id}
                                  onCheckedChange={() =>
                                    handleSubcategoryChange(sub._id)
                                  }
                                />
                                <Label
                                  htmlFor={sub._id}
                                  className="text-sm cursor-pointer text-muted-foreground font-normal"
                                >
                                  {sub.name}
                                </Label>
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Price Range */}
        <AccordionItem value="price" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Price Range
            </div>
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            <div className="space-y-4 pt-2">
              <Slider
                min={0}
                max={maxPrice}
                step={10}
                value={priceRange}
                onValueChange={handlePriceChange}
                onValueCommit={handlePriceCommit}
                className="w-full"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">Min:</span>
                  <Badge variant="secondary" className="font-mono">
                    ${priceRange[0]}
                  </Badge>
                </div>
                <div className="h-px bg-border flex-1" />
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">Max:</span>
                  <Badge variant="secondary" className="font-mono">
                    ${priceRange[1]}
                  </Badge>
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Brands */}
        {brandsData && brandsData.length > 0 && (
          <AccordionItem value="brands" className="border rounded-lg px-3">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Brands
                {filters.brand && (
                  <Badge variant="secondary" className="ml-1">
                    1
                  </Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-3">
              {brandsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-6 w-full" />
                  ))}
                </div>
              ) : (
                <ScrollArea className="h-[150px] pr-3">
                  <div className="space-y-1">
                    {brandsData.map((brand: string) => (
                      <div
                        key={brand}
                        className="flex items-center space-x-2 py-1"
                      >
                        <Checkbox
                          id={`brand-${brand}`}
                          checked={filters.brand === brand}
                          onCheckedChange={() => handleBrandChange(brand)}
                        />
                        <Label
                          htmlFor={`brand-${brand}`}
                          className="text-sm cursor-pointer font-normal"
                        >
                          {brand}
                        </Label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Rating */}
        <AccordionItem value="rating" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Customer Rating
              {filters.rating > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {filters.rating}★+
                </Badge>
              )}
            </div>
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            <RadioGroup
              value={filters.rating.toString()}
              onValueChange={handleRatingChange}
            >
              <div className="space-y-2">
                {[4, 3, 2, 1].map((rating) => (
                  <div
                    key={rating}
                    className="flex items-center space-x-2 py-1"
                  >
                    <RadioGroupItem
                      value={rating.toString()}
                      id={`rating-${rating}`}
                      className="text-primary"
                    />
                    <Label
                      htmlFor={`rating-${rating}`}
                      className="flex items-center cursor-pointer text-sm font-normal w-full"
                    >
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-3.5 w-3.5",
                              i < rating
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-gray-200"
                            )}
                          />
                        ))}
                      </div>
                      <span className="ml-2 text-xs text-muted-foreground">
                        & up
                      </span>
                    </Label>
                  </div>
                ))}
                <div className="flex items-center space-x-2 py-1">
                  <RadioGroupItem value="0" id="rating-all" />
                  <Label
                    htmlFor="rating-all"
                    className="cursor-pointer text-sm font-normal"
                  >
                    All ratings
                  </Label>
                </div>
              </div>
            </RadioGroup>
          </AccordionContent>
        </AccordionItem>

        {/* Availability */}
        <AccordionItem value="availability" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Availability
            </div>
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            <div className="flex items-center space-x-2 py-2">
              <Checkbox
                id="in-stock"
                checked={filters.inStock || false}
                onCheckedChange={handleStockChange}
              />
              <Label
                htmlFor="in-stock"
                className="text-sm cursor-pointer font-normal"
              >
                In Stock Only
              </Label>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Active Filters Summary */}
      {activeFiltersCount > 0 && (
        <div className="mt-4 p-3 bg-muted/30 rounded-lg">
          <p className="text-xs font-medium mb-2">Active filters:</p>
          <div className="flex flex-wrap gap-2">
            {filters.category && (
              <Badge
                variant="secondary"
                className="text-xs cursor-pointer"
                onClick={() => handleCategoryChange(filters.category)}
              >
                {
                  categoriesData?.find((c: any) => c._id === filters.category)
                    ?.name
                }
                <X className="ml-1 h-3 w-3" />
              </Badge>
            )}
            {filters.brand && (
              <Badge
                variant="secondary"
                className="text-xs cursor-pointer"
                onClick={() => handleBrandChange(filters.brand!)}
              >
                {filters.brand}
                <X className="ml-1 h-3 w-3" />
              </Badge>
            )}
            {filters.rating > 0 && (
              <Badge
                variant="secondary"
                className="text-xs cursor-pointer"
                onClick={() => handleRatingChange("0")}
              >
                {filters.rating}★+
                <X className="ml-1 h-3 w-3" />
              </Badge>
            )}
            {(filters.minPrice > 0 || filters.maxPrice < maxPrice) && (
              <Badge
                variant="secondary"
                className="text-xs cursor-pointer"
                onClick={() => {
                  setPriceRange([0, maxPrice]);
                  onFiltersChange({ ...filters, minPrice: 0, maxPrice });
                }}
              >
                ${filters.minPrice} - ${filters.maxPrice}
                <X className="ml-1 h-3 w-3" />
              </Badge>
            )}
            {filters.inStock && (
              <Badge
                variant="secondary"
                className="text-xs cursor-pointer"
                onClick={() => handleStockChange(false)}
              >
                In Stock
                <X className="ml-1 h-3 w-3" />
              </Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // Mobile filter sheet
  if (isMobile) {
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="h-4 w-4" />
            Filters
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-1">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[300px] sm:w-[350px]">
          <SheetHeader>
            <SheetTitle>Filter Products</SheetTitle>
          </SheetHeader>
          <div className="mt-6 pr-4">
            <FilterContent />
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return <FilterContent />;
}
