// frontend/app/admin/products/components/edit-product-dialog.tsx

"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCategories } from "@/hooks/use-categories";
import { useProductFormConfiguration } from "@/hooks/use-product-form-configuration";
import { useUpdateProduct } from "@/hooks/use-products";
import { toast } from "sonner";
import { Loader2, AlertTriangle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductFormWithVariantsTab } from "./ProductFormWithVariantsTab";
import { BasicProductForm } from "./BasicProductForm";
import { ProductFieldSettings } from "@/types/product.types";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface EditProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: any;
  onSuccess?: () => void;
}

// Helper to get fields from availableFieldsAtCreation
const getProductSpecificFields = (
  product: any,
  allEnabledFields: ProductFieldSettings[]
): ProductFieldSettings[] => {
  if (
    !product.availableFieldsAtCreation ||
    product.availableFieldsAtCreation.length === 0
  ) {
    // Fallback for old products without availableFieldsAtCreation
    return allEnabledFields.filter((field) => {
      const hasData = product.customFields?.some(
        (cf: any) => cf.fieldKey === field.fieldKey
      );
      return hasData || field.isRequired;
    });
  }

  // Map availableFieldsAtCreation to full field definitions
  const availableKeys = new Set(
    product.availableFieldsAtCreation.map((f: any) => f.fieldKey)
  );

  return allEnabledFields.filter((field) => availableKeys.has(field.fieldKey));
};

