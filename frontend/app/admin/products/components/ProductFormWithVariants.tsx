// frontend/app/admin/products/components/ProductFormWithVariants.tsx
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { VariantManager } from "./VariantManager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useCreateProduct, useUpdateProduct } from "@/hooks/use-products";
import { useCategories } from "@/hooks/use-categories";
import { toast } from "sonner";
import { Loader2, Info, AlertCircle } from "lucide-react";

interface ProductFormWithVariantsProps {
  productId?: string;
  existingProduct?: any;
  onSuccess?: () => void;
  showPriceField?: boolean;
  showStockField?: boolean;
  showSkuField?: boolean;
  showComparePriceField?: boolean;
  sharedCategory?: string;
  sharedName?: string;
  sharedImages?: any[];
  isEditMode?: boolean;
  open?: boolean; // Make sure this is not commented out
}

export function ProductFormWithVariants({
  productId,
  existingProduct,
  onSuccess,
  showPriceField = true,
  showStockField = true,
  showSkuField = true,
  showComparePriceField = false,
  sharedCategory,
  sharedName,
  sharedImages,
  isEditMode = false,
  open = false,
}: ProductFormWithVariantsProps) {
  const [variants, setVariants] = useState<any[]>([]);
  const [variantAttributes, setVariantAttributes] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [category, setCategory] = useState(sharedCategory || "");
  const [name, setName] = useState(sharedName || "");
  const [images, setImages] = useState<any[]>(sharedImages || []);

  const { data: categoriesData } = useCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  // Helper to get field value
  const getFieldValue = (fieldKey: string) => {
    if (!existingProduct) return null;
    const field = existingProduct.customFields?.find(
      (f: any) => f.fieldKey === fieldKey
    );
    return field?.value;
  };

  const variantSchema = z.object({
    basePrice: showPriceField
      ? z.number().min(0, "Price must be positive")
      : z.number().optional(),
    comparePrice: showComparePriceField
      ? z.number().min(0, "Compare price must be positive").optional()
      : z.number().optional(),
    variants: z.array(z.any()).min(1, "At least one variant is required"),
  });

  const form = useForm({
    resolver: zodResolver(variantSchema),
    defaultValues: {
      basePrice: 0,
      comparePrice: 0,
      variants: [],
    },
  });

  // Load existing variants if in edit mode
  useEffect(() => {
    if (isEditMode && existingProduct && open) {
      console.log("Loading existing product for variants:", existingProduct);

      // Declare fixedVariants outside the if block
      let fixedVariants: any[] = [];

      // Load existing variants and fix attributes
      if (existingProduct.hasVariants && existingProduct.variants) {
        // Fix variant attributes if they're stored incorrectly
        let fixedVariantAttributes = existingProduct.variantAttributes || [];

        // Handle double-stringified arrays
        if (
          Array.isArray(fixedVariantAttributes) &&
          fixedVariantAttributes.length > 0
        ) {
          if (typeof fixedVariantAttributes[0] === "string") {
            try {
              fixedVariantAttributes = JSON.parse(fixedVariantAttributes[0]);
            } catch (e) {
              console.error("Error parsing variant attributes:", e);
            }
          }
        }

        console.log("Fixed variant attributes:", fixedVariantAttributes);
        setVariantAttributes(fixedVariantAttributes);

        // Fix variants - reconstruct attributes from variantId if missing
        fixedVariants = existingProduct.variants.map((variant: any) => {
          const newVariant = { ...variant };

          // If attributes are empty, try to reconstruct from variantId
          if (
            !newVariant.attributes ||
            Object.keys(newVariant.attributes).length === 0
          ) {
            // Decode base64 variantId to get attributes
            try {
              const decoded = atob(variant.variantId);
              const attributePairs = decoded.split("|");
              const attributes: any = {};

              attributePairs.forEach((pair: string) => {
                const [key, value] = pair.split(":");
                if (key && value) {
                  attributes[key] = value;
                }
              });

              newVariant.attributes = attributes;
            } catch (e) {
              console.error("Error decoding variantId:", e);
            }
          }

          return newVariant;
        });

        console.log("Fixed variants:", fixedVariants);
        setVariants(fixedVariants);
      } else {
        // If no variants, use empty array
        fixedVariants = [];
      }

      // Get price from customFields or first variant
      let existingPrice = getFieldValue("price") || 0;
      let existingComparePrice = getFieldValue("compareprice") || 0;

      // Debug logging
      console.log("Price from customFields:", existingPrice);
      console.log("Compare price from customFields:", existingComparePrice);

      // If prices not in customFields, check variants
      if (existingProduct.variants && existingProduct.variants.length > 0) {
        // If price is 0 or not found, try to get from variants
        if (!existingPrice || existingPrice === 0) {
          const firstActiveVariant = existingProduct.variants.find(
            (v: any) => v.isActive && v.price > 0
          );
          existingPrice =
            firstActiveVariant?.price ||
            existingProduct.variants[0]?.price ||
            0;
        }

        // If compare price is 0 or not found, try to get from variants
        if (!existingComparePrice || existingComparePrice === 0) {
          // Look for any variant with a compare price
          const variantWithComparePrice = existingProduct.variants.find(
            (v: any) => v.comparePrice && v.comparePrice > 0
          );

          if (variantWithComparePrice) {
            existingComparePrice = variantWithComparePrice.comparePrice;
            console.log(
              "Found compare price in variant:",
              variantWithComparePrice
            );
          } else {
            // If no variant has compare price, use the first variant's compare price
            existingComparePrice =
              existingProduct.variants[0]?.comparePrice || 0;
          }
        }
      }

      console.log("Setting form values:", {
        basePrice: existingPrice || 0,
        comparePrice: existingComparePrice || 0,
        variants: fixedVariants || [],
      });

      // Update form with existing values
      form.reset({
        basePrice: existingPrice || 0,
        comparePrice: existingComparePrice || 0,
        variants: fixedVariants || [],
      });
    }
  }, [isEditMode, existingProduct, open, form]);

  // Update state when shared data changes
  useEffect(() => {
    if (sharedCategory) setCategory(sharedCategory);
    if (sharedName) setName(sharedName);
    if (sharedImages) setImages(sharedImages);
  }, [sharedCategory, sharedName, sharedImages]);

  const handleVariantChange = (newVariants: any[], attributes: string[]) => {
    setVariants(newVariants);
    setVariantAttributes(attributes);
    form.setValue("variants", newVariants as any);
  };

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      // Validate required data
      if (!category) {
        toast.error("Please select a category in the Basic Information tab");
        setIsSubmitting(false);
        return;
      }

      if (!name) {
        toast.error("Please enter product name in the Basic Information tab");
        setIsSubmitting(false);
        return;
      }

      if (!isEditMode && images.length === 0) {
        toast.error("Please add images in the Basic Information tab");
        setIsSubmitting(false);
        return;
      }

      if (variants.length === 0) {
        toast.error("Please generate variants first");
        setIsSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append("category", category);

      const fields: any = {
        name: name,
      };

      // Add base price if shown in this tab
      if (showPriceField && data.basePrice !== undefined) {
        fields.price = data.basePrice;
      }

      // Add compare price if shown in this tab
      if (showComparePriceField && data.comparePrice !== undefined) {
        fields.compareprice = data.comparePrice;
      }

      formData.append("fields", JSON.stringify(fields));

      // Handle images for both create and edit
      if (isEditMode) {
        // For edit mode, existing images are already in the product
        // Only add new images if any
        const newImageFiles = images.filter((img) => img instanceof File);
        newImageFiles.forEach((image: File) => {
          formData.append("images", image);
        });
      } else {
        // For create mode, add all images
        images.forEach((image) => {
          if (image instanceof File) {
            formData.append("images", image);
          }
        });
      }

      formData.append("hasVariants", "true");
      formData.append("variantAttributes", JSON.stringify(variantAttributes));
      formData.append("variants", JSON.stringify(variants));

      if (isEditMode && productId) {
        await updateProduct.mutateAsync({
          id: productId,
          data: formData,
        });
        toast.success("Product variants updated successfully");
      } else {
        await createProduct.mutateAsync(formData);
        toast.success("Product with variants created successfully");
      }

      onSuccess?.();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message ||
          `Failed to ${isEditMode ? "update" : "create"} product`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories = categoriesData?.categories || [];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
              {!isEditMode && (
                <p className="text-sm text-muted-foreground mt-2">
                  Make sure you've filled in the basic information (category,
                  name, images) in the Basic Information tab first.
                </p>
              )}
            </div>
          </AlertDescription>
        </Alert>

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
                  name="basePrice"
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
                  name="comparePrice"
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
                        Original price for showing discounts (e.g., "Was $99.99,
                        Now $79.99")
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
              productId={productId}
              basePrice={form.watch("basePrice") || 0}
              comparePrice={form.watch("comparePrice") || 0}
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
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => onSuccess?.()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? "Update" : "Create"} Product with Variants
          </Button>
        </div>
      </form>
    </Form>
  );
}
