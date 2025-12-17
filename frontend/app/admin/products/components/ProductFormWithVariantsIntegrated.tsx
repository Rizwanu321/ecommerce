// frontend/app/admin/products/components/ProductFormWithVariantsIntegrated.tsx

import { useState, useEffect } from "react";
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
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Info } from "lucide-react";

interface ProductFormWithVariantsIntegratedProps {
  form: any;
  images: File[];
  onSubmit: (data: any) => void;
  isSubmitting: boolean;
  showPriceField?: boolean;
  showStockField?: boolean;
  showSkuField?: boolean;
  showComparePriceField?: boolean;
}

export function ProductFormWithVariantsIntegrated({
  form,
  images,
  onSubmit,
  isSubmitting,
  showPriceField = true,
  showStockField = true,
  showSkuField = true,
  showComparePriceField = false,
}: ProductFormWithVariantsIntegratedProps) {
  const [variants, setVariants] = useState<any[]>([]);
  const [variantAttributes, setVariantAttributes] = useState<string[]>([]);

  const handleVariantChange = (newVariants: any[], attributes: string[]) => {
    setVariants(newVariants);
    setVariantAttributes(attributes);
  };

  const handleSubmitWithVariants = () => {
    // Get all form values
    const formValues = form.getValues();

    // Validate required fields
    if (!formValues.category) {
      form.setError("category", {
        type: "manual",
        message: "Please select a category in the Basic Information tab",
      });
      return;
    }

    if (!formValues.name) {
      form.setError("name", {
        type: "manual",
        message: "Please enter product name in the Basic Information tab",
      });
      return;
    }

    if (images.length === 0) {
      alert("Please add at least one image in the Basic Information tab");
      return;
    }

    if (variants.length === 0) {
      alert("Please generate variants first");
      return;
    }

    // Add variant data to form values
    const dataWithVariants = {
      ...formValues,
      hasVariants: true,
      variantAttributes: variantAttributes,
      variants: variants,
    };

    // Submit the combined data
    onSubmit(dataWithVariants);
  };

  // Watch form values
  const category = form.watch("category");
  const name = form.watch("name");
  const basePrice = form.watch("price") || 0;
  const comparePrice = form.watch("compareprice") || 0;

  return (
    <div className="space-y-6">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-1">
            <p className="font-medium">Configure Product Variants</p>
            <p className="text-sm">
              Set up variations based on attributes like size, color, or other
              options.
              {showStockField &&
                " Each variant will have its own stock quantity."}
              {showSkuField && " Each variant will have its own SKU."}
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Make sure you've filled in the basic information (category, name,
              images) in the Basic Information tab first.
            </p>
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
            <div className="flex justify-between">
              <span>Images:</span>
              <span
                className={
                  images.length > 0 ? "text-green-600" : "text-red-600"
                }
              >
                {images.length > 0
                  ? `${images.length} uploaded ✓`
                  : "No images ✗"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Base Price and Compare Price (if shown in this tab) */}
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
            basePrice={basePrice}
            comparePrice={comparePrice}
            baseSku={name ? name.substring(0, 3).toUpperCase() : "VAR"}
            variants={variants}
            onChange={handleVariantChange}
            showStockField={showStockField}
            showSkuField={showSkuField}
            showPriceField={showPriceField}
            showComparePriceField={showComparePriceField}
          />
        </CardContent>
      </Card>

      {/* Submit button */}
      <div className="flex justify-end gap-4 pt-4 border-t">
        <Button
          type="button"
          disabled={isSubmitting}
          onClick={handleSubmitWithVariants}
          className="min-w-[200px]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating...
            </>
          ) : (
            "Create Product with Variants"
          )}
        </Button>
      </div>
    </div>
  );
}