export function EditProductDialog({
  open,
  onOpenChange,
  product,
  onSuccess,
}: EditProductDialogProps) {
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [productSpecificFields, setProductSpecificFields] = useState<
    ProductFieldSettings[]
  >([]);

  // Variant state
  const [variants, setVariants] = useState<any[]>([]);
  const [variantAttributes, setVariantAttributes] = useState<string[]>([]);

  const { data: categoriesData, isLoading: categoriesLoading } =
    useCategories();
  const formConfig = useProductFormConfiguration();
  const updateProduct = useUpdateProduct();

  // Early return if no product
  if (!product && open) {
    console.error("EditProductDialog: No product provided");
    return null;
  }

  // Helper function to recursively find category in nested structure
  const findCategoryInTree = (categories: any[], targetId: string): any => {
    if (!categories || !Array.isArray(categories)) return null;

    for (const category of categories) {
      if (category._id === targetId) {
        return category;
      }

      const subcategories = category.subcategories || category.children || [];
      if (subcategories.length > 0) {
        const found = findCategoryInTree(subcategories, targetId);
        if (found) return found;
      }
    }
    return null;
  };

  // Extract category ID from product data
  const extractCategoryId = (productData: any): string => {
    if (!productData) return "";

    if (typeof productData.category === "string") {
      return productData.category;
    }

    if (productData.category && typeof productData.category === "object") {
      return productData.category._id || "";
    }

    return "";
  };

  // Create dynamic validation schema based on product-specific fields
  const createValidationSchema = () => {
    const schemaFields: Record<string, z.ZodTypeAny> = {
      category: z.string().min(1, "Please select a category"),
    };

    // Use product-specific fields for validation
    productSpecificFields
      .filter((field: ProductFieldSettings) => field.fieldKey !== "images")
      .forEach((field: ProductFieldSettings) => {
        const fieldKey = field.fieldKey;

        switch (field.fieldType) {
          case "number":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.coerce
                .number()
                .min(
                  field.validation?.min ?? 0,
                  `Minimum value is ${field.validation?.min ?? 0}`
                );
            } else {
              schemaFields[fieldKey] = z.coerce
                .number()
                .min(field.validation?.min ?? 0)
                .optional()
                .default(0);
            }
            break;

          case "text":
            if (field.allowMultiple) {
              if (field.isRequired) {
                schemaFields[fieldKey] = z
                  .array(z.string())
                  .min(1, `At least one ${field.fieldName} is required`);
              } else {
                schemaFields[fieldKey] = z
                  .array(z.string())
                  .optional()
                  .default([]);
              }
            } else {
              if (field.isRequired) {
                schemaFields[fieldKey] = z
                  .string()
                  .min(1, `${field.fieldName} is required`)
                  .max(field.validation?.maxLength ?? 500);
              } else {
                schemaFields[fieldKey] = z
                  .string()
                  .max(field.validation?.maxLength ?? 500)
                  .optional()
                  .default("");
              }
            }
            break;

          case "textarea":
            if (field.isRequired) {
              schemaFields[fieldKey] = z
                .string()
                .min(1, `${field.fieldName} is required`)
                .max(field.validation?.maxLength ?? 5000);
            } else {
              schemaFields[fieldKey] = z
                .string()
                .max(field.validation?.maxLength ?? 5000)
                .optional()
                .default("");
            }
            break;

          case "select":
            if (field.isRequired) {
              schemaFields[fieldKey] = z
                .string()
                .min(1, `Please select ${field.fieldName.toLowerCase()}`);
            } else {
              schemaFields[fieldKey] = z.string().optional().default("");
            }
            break;

          case "multiselect":
          case "color":
            if (field.isRequired) {
              schemaFields[fieldKey] = z
                .array(z.string())
                .min(
                  1,
                  `Please select at least one ${field.fieldName.toLowerCase()}`
                );
            } else {
              schemaFields[fieldKey] = z
                .array(z.string())
                .optional()
                .default([]);
            }
            break;

          case "boolean":
            schemaFields[fieldKey] = z.boolean().optional().default(false);
            break;

          default:
            if (field.isRequired) {
              schemaFields[fieldKey] = z
                .string()
                .min(1, `${field.fieldName} is required`);
            } else {
              schemaFields[fieldKey] = z.string().optional().default("");
            }
        }
      });

    return z.object(schemaFields);
  };

  // Create default values dynamically
  const createDefaultValues = (): Record<string, any> => {
    const defaults: Record<string, any> = {
      category: "",
    };

    productSpecificFields.forEach((field: ProductFieldSettings) => {
      if (field.fieldKey !== "images") {
        switch (field.fieldType) {
          case "number":
            defaults[field.fieldKey] = 0;
            break;
          case "multiselect":
          case "color":
            defaults[field.fieldKey] = [];
            break;
          case "text":
            defaults[field.fieldKey] = field.allowMultiple ? [] : "";
            break;
          case "textarea":
            defaults[field.fieldKey] = "";
            break;
          case "boolean":
            defaults[field.fieldKey] = false;
            break;
          default:
            defaults[field.fieldKey] = "";
        }
      }
    });

    return defaults;
  };

  const form = useForm({
    resolver: zodResolver(createValidationSchema()),
    defaultValues: createDefaultValues(),
    mode: "onChange",
  });

  // Helper to get field value from product
  const getFieldValue = (fieldKey: string) => {
    const field = product?.customFields?.find(
      (f: any) => f.fieldKey === fieldKey
    );
    return field?.value;
  };

  // Initialize form with product data
  useEffect(() => {
    if (
      product &&
      open &&
      formConfig &&
      !formConfig.isLoading &&
      categoriesData?.categories
    ) {
      console.log("Loading product data:", product);
      console.log(
        "Available fields at creation:",
        product.availableFieldsAtCreation
      );

      // Get product-specific fields
      const specificFields = getProductSpecificFields(
        product,
        formConfig.basicFields
      );
      setProductSpecificFields(specificFields);

      const categoryId = extractCategoryId(product);

      let validCategoryId = "";
      if (categoryId) {
        const categoryExists = findCategoryInTree(
          categoriesData.categories,
          categoryId
        );
        if (categoryExists) {
          validCategoryId = categoryId;
        }
      }

      const formValues: any = {
        category: validCategoryId,
      };

      // Create a map of existing custom fields
      const existingFieldsMap = new Map();
      product.customFields?.forEach((field: any) => {
        existingFieldsMap.set(field.fieldKey, field);
      });

      // Set values only for product-specific fields
      specificFields
        .filter((field: ProductFieldSettings) => field.fieldKey !== "images")
        .forEach((field: ProductFieldSettings) => {
          const existingField = existingFieldsMap.get(field.fieldKey);

          if (existingField) {
            const value = existingField.value;

            if (Array.isArray(value)) {
              formValues[field.fieldKey] = value;
            } else if (field.fieldType === "number") {
              formValues[field.fieldKey] = Number(value) || 0;
            } else if (field.fieldType === "boolean") {
              formValues[field.fieldKey] = Boolean(value);
            } else {
              formValues[field.fieldKey] = value;
            }
          } else {
            // Set appropriate default values for missing fields
            switch (field.fieldType) {
              case "multiselect":
              case "color":
                formValues[field.fieldKey] = [];
                break;
              case "text":
                formValues[field.fieldKey] = field.allowMultiple ? [] : "";
                break;
              case "number":
                formValues[field.fieldKey] = 0;
                break;
              case "boolean":
                formValues[field.fieldKey] = false;
                break;
              case "textarea":
                formValues[field.fieldKey] = "";
                break;
              default:
                formValues[field.fieldKey] = "";
            }
          }
        });

      // Extract price and compare price from variants if product has variants
      if (
        product.hasVariants &&
        product.variants &&
        product.variants.length > 0
      ) {
        console.log("Product has variants, checking for prices in variants");

        // Get price from custom fields first
        let priceValue = 0;
        const priceField = existingFieldsMap.get("price");
        if (priceField && priceField.value) {
          priceValue = Number(priceField.value) || 0;
        }

        // If no price in custom fields or it's 0, get from variants
        if (priceValue === 0) {
          const activeVariant = product.variants.find(
            (v: any) => v.isActive && v.price > 0
          );
          if (activeVariant) {
            priceValue = activeVariant.price;
          } else if (product.variants[0]?.price) {
            priceValue = product.variants[0].price;
          }
        }

        formValues.price = priceValue;

        // Get compare price
        let comparePriceValue = 0;
        const comparePriceField = existingFieldsMap.get("compareprice");
        if (comparePriceField && comparePriceField.value) {
          comparePriceValue = Number(comparePriceField.value) || 0;
        }

        // If no compare price in custom fields or it's 0, get from variants
        if (comparePriceValue === 0) {
          const variantWithComparePrice = product.variants.find(
            (v: any) => v.comparePrice && v.comparePrice > 0
          );
          if (variantWithComparePrice) {
            comparePriceValue = variantWithComparePrice.comparePrice;
          }
        }

        formValues.compareprice = comparePriceValue;
      }

      // Handle images
      const imagesField = existingFieldsMap.get("images");
      const imageUrls = imagesField?.value || [];
      setExistingImages(Array.isArray(imageUrls) ? imageUrls : []);

      // Load variants if product has them
      if (product.hasVariants && product.variants) {
        setVariants(product.variants);

        // Fix variant attributes
        let fixedVariantAttributes = product.variantAttributes || [];
        if (
          Array.isArray(fixedVariantAttributes) &&
          fixedVariantAttributes.length > 0
        ) {
          if (
            typeof fixedVariantAttributes[0] === "string" &&
            fixedVariantAttributes[0].startsWith("[")
          ) {
            try {
              fixedVariantAttributes = JSON.parse(fixedVariantAttributes[0]);
            } catch (e) {
              console.error("Error parsing variant attributes:", e);
            }
          }
        }
        setVariantAttributes(fixedVariantAttributes);
      }

      console.log("Final form values being set:", formValues);

      // Reset form with new values
      form.reset(formValues);
      setImages([]);
    }
  }, [product, open, formConfig, categoriesData]);

  // Re-create form when product-specific fields change
  useEffect(() => {
    if (productSpecificFields.length > 0 && product && open) {
      // Get current form values
      const currentValues = form.getValues();

      // Reset form with updated schema while preserving values
      form.reset(currentValues, {
        keepValues: true,
        keepErrors: false,
        keepDirty: false,
        keepIsSubmitted: false,
      });
    }
  }, [productSpecificFields]);

  // Single submit handler
  const onSubmit = async (data: any) => {
    setIsSubmitting(true);

    try {
      // Validate images
      const imagesField = productSpecificFields.find(
        (f: ProductFieldSettings) => f.fieldKey === "images"
      );
      if (
        imagesField?.isRequired &&
        existingImages.length === 0 &&
        images.length === 0
      ) {
        toast.error("At least one product image is required");
        setIsSubmitting(false);
        return;
      }

      // Check if we have variants
      const hasVariants = formConfig.showVariantsTab && variants.length > 0;

      if (
        formConfig.showVariantsTab &&
        variants.length === 0 &&
        product.hasVariants
      ) {
        toast.warning(
          "Please configure variants in the Variant Information tab"
        );
        setActiveTab("variants");
        setIsSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append("category", data.category);

      const fields: Record<string, any> = {};
      Object.entries(data).forEach(([key, value]) => {
        if (key !== "category") {
          let processedValue = value;

          // Handle arrays - filter out empty strings
          if (Array.isArray(processedValue)) {
            processedValue = processedValue.filter(
              (item: any) =>
                item !== null &&
                item !== undefined &&
                String(item).trim() !== ""
            );
          }

          // Handle empty strings for optional fields
          if (processedValue === "") {
            const field = productSpecificFields?.find(
              (f: ProductFieldSettings) => f.fieldKey === key
            );
            if (field?.fieldType === "number") {
              processedValue = 0;
            } else if (!field?.isRequired) {
              processedValue = undefined;
            }
          }

          // Only include non-undefined values
          if (processedValue !== undefined) {
            fields[key] = processedValue;
          }
        }
      });

      // Include existing images
      if (existingImages.length > 0) {
        fields.images = existingImages;
      }

      formData.append("fields", JSON.stringify(fields));

      // Append new images
      images.forEach((image) => {
        formData.append("images", image);
      });

      // Add variant data if applicable
      if (hasVariants) {
        formData.append("hasVariants", "true");
        formData.append("variantAttributes", JSON.stringify(variantAttributes));
        formData.append("variants", JSON.stringify(variants));
      } else if (product.hasVariants && !hasVariants) {
        // If product had variants but now doesn't
        formData.append("hasVariants", "false");
        formData.append("variantAttributes", JSON.stringify([]));
        formData.append("variants", JSON.stringify([]));
      }

      await updateProduct.mutateAsync({
        id: product._id,
        data: formData,
      });

      toast.success("Product updated successfully!");
      handleClose();
      onSuccess?.();
    } catch (error: any) {
      console.error("Product update error:", error);
      toast.error(error.response?.data?.message || "Failed to update product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    form.reset();
    setImages([]);
    setExistingImages([]);
    setVariants([]);
    setVariantAttributes([]);
    setProductSpecificFields([]);
    setIsSubmitting(false);
    setActiveTab("basic");
    onOpenChange(false);
  };

  const categories = categoriesData?.categories || [];
  const imagesField = productSpecificFields.find(
    (field: ProductFieldSettings) => field.fieldKey === "images"
  );
  const isLoading = categoriesLoading || formConfig.isLoading;

  // Determine if we should show tabs
  const showTabs = product?.hasVariants || formConfig.showVariantsTab;

  const formErrors = Object.keys(form.formState.errors).length > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full max-w-[95vw] sm:max-w-2xl md:max-w-4xl lg:max-w-5xl h-[95vh] sm:h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-4 sm:px-6 py-4 border-b bg-background/95 backdrop-blur">
          <DialogTitle className="text-lg sm:text-xl font-semibold">
            Edit Product
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 min-h-0 flex flex-col overflow-hidden"
          >
            {isLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 animate-spin text-muted-foreground" />
                  <span className="text-sm sm:text-base text-muted-foreground">
                    Loading form...
                  </span>
                </div>
              </div>
            ) : showTabs ? (
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="flex-1 flex flex-col min-h-0"
              >
                <div className="flex-shrink-0 px-4 sm:px-6 pt-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="basic">
                      <div className="flex flex-col items-start">
                        <span>Basic Information</span>
                        <span className="text-xs text-muted-foreground font-normal">
                          Product details & specifications
                        </span>
                      </div>
                    </TabsTrigger>
                    <TabsTrigger value="variants">
                      <div className="flex flex-col items-start">
                        <span>Variant Information</span>
                        <span className="text-xs text-muted-foreground font-normal">
                          Size, color & stock variations
                        </span>
                      </div>
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent
                  value="basic"
                  className="flex-1 min-h-0 mt-0 data-[state=active]:flex data-[state=active]:flex-col"
                >
                  <ScrollArea className="flex-1">
                    <div className="px-4 sm:px-6 py-4 space-y-6">
                      {formErrors && (
                        <Alert variant="destructive">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            Please fix the validation errors below before
                            submitting.
                          </AlertDescription>
                        </Alert>
                      )}

                      <BasicProductForm
                        categories={categories}
                        fields={productSpecificFields}
                        images={images}
                        setImages={setImages}
                        imagesField={imagesField}
                        existingImages={existingImages}
                        onExistingImagesChange={setExistingImages}
                        isEditMode={true}
                        productData={product}
                      />

                      {product?.availableFieldsAtCreation && (
                        <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                          <p className="text-sm text-muted-foreground">
                            <strong>Note:</strong> This product is showing only
                            the fields that were available when it was created.
                            Fields enabled after product creation are not shown
                            here.
                          </p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent
                  value="variants"
                  className="flex-1 min-h-0 mt-0 data-[state=active]:flex data-[state=active]:flex-col"
                >
                  <ScrollArea className="flex-1">
                    <div className="px-4 sm:px-6 py-4">
                      {product && (
                        <ProductFormWithVariantsTab
                          form={form}
                          variants={variants}
                          variantAttributes={variantAttributes}
                          onVariantsChange={setVariants}
                          onAttributesChange={setVariantAttributes}
                          showPriceField={formConfig.priceInVariantsTab}
                          showStockField={formConfig.stockInVariantsTab}
                          showSkuField={formConfig.skuInVariantsTab}
                          showComparePriceField={
                            formConfig.comparePriceInVariantsTab
                          }
                          existingProduct={product} // Make sure this is passed
                          isEditMode={true}
                        />
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            ) : (
              // No variants - show all fields in single scroll area
              <ScrollArea className="flex-1">
                <div className="px-4 sm:px-6 py-4 space-y-6">
                  {formErrors && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        Please fix the validation errors below before
                        submitting.
                      </AlertDescription>
                    </Alert>
                  )}

                  <BasicProductForm
                    categories={categories}
                    fields={productSpecificFields}
                    images={images}
                    setImages={setImages}
                    imagesField={imagesField}
                    existingImages={existingImages}
                    onExistingImagesChange={setExistingImages}
                    isEditMode={true}
                    productData={product}
                  />

                  {product.availableFieldsAtCreation && (
                    <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                      <p className="text-sm text-muted-foreground">
                        <strong>Note:</strong> This product is showing only the
                        fields that were available when it was created. Fields
                        enabled after product creation are not shown here.
                      </p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}

            {/* SINGLE SUBMIT BUTTON AT THE BOTTOM */}
            <div className="flex-shrink-0 border-t bg-background/95 backdrop-blur px-4 sm:px-6 py-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="text-xs sm:text-sm text-muted-foreground order-2 sm:order-1">
                  <span className="text-destructive">*</span> Required fields
                  {formConfig.showVariantsTab &&
                    product?.hasVariants &&
                    variants.length === 0 && (
                      <span className="ml-2 text-amber-600">
                        (Configure variants in Variant Information tab)
                      </span>
                    )}
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto order-1 sm:order-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto order-2 sm:order-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto sm:min-w-[140px] order-1 sm:order-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Update Product"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
