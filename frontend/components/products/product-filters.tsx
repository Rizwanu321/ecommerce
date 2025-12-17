"use client";

import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface ProductFiltersProps {
  filters: {
    category: string;
    minPrice: number;
    maxPrice: number;
    rating: number;
  };
  onFiltersChange: (filters: any) => void;
}

const categories = [
  { value: "electronics", label: "Electronics" },
  { value: "clothing", label: "Clothing" },
  { value: "home", label: "Home & Garden" },
  { value: "books", label: "Books" },
  { value: "toys", label: "Toys & Games" },
];

export function ProductFilters({
  filters,
  onFiltersChange,
}: ProductFiltersProps) {
  const handlePriceChange = (value: number[]) => {
    onFiltersChange({
      ...filters,
      minPrice: value[0],
      maxPrice: value[1],
    });
  };

  const handleCategoryChange = (category: string) => {
    onFiltersChange({
      ...filters,
      category: filters.category === category ? "" : category,
    });
  };

  const handleRatingChange = (rating: string) => {
    onFiltersChange({
      ...filters,
      rating: parseInt(rating),
    });
  };

  const resetFilters = () => {
    onFiltersChange({
      category: "",
      minPrice: 0,
      maxPrice: 10000,
      rating: 0,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold mb-4">Filters</h3>
        <Button variant="outline" size="sm" onClick={resetFilters}>
          Reset Filters
        </Button>
      </div>

      <Separator />

      {/* Categories */}
      <div>
        <h4 className="font-medium mb-3">Categories</h4>
        <div className="space-y-2">
          {categories.map((category) => (
            <div key={category.value} className="flex items-center space-x-2">
              <Checkbox
                id={category.value}
                checked={filters.category === category.value}
                onCheckedChange={() => handleCategoryChange(category.value)}
              />
              <Label
                htmlFor={category.value}
                className="text-sm cursor-pointer"
              >
                {category.label}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Price Range */}
      <div>
        <h4 className="font-medium mb-3">Price Range</h4>
        <div className="space-y-4">
          <Slider
            min={0}
            max={10000}
            step={100}
            value={[filters.minPrice, filters.maxPrice]}
            onValueChange={handlePriceChange}
          />
          <div className="flex items-center justify-between text-sm">
            <span>${filters.minPrice}</span>
            <span>${filters.maxPrice}</span>
          </div>
        </div>
      </div>

      <Separator />

      {/* Rating */}
      <div>
        <h4 className="font-medium mb-3">Customer Rating</h4>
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
                  className="flex items-center cursor-pointer"
                >
                  <span className="mr-1">{rating}★</span>
                  <span className="text-sm text-muted-foreground">& above</span>
                </Label>
              </div>
            ))}
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="0" id="rating-all" />
              <Label htmlFor="rating-all" className="cursor-pointer">
                All ratings
              </Label>
            </div>
          </div>
        </RadioGroup>
      </div>
    </div>
  );
}
