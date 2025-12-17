// frontend/app/admin/products/components/ProductFormWithVariantsTab.tsx

import { useState, useEffect, useCallback } from "react";
import { VariantManager } from "./VariantManager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";
import { ProductFieldSettings } from "@/types/product.types";

interface ProductFormWithVariantsTabProps {
  form: any;
  variants: any[];
  variantAttributes: string[];
  onVariantsChange: (variants: any[]) => void;
  onAttributesChange: (attributes: string[]) => void;
  showPriceField?: boolean;
  showStockField?: boolean;
  showSkuField?: boolean;
  showComparePriceField?: boolean;
  existingProduct?: any;
  isEditMode?: boolean;
  selectedVariantFields?: ProductFieldSettings[]; // Product-specific variant fields
}

export function ProductFormWithVariantsTab({
  form,
  variants,
  variantAttributes,
  onVariantsChange,
  onAttributesChange,
  showPriceField = true,
  showStockField = true,
  showSkuField = true,
  showComparePriceField = false,
  existingProduct,
  isEditMode = false,
  selectedVariantFields = [], // Product-specific variant fields
}: ProductFormWithVariantsTabProps) {
  const handleVariantChange = useCallback(
    (newVariants: any[], attributes: string[]) => {
      // Use setTimeout to defer state updates
      setTimeout(() => {
        onVariantsChange(newVariants);
        onAttributesChange(attributes);
      }, 0);
    },
    [onVariantsChange, onAttributesChange]
  );

  const name = form.watch("name") || "";
  const category = form.watch("category");

  // Use existingProduct to show additional info if needed
  const images = form.watch("images") || [];
  const hasExistingImages =
    existingProduct?.customFields?.find((f: any) => f.fieldKey === "images")
      ?.value?.length > 0;

  return (
    <div className="space-y-6">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-1">
            <p className="font-medium">
              {isEditMode ? "Update" : "Configure"} Product Variants
            </p>
            <p className="text-sm">
              Set up variations based on attributes like size, color, or other
              options.
              {showStockField &&
                " Each variant will have its own stock quantity."}
              {showSkuField && " Each variant will have its own SKU."}
            </p>
            {!isEditMode && (
              <p className="text-sm text-muted-foreground mt-2">
                Make sure you've filled in the basic information (category,
                name, images) in the Basic Information tab first.
              </p>
            )}
          </div>
        </AlertDescription>
      </Alert>

      {/* Show current basic info status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Basic Information Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Category:</span>
              <span className={category ? "text-green-600" : "text-red-600"}>
                {category ? "Selected ✓" : "Not selected ✗"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Product Name:</span>
              <span className={name ? "text-green-600" : "text-red-600"}>
                {name ? `${name} ✓` : "Not entered ✗"}
              </span>
            </div>
            {!isEditMode && (
              <div className="flex justify-between">
                <span>Images:</span>
                <span
                  className={
                    images.length > 0 || hasExistingImages
                      ? "text-green-600"
                      : "text-red-600"
                  }
                >
                  {images.length > 0 || hasExistingImages
                    ? `${images.length || "Existing"} images ✓`
                    : "No images ✗"}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Base Price and Compare Price */}
      {(showPriceField || showComparePriceField) && (
        <Card>
          <CardHeader>
            <CardTitle>Pricing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {showPriceField && (
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base Price *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                    <p className="text-xs text-muted-foreground">
                      This price will be used as the default for all variants
                    </p>
                  </FormItem>
                )}
              />
            )}

            {showComparePriceField && (
              <FormField
                control={form.control}
                name="compareprice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Compare at Price (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                    <p className="text-xs text-muted-foreground">
                      Original price for showing discounts
                    </p>
                  </FormItem>
                )}
              />
            )}
          </CardContent>
        </Card>
      )}

      {/* Variant Management */}
      <Card>
        <CardHeader>
          <CardTitle>Product Variants</CardTitle>
        </CardHeader>
        <CardContent>
          <VariantManager
            productId={existingProduct?._id}
            product={existingProduct}
            basePrice={form.watch("price") || 0}
            comparePrice={form.watch("compareprice") || 0}
            baseSku={name ? name.substring(0, 3).toUpperCase() : "VAR"}
            variants={variants}
            onChange={handleVariantChange}
            showStockField={showStockField}
            showSkuField={showSkuField}
            showPriceField={showPriceField}
            showComparePriceField={showComparePriceField}
            selectedVariantFields={selectedVariantFields}
          />
        </CardContent>
      </Card>
    </div>
  );
}
