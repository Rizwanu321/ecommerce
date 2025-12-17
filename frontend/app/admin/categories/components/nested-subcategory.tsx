"use client";

import React, { useState } from "react";
import {
  useFieldArray,
  Control,
  UseFormWatch,
  FieldPath,
  FieldArray,
  ArrayPath,
} from "react-hook-form";
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { CategoryFormSchema } from "@/schemas/category.schema";

interface NestedSubcategoryProps {
  control: Control<CategoryFormSchema>;
  watch: UseFormWatch<CategoryFormSchema>;
  basePath: ArrayPath<CategoryFormSchema>;
  level?: number;
  disabled?: boolean;
  onImageChange?: (index: number, file: File | null, path: string) => void;
  imagePreview?: { [key: string]: string };
}

interface SubcategoryItem {
  _id?: string;
  name: string;
  description?: string;
  image?: string;
  children?: SubcategoryItem[];
  isActive?: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
  level?: number;
  path?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export function NestedSubcategory({
  control,
  watch,
  basePath,
  level = 1,
  disabled = false,
  onImageChange,
  imagePreview = {},
}: NestedSubcategoryProps) {
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const { fields, append, remove } = useFieldArray({
    control,
    name: basePath,
  });

  // Watch all form values to get nested data
  const allFormValues = watch();

  // Extract subcategories from the nested path
  const getNestedValue = (obj: any, path: string): SubcategoryItem[] => {
    const keys = path.split(".");
    let current = obj;

    for (const key of keys) {
      if (current && typeof current === "object" && key in current) {
        current = current[key];
      } else {
        return [];
      }
    }

    return Array.isArray(current) ? current : [];
  };

  const watchedSubcategories = getNestedValue(allFormValues, basePath);

  const toggleExpanded = (index: number) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedItems(newExpanded);
  };

  const addSubcategory = () => {
    const newSubcategory: SubcategoryItem = {
      name: "",
      description: "",
      children: [],
      isActive: true,
      isDeleted: false,
      level: level,
      path: [],
    };
    append(
      newSubcategory as FieldArray<
        CategoryFormSchema,
        ArrayPath<CategoryFormSchema>
      >
    );
  };

  const handleImageChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0] || null;
    const imagePath = `${String(basePath)}.${index}`;
    onImageChange?.(index, file, imagePath);
  };

  const removeImage = (index: number) => {
    const imagePath = `${String(basePath)}.${index}`;
    onImageChange?.(index, null, imagePath);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">
          {level === 1 ? "Subcategories" : `Level ${level} Categories`}
        </h4>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addSubcategory}
          disabled={disabled}
          className="text-xs"
        >
          <Plus className="mr-1 h-3 w-3" />
          Add {level === 1 ? "Subcategory" : "Child"}
        </Button>
      </div>

      {fields.length > 0 && (
        <div className="space-y-3">
          {fields.map((field, index) => {
            const isExpanded = expandedItems.has(index);
            const currentSubcat = watchedSubcategories[index];
            const hasChildren =
              currentSubcat?.children && currentSubcat.children.length > 0;
            const imagePath = `${String(basePath)}.${index}`;
            const currentImagePreview = imagePreview[imagePath];

            return (
              <Card
                key={field.id}
                className={`p-3 ${
                  level > 1 ? "ml-4 border-l-2 border-muted" : ""
                }`}
              >
                <div className="space-y-3">
                  {/* Header with expand/collapse */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {hasChildren && level < 3 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => toggleExpanded(index)}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                        </Button>
                      )}
                      <Badge variant="outline" className="text-xs">
                        Level {level}
                      </Badge>
                      {currentSubcat?.isActive !== undefined && (
                        <Badge
                          variant={
                            currentSubcat.isActive ? "default" : "secondary"
                          }
                          className="text-xs"
                        >
                          {currentSubcat.isActive ? "Active" : "Inactive"}
                        </Badge>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => remove(index)}
                      disabled={disabled}
                      className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Form Fields */}
                  <div className="grid grid-cols-1 gap-3">
                    {/* Name and Description */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <FormField
                        control={control}
                        name={
                          `${basePath}.${index}.name` as FieldPath<CategoryFormSchema>
                        }
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder={`${
                                  level === 1 ? "Subcategory" : "Category"
                                } name`}
                                {...field}
                                disabled={disabled}
                                className="text-sm"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={control}
                        name={
                          `${basePath}.${index}.description` as FieldPath<CategoryFormSchema>
                        }
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="Description (optional)"
                                {...field}
                                disabled={disabled}
                                className="text-sm"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Image Upload */}
                    <div className="flex items-center gap-3">
                      {currentImagePreview ? (
                        <div className="relative">
                          <Image
                            src={currentImagePreview}
                            alt="Preview"
                            width={60}
                            height={60}
                            className="rounded-md object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute -top-1 -right-1 p-0.5 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
                            disabled={disabled}
                          >
                            <X className="h-2 w-2" />
                          </button>
                        </div>
                      ) : (
                        <label className="cursor-pointer">
                          <div className="flex items-center justify-center w-[60px] h-[60px] border-2 border-dashed border-muted-foreground/25 rounded-md hover:border-muted-foreground/50 transition-colors">
                            <Upload className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <input
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => handleImageChange(index, e)}
                            disabled={disabled}
                          />
                        </label>
                      )}
                      <span className="text-xs text-muted-foreground">
                        Optional image
                      </span>
                    </div>
                  </div>

                  {/* Nested Children - Only show if expanded and level < 3 */}
                  {isExpanded && level < 3 && (
                    <div className="mt-4 pt-3 border-t">
                      <NestedSubcategory
                        control={control}
                        watch={watch}
                        basePath={
                          `${basePath}.${index}.children` as ArrayPath<CategoryFormSchema>
                        }
                        level={level + 1}
                        disabled={disabled}
                        onImageChange={onImageChange}
                        imagePreview={imagePreview}
                      />
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {fields.length === 0 && (
        <div className="text-center py-6 text-sm text-muted-foreground border-2 border-dashed border-muted-foreground/20 rounded-lg">
          No {level === 1 ? "subcategories" : "child categories"} added yet.
          <br />
          Click "Add {level === 1 ? "Subcategory" : "Child"}" to get started.
        </div>
      )}
    </div>
  );
}
