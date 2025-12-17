// frontend/app/admin/products/components/VariantManager.tsx

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { AlertCircle, Trash2, Plus } from "lucide-react";
import { useVariantAttributes } from "@/hooks/use-variant-attributes";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";
import { useVariantConfiguration } from "@/hooks/use-variant-configuration";
import { VariantAttributeSelector } from "./VariantAttributeSelector";
import { ManualVariantRow } from "./ManualVariantRow";
import { ProductFieldSettings } from "@/types/product.types";

interface VariantManagerProps {
  productId?: string;
  product?: any;
  basePrice: number;
  comparePrice?: number;
  baseSku: string;
  variants: any[];
  onChange: (variants: any[], attributes: string[]) => void;
  showStockField?: boolean;
  showSkuField?: boolean;
  showPriceField?: boolean;
  showComparePriceField?: boolean;
  isEditMode?: boolean;
  selectedVariantFields?: ProductFieldSettings[]; // Product-specific variant fields
}

export function VariantManager({
  productId,
  product,
  basePrice,
  comparePrice = 0,
  baseSku,
  variants,
  onChange,
  showStockField = true,
  showSkuField = true,
  showPriceField = true,
  showComparePriceField = false,
  isEditMode = !!productId,
  selectedVariantFields = [], // Product-specific variant fields
}: VariantManagerProps) {
  // ALL HOOKS MUST BE DECLARED BEFORE ANY CONDITIONAL RETURNS
  const { data: attributesData } = useVariantAttributes();
  const { data: variantConfig } = useVariantConfiguration();

  console.log("VariantManager - selectedVariantFields:", selectedVariantFields);

  const [selectedAttributes, setSelectedAttributes] = useState<string[]>([]);
  const [variantList, setVariantList] = useState<any[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showManualAdd, setShowManualAdd] = useState(false);

  const generateVariantId = (attributes: { [key: string]: string }): string => {
    const sortedKeys = Object.keys(attributes).sort();
    const values = sortedKeys
      .map((key) => `${key}:${attributes[key]}`)
      .join("|");
    return btoa(values).replace(/[^a-zA-Z0-9]/g, "");
  };

  const getAttributeLabel = (key: string, value: string): string => {
    if (!filteredAttributes || filteredAttributes.length === 0) {
      return value || "";
    }

    const attr = filteredAttributes.find((a: any) => a.attributeKey === key);
    if (!attr || !attr.options) {
      return value || "";
    }

    const option = attr.options.find((o: any) => o.value === value);
    return option?.label || value || "";
  };

  const getAttributeColor = (key: string, value: string): string | null => {
    if (
      key !== "color" ||
      !filteredAttributes ||
      filteredAttributes.length === 0
    ) {
      return null;
    }

    const attr = filteredAttributes.find((a: any) => a.attributeKey === key);
    if (!attr || !attr.options) {
      return null;
    }

    const option = attr.options.find((o: any) => o.value === value);
    return option?.colorValue || null;
  };

  // Use useMemo to prevent recalculation on every render
  const filteredAttributes = useMemo(() => {
    console.log(
      "filteredAttributes calculation - attributesData:",
      attributesData
    );
    if (!attributesData) {
      console.log("No attributesData available");
      return [];
    }

    // PRIORITY 1: Use selectedVariantFields if provided (from Customize Fields dialog)
    if (selectedVariantFields && selectedVariantFields.length > 0) {
      const selectedVariantKeys = selectedVariantFields.map(
        (f: any) => f.fieldKey
      );
      console.log("Filtering by selectedVariantFields:", selectedVariantKeys);
      console.log(
        "Available attributes:",
        attributesData.map((a: any) => a.attributeKey)
      );

      const filtered = attributesData.filter((attr: any) =>
        selectedVariantKeys.includes(attr.attributeKey)
      );
      console.log(
        "Filtered attributes:",
        filtered.map((a: any) => a.attributeKey)
      );
      console.log("Filtered attributes full:", filtered);
      return filtered;
    }

    // PRIORITY 2: Use product's availableFieldsAtCreation (for edit mode)
    if (isEditMode && product?.availableFieldsAtCreation) {
      const availableVariantKeys = product.availableFieldsAtCreation
        .filter((field: any) =>
          ["size", "color", "varient", "weight", "volume"].includes(
            field.fieldKey
          )
        )
        .map((field: any) => field.fieldKey);

      if (availableVariantKeys.length > 0) {
        const filtered = attributesData.filter((attr: any) =>
          availableVariantKeys.includes(attr.attributeKey)
        );
        return filtered;
      }
    }

    // PRIORITY 3: Fallback to all available attributes (global settings)
    return attributesData;
  }, [
    attributesData,
    isEditMode,
    product?.availableFieldsAtCreation,
    selectedVariantFields,
  ]);

  // Calculate all possible variant combinations
  const allPossibleVariants = useMemo(() => {
    if (selectedAttributes.length === 0 || filteredAttributes.length === 0) {
      return [];
    }

    const attributes = selectedAttributes.map((key: string) => {
      const attr = filteredAttributes.find((a: any) => a.attributeKey === key);
      return {
        key,
        options: attr?.options.filter((o: any) => o.isActive) || [],
      };
    });

    const combinations: any[] = [];

    const generateCombos = (index: number, current: Record<string, string>) => {
      if (index === attributes.length) {
        combinations.push({ ...current });
        return;
      }

      const attr = attributes[index];
      attr.options.forEach((option: any) => {
        generateCombos(index + 1, {
          ...current,
          [attr.key]: option.value,
        });
      });
    };

    generateCombos(0, {});

    return combinations.map((attributes) => {
      const variantId = generateVariantId(attributes);
      const skuSuffix = Object.entries(attributes)
        .map(([key, value]) => `${key.charAt(0).toUpperCase()}${value}`)
        .join("-");

      return {
        variantId,
        attributes,
        suggestedSku: `${baseSku}-${skuSuffix}`,
      };
    });
  }, [selectedAttributes, filteredAttributes, baseSku]);

  // Calculate missing variants (not in current list)
  const missingVariants = useMemo(() => {
    return allPossibleVariants.filter((possibleVariant) => {
      return !variantList.some(
        (v) => v.variantId === possibleVariant.variantId
      );
    });
  }, [allPossibleVariants, variantList]);

  // Initialize variants
  useEffect(() => {
    if (!isInitialized && filteredAttributes.length > 0) {
      if (variants && variants.length > 0) {
        const fixedVariants = variants.map((variant: any) => {
          if (
            variant.attributes &&
            Object.keys(variant.attributes).length > 1
          ) {
            return variant;
          }
          // ... existing variant fixing logic
          return variant;
        });
        setVariantList(fixedVariants);
      }

      if (isEditMode && product?.availableFieldsAtCreation) {
        const availableVariantKeys = product.availableFieldsAtCreation
          .filter((field: any) =>
            ["size", "color", "varient", "weight", "volume"].includes(
              field.fieldKey
            )
          )
          .map((field: any) => field.fieldKey);

        const validKeys = availableVariantKeys.filter((key: string) =>
          filteredAttributes.some((attr: any) => attr.attributeKey === key)
        );

        setSelectedAttributes(validKeys);
      }

      setIsInitialized(true);
    }
  }, [variants, filteredAttributes.length, isInitialized, isEditMode, product]);

  // Auto-select variant attributes when selectedVariantFields changes (for add mode)
  useEffect(() => {
    if (
      !isEditMode &&
      selectedVariantFields &&
      selectedVariantFields.length > 0 &&
      filteredAttributes.length > 0 &&
      !isInitialized
    ) {
      const variantKeys = selectedVariantFields.map((f: any) => f.fieldKey);
      const availableKeys = filteredAttributes.map((a: any) => a.attributeKey);
      const validKeys = variantKeys.filter((key) =>
        availableKeys.includes(key)
      );

      console.log("Auto-selecting variant attributes:", validKeys);
      if (validKeys.length > 0 && selectedAttributes.length === 0) {
        setSelectedAttributes(validKeys);
      }
    }
  }, [
    isEditMode,
    selectedVariantFields,
    filteredAttributes.length,
    selectedAttributes.length,
    isInitialized,
  ]);

  const generateVariantCombinations = useCallback(() => {
    if (selectedAttributes.length === 0) return;

    const newVariants = allPossibleVariants.map((possibleVariant) => {
      const existingVariant = variantList.find(
        (v) => v.variantId === possibleVariant.variantId
      );

      if (existingVariant) {
        return existingVariant;
      }

      return {
        variantId: possibleVariant.variantId,
        attributes: possibleVariant.attributes,
        sku: showSkuField ? possibleVariant.suggestedSku : "",
        stock: showStockField ? 0 : undefined,
        price: showPriceField ? basePrice : undefined,
        comparePrice: showComparePriceField ? comparePrice : undefined,
        isActive: true,
      };
    });

    setVariantList(newVariants);
    onChange(newVariants, selectedAttributes);
    setShowManualAdd(false);
  }, [
    selectedAttributes,
    allPossibleVariants,
    variantList,
    showSkuField,
    showStockField,
    showPriceField,
    showComparePriceField,
    basePrice,
    comparePrice,
    onChange,
  ]);

  const updateVariant = useCallback(
    (index: number, field: string, value: any) => {
      const updated = [...variantList];
      updated[index] = { ...updated[index], [field]: value };
      setVariantList(updated);
      setTimeout(() => {
        onChange(updated, selectedAttributes);
      }, 0);
    },
    [variantList, selectedAttributes, onChange]
  );

  const deleteVariant = useCallback(
    (index: number) => {
      const updated = variantList.filter((_, i) => i !== index);
      setVariantList(updated);
      setTimeout(() => {
        onChange(updated, selectedAttributes);
      }, 0);
      // Show manual add button if there are missing variants after deletion
      if (updated.length < allPossibleVariants.length) {
        setShowManualAdd(true);
      }
    },
    [variantList, selectedAttributes, onChange, allPossibleVariants.length]
  );

  const addManualVariant = useCallback(
    (variantData: any) => {
      const newVariant = {
        ...variantData,
        // Only set defaults if values are not provided
        stock:
          variantData.stock !== undefined
            ? variantData.stock
            : showStockField
            ? 0
            : undefined,
        price:
          variantData.price !== undefined
            ? variantData.price
            : showPriceField
            ? basePrice
            : undefined,
        comparePrice:
          variantData.comparePrice !== undefined
            ? variantData.comparePrice
            : showComparePriceField
            ? comparePrice
            : undefined,
        isActive:
          variantData.isActive !== undefined ? variantData.isActive : true,
      };

      const updated = [...variantList, newVariant];
      setVariantList(updated);
      setTimeout(() => {
        onChange(updated, selectedAttributes);
      }, 0);
    },
    [
      variantList,
      selectedAttributes,
      onChange,
      showStockField,
      showPriceField,
      showComparePriceField,
      basePrice,
      comparePrice,
    ]
  );

  // Conditional returns after all hooks
  if (!variantConfig?.canUseVariants) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <p className="font-semibold">Variants are not available</p>
          <p className="text-sm mt-1">{variantConfig?.reason}</p>
        </AlertDescription>
      </Alert>
    );
  }

  if (!filteredAttributes || filteredAttributes.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        Loading variant attributes...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Configuration Info */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-1 text-sm">
            <p className="font-medium">Variant Configuration:</p>
            <div className="flex flex-wrap gap-2 mt-1">
              {showPriceField && (
                <Badge variant="outline">Price per variant</Badge>
              )}
              {showComparePriceField && (
                <Badge variant="outline">Compare price per variant</Badge>
              )}
              {showStockField && (
                <Badge variant="outline">Stock tracking</Badge>
              )}
              {showSkuField && <Badge variant="outline">SKU required</Badge>}
            </div>
          </div>
        </AlertDescription>
      </Alert>

      {/* Attribute Selection */}
      {/* Attribute Selection */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Select Variant Attributes</h3>
        <VariantAttributeSelector
          attributes={filteredAttributes}
          selectedAttributes={selectedAttributes}
          onSelectionChange={setSelectedAttributes}
        />
        {selectedAttributes.length > 0 && (
          <div className="flex gap-2">
            {!isEditMode ? (
              // Show "Generate All Variants" button only in add mode
              <Button
                type="button"
                onClick={generateVariantCombinations}
                className="flex-1"
              >
                Generate All Variants ({allPossibleVariants.length}{" "}
                combinations)
              </Button>
            ) : (
              // In edit mode, show only "Add Missing" button if there are missing variants
              missingVariants.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowManualAdd(true)}
                  className="flex-1"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Missing Variants ({missingVariants.length})
                </Button>
              )
            )}

            {/* Show secondary "Add Missing" button in add mode when variants exist */}
            {!isEditMode &&
              variantList.length > 0 &&
              missingVariants.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowManualAdd(true)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Missing ({missingVariants.length})
                </Button>
              )}
          </div>
        )}
      </div>

      {/* Variants Table */}
      {variantList.length > 0 && (
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Variant</TableHead>
                  {showSkuField && <TableHead>SKU *</TableHead>}
                  {showStockField && <TableHead>Stock *</TableHead>}
                  {showPriceField && <TableHead>Price</TableHead>}
                  {showComparePriceField && (
                    <TableHead>Compare Price</TableHead>
                  )}
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {variantList.map((variant, index) => (
                  <TableRow key={variant.variantId}>
                    <TableCell>
                      <div className="flex gap-2 flex-wrap">
                        {variant.attributes &&
                        Object.keys(variant.attributes).length > 0 ? (
                          Object.entries(variant.attributes).map(
                            ([key, value]: [string, any]) => {
                              const attributeInfo = filteredAttributes.find(
                                (attr: any) => attr.attributeKey === key
                              );
                              const attributeLabel =
                                attributeInfo?.attributeName || key;
                              const displayLabel = getAttributeLabel(
                                key,
                                value
                              );
                              const color = getAttributeColor(key, value);

                              return (
                                <div
                                  key={key}
                                  className="flex items-center gap-1"
                                >
                                  <span className="text-sm text-muted-foreground">
                                    {attributeLabel}:
                                  </span>
                                  {key === "color" && color ? (
                                    <div className="flex items-center gap-1">
                                      <div
                                        className="w-4 h-4 rounded-full border"
                                        style={{
                                          backgroundColor: color,
                                          borderColor:
                                            color === "#FFFFFF"
                                              ? "#e5e5e5"
                                              : "transparent",
                                        }}
                                      />
                                      <span className="font-medium">
                                        {displayLabel}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="font-medium">
                                      {displayLabel}
                                    </span>
                                  )}
                                </div>
                              );
                            }
                          )
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            No attributes
                          </span>
                        )}
                      </div>
                    </TableCell>
                    {showSkuField && (
                      <TableCell>
                        <Input
                          value={variant.sku || ""}
                          onChange={(e) =>
                            updateVariant(index, "sku", e.target.value)
                          }
                          className="w-32"
                          placeholder="Required"
                        />
                      </TableCell>
                    )}
                    {showStockField && (
                      <TableCell>
                        <Input
                          type="number"
                          value={variant.stock || 0}
                          onChange={(e) =>
                            updateVariant(
                              index,
                              "stock",
                              parseInt(e.target.value) || 0
                            )
                          }
                          className="w-20"
                          placeholder="0"
                          min="0"
                        />
                      </TableCell>
                    )}
                    {showPriceField && (
                      <TableCell>
                        <Input
                          type="number"
                          value={
                            variant.price !== undefined
                              ? variant.price
                              : basePrice
                          }
                          onChange={(e) =>
                            updateVariant(
                              index,
                              "price",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-24"
                          min="0"
                          step="0.01"
                        />
                      </TableCell>
                    )}
                    {showComparePriceField && (
                      <TableCell>
                        <Input
                          type="number"
                          value={
                            variant.comparePrice !== undefined
                              ? variant.comparePrice
                              : ""
                          }
                          onChange={(e) => {
                            const value = e.target.value;
                            updateVariant(
                              index,
                              "comparePrice",
                              value === "" ? 0 : parseFloat(value)
                            );
                          }}
                          className="w-24"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                        />
                      </TableCell>
                    )}
                    <TableCell>
                      <Switch
                        checked={variant.isActive}
                        onCheckedChange={(checked) =>
                          updateVariant(index, "isActive", checked)
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteVariant(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}

                {/* Manual variant add row */}
                {showManualAdd && missingVariants.length > 0 && (
                  <ManualVariantRow
                    missingVariants={missingVariants}
                    filteredAttributes={filteredAttributes}
                    showSkuField={showSkuField}
                    showStockField={showStockField}
                    showPriceField={showPriceField}
                    showComparePriceField={showComparePriceField}
                    basePrice={basePrice}
                    comparePrice={comparePrice}
                    onAdd={addManualVariant}
                    onCancel={() => setShowManualAdd(false)}
                    getAttributeLabel={getAttributeLabel}
                    getAttributeColor={getAttributeColor}
                  />
                )}
              </TableBody>
            </Table>
          </div>

          {/* Add variant button when not all combinations exist */}
          {!showManualAdd &&
            variantList.length < allPossibleVariants.length && (
              <div className="p-4 border-t bg-muted/50">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowManualAdd(true)}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Variant ({missingVariants.length} missing)
                </Button>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
