// frontend/app/admin/products/components/ProductFieldsSelector.tsx
"use client";

import { useState, useEffect } from "react";
import { ProductFieldSettings } from "@/types/product.types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Settings2, Check, X, Link } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  hasFieldDependency,
  getFieldDependency,
  canToggleField,
  applyDependencies,
} from "@/lib/field-dependencies";

interface ProductFieldsSelectorProps {
  allFields: ProductFieldSettings[];
  selectedFields: ProductFieldSettings[];
  onFieldsChange: (fields: ProductFieldSettings[]) => void;
  disabled?: boolean;
}

// Field category mapping - assigns each field to a category
const getFieldCategory = (fieldKey: string): string => {
  const categoryMap: { [key: string]: string } = {
    // Core Information
    name: "core",
    shortdescription: "core",
    description: "core",
    category: "core",
    
    // Pricing & Inventory
    price: "pricing",
    compareprice: "pricing",
    cost: "pricing",
    stock: "pricing",
    sku: "pricing",
    
    // Media
    images: "media",
    
    // Variants
    size: "variants",
    color: "variants",
    varient: "variants",
    weight: "variants",
    volume: "variants",
    
    // Product Details
    brand: "details",
    tags: "details",
    specifications: "details",
    material: "details",
    dimensions: "details",
    
    // SEO & Marketing
    metatitle: "seo",
    metadescription: "seo",
    metakeywords: "seo",
    slug: "seo",
  };
  
  return categoryMap[fieldKey] || "other";
};

const categoryInfo: { [key: string]: { title: string; order: number } } = {
  core: { title: "Core Information", order: 1 },
  pricing: { title: "Pricing & Inventory", order: 2 },
  media: { title: "Media", order: 3 },
  variants: { title: "Variants", order: 4 },
  details: { title: "Product Details", order: 5 },
  seo: { title: "SEO & Marketing", order: 6 },
  other: { title: "Other Fields", order: 7 },
};

export function ProductFieldsSelector({
  allFields,
  selectedFields,
  onFieldsChange,
  disabled = false,
}: ProductFieldsSelectorProps) {
  const [open, setOpen] = useState(false);
  const [tempSelectedFields, setTempSelectedFields] = useState<ProductFieldSettings[]>(
    selectedFields
  );
  
  // Update tempSelectedFields when selectedFields prop changes
  useEffect(() => {
    setTempSelectedFields(selectedFields);
  }, [selectedFields]);

  const isFieldSelected = (fieldKey: string) => {
    return tempSelectedFields.some((f) => f.fieldKey === fieldKey);
  };

  const toggleField = (field: ProductFieldSettings) => {
    if (field.isRequired) return; // Can't toggle required fields
    
    // Check if field can be manually toggled (not dependent on another field)
    const currentSelectedKeys = tempSelectedFields.map((f) => f.fieldKey);
    if (!canToggleField(field.fieldKey, currentSelectedKeys)) {
      return; // Field has dependencies and cannot be manually toggled
    }

    const isCurrentlySelected = isFieldSelected(field.fieldKey);
    
    // Apply dependencies when toggling
    const updatedKeys = applyDependencies(
      field.fieldKey,
      !isCurrentlySelected,
      currentSelectedKeys
    );
    
    // Update selection with dependency logic applied
    const updatedSelection = allFields.filter((f) =>
      updatedKeys.includes(f.fieldKey)
    );
    
    setTempSelectedFields(updatedSelection);
  };

  const handleApply = () => {
    onFieldsChange(tempSelectedFields);
    setOpen(false);
  };

  const handleCancel = () => {
    setTempSelectedFields(selectedFields);
    setOpen(false);
  };

  // Group all fields by category dynamically
  const groupedFields = allFields.reduce((acc, field) => {
    const category = getFieldCategory(field.fieldKey);
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(field);
    return acc;
  }, {} as { [key: string]: ProductFieldSettings[] });

  // Get sorted category IDs
  const sortedCategories = Object.keys(groupedFields).sort(
    (a, b) => (categoryInfo[a]?.order || 999) - (categoryInfo[b]?.order || 999)
  );

  const selectedCount = selectedFields.length;
  const totalCount = allFields.length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="gap-2"
        >
          <Settings2 className="h-4 w-4" />
          Customize Fields
          <Badge variant="secondary" className="ml-1">
            {selectedCount}/{totalCount}
          </Badge>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Customize Product Fields (This Product Only)
          </DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>Select which fields you want to use for <strong>this specific product</strong>.</p>
              <p className="text-xs mt-1">
                This is different from Settings → Product Fields which controls global defaults for all products.
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-6">
            {sortedCategories.map((categoryId) => {
              const categoryFields = groupedFields[categoryId];
              if (!categoryFields || categoryFields.length === 0) return null;

              const selectedInCategory = categoryFields.filter((f) =>
                isFieldSelected(f.fieldKey)
              ).length;
              
              const categoryTitle = categoryInfo[categoryId]?.title || "Other Fields";

              return (
                <div key={categoryId} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">
                      {categoryTitle}
                    </h3>
                    <Badge variant="outline" className="text-xs">
                      {selectedInCategory}/{categoryFields.length}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    {categoryFields.map((field) => {
                      const selected = isFieldSelected(field.fieldKey);
                      const isRequired = field.isRequired;
                      const currentSelectedKeys = tempSelectedFields.map((f) => f.fieldKey);
                      const dependency = getFieldDependency(field.fieldKey);
                      const hasDependency = hasFieldDependency(field.fieldKey);
                      const canToggle = canToggleField(field.fieldKey, currentSelectedKeys);
                      
                      // Check if dependency field is selected
                      const isDependencyMet = dependency
                        ? currentSelectedKeys.includes(dependency.dependsOn)
                        : true;

                      return (
                        <div
                          key={field._id}
                          className={cn(
                            "flex items-center justify-between p-3 rounded-lg border transition-colors",
                            selected
                              ? "bg-primary/5 border-primary/20"
                              : "bg-background border-border hover:border-primary/30",
                            hasDependency && !canToggle && "opacity-75"
                          )}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-medium text-sm">
                                {field.fieldName}
                              </p>
                              {isRequired && (
                                <Badge
                                  variant="destructive"
                                  className="text-xs h-5"
                                >
                                  Required
                                </Badge>
                              )}
                              {!field.isEnabled && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs h-5"
                                >
                                  Disabled in Settings
                                </Badge>
                              )}
                              {hasDependency && dependency && (
                                <Badge
                                  variant="outline"
                                  className="text-xs h-5 border-blue-300 text-blue-700 bg-blue-50"
                                >
                                  <Link className="h-3 w-3 mr-1" />
                                  {dependency.label}
                                </Badge>
                              )}
                            </div>
                            {field.helpText && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {field.helpText}
                              </p>
                            )}
                            {hasDependency && dependency && (
                              <p className="text-xs text-blue-600 mt-1">
                                This field is automatically controlled by "{dependency.dependsOn.toUpperCase()}" field
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 ml-4">
                            <Switch
                              checked={selected}
                              onCheckedChange={() => toggleField(field)}
                              disabled={isRequired || (hasDependency && !canToggle)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {categoryId !== sortedCategories[sortedCategories.length - 1] && (
                    <Separator />
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {tempSelectedFields.length} fields selected
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleApply}
            >
              <Check className="h-4 w-4 mr-2" />
              Apply Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

