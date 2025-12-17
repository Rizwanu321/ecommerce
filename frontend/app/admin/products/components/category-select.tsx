// frontend/app/admin/products/components/category-select.tsx
"use client";

import { useState, useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategorySelectProps {
  categories: any[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}

interface FlattenedCategory {
  id: string;
  name: string;
  level: number;
  fullPath: string;
  isActive: boolean;
}

export function CategorySelect({
  categories,
  value,
  onValueChange,
  placeholder = "Select category",
}: CategorySelectProps) {
  // FIXED: Improved flatten categories with complete recursive support
  const flattenCategories = (
    categories: any[],
    level: number = 0,
    parentPath: string = ""
  ): FlattenedCategory[] => {
    const flattened: FlattenedCategory[] = [];

    if (!categories || !Array.isArray(categories)) {
      return flattened;
    }

    categories.forEach((category) => {
      // Skip inactive or deleted categories
      if (!category.isActive || category.isDeleted) {
        return;
      }

      const currentPath = parentPath
        ? `${parentPath} → ${category.name}`
        : category.name;

      // Add main category
      flattened.push({
        id: category._id,
        name: category.name,
        level,
        fullPath: currentPath,
        isActive: category.isActive,
      });

      // Process subcategories recursively
      if (category.subcategories && category.subcategories.length > 0) {
        const processedSubcategories = flattenCategories(
          category.subcategories,
          level + 1,
          currentPath
        );
        flattened.push(...processedSubcategories);
      }

      // Also process children (for nested subcategories)
      if (category.children && category.children.length > 0) {
        const processedChildren = flattenCategories(
          category.children,
          level + 1,
          currentPath
        );
        flattened.push(...processedChildren);
      }
    });

    return flattened;
  };

  // Memoize flattened categories to avoid recalculation
  const flatCategories = useMemo(() => {
    if (!categories || categories.length === 0) return [];

    // Filter active categories at the top level
    const activeCategories = categories.filter(
      (cat) => cat.isActive && !cat.isDeleted
    );

    const result = flattenCategories(activeCategories);
    console.log("CategorySelect - Flattened categories:", result); // Debug log
    return result;
  }, [categories]);

  // Find the selected category and get its full path
  const getSelectedCategoryPath = () => {
    if (!value) return "";

    const selected = flatCategories.find((cat) => cat.id === value);
    return selected ? selected.fullPath : "";
  };

  const selectedPath = getSelectedCategoryPath();

  return (
    <Select onValueChange={onValueChange} value={value}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder}>
          {value && selectedPath ? (
            <div className="flex items-center gap-2">
              <Folder className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="truncate">{selectedPath}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-[300px] overflow-y-auto">
        {flatCategories.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No active categories found
          </div>
        ) : (
          flatCategories.map((category) => (
            <SelectItem
              key={category.id}
              value={category.id}
              className={cn(
                "flex items-center gap-2 cursor-pointer",
                category.level > 0 && "ml-4" // Simple indentation
              )}
            >
              <div className="flex items-center gap-2 w-full">
                {/* Indentation for nested levels */}
                {category.level > 0 && (
                  <div className="flex items-center">
                    {Array.from({ length: category.level }).map((_, i) => (
                      <div key={i} className="w-4 flex justify-center">
                        {i === category.level - 1 ? (
                          <ChevronRight className="h-3 w-3 text-muted-foreground" />
                        ) : (
                          <div className="w-px h-4 bg-border" />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Category icon */}
                {category.level === 0 ? (
                  <FolderOpen className="h-4 w-4 text-primary flex-shrink-0" />
                ) : (
                  <Folder className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                )}

                {/* Category name */}
                <span className="flex-1 truncate">{category.name}</span>

                {/* Level badge for better visual hierarchy */}
                {category.level > 0 && (
                  <Badge
                    variant="outline"
                    className="text-xs px-1.5 py-0.5 flex-shrink-0 ml-auto"
                  >
                    L{category.level + 1}
                  </Badge>
                )}
              </div>
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}
