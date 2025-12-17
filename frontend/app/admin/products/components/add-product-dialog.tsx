// frontend/app/admin/products/components/add-product-dialog.tsx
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
import { useCreateProduct } from "@/hooks/use-products";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductFormWithVariants } from "./ProductFormWithVariants";
import { BasicProductForm } from "./BasicProductForm";
import { ProductFieldSettings } from "@/types/product.types";
import { ProductFormWithVariantsIntegrated } from "./ProductFormWithVariantsIntegrated";
import { ProductFormWithVariantsTab } from "./ProductFormWithVariantsTab";

interface AddProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddProductDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddProductDialogProps) {
  const [images, setImages] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");

  // Track variant data
  const [variants, setVariants] = useState<any[]>([]);
  const [variantAttributes, setVariantAttributes] = useState<string[]>([]);

  const { data: categoriesData, isLoading: categoriesLoading } =
    useCategories();
  const formConfig = useProductFormConfiguration();
  const createProduct = useCreateProduct();

  // Create validation schema that includes ALL fields
  const createValidationSchema = () => {
    const schemaFields: Record<string, z.ZodTypeAny> = {
      category: z.string().min(1, "Please select a category"),
    };

    // Add validation for ALL enabled fields, not just basic fields
    const allEnabledFields = formConfig.basicFields.concat(
      formConfig.variantFields || []
    );

    allEnabledFields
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

  // Create default values for ALL fields
  const createDefaultValues = (): Record<string, any> => {
    const defaults: Record<string, any> = {
      category: "",
    };

    // Include all fields
    const allEnabledFields = [
      ...(formConfig.basicFields || []),
      ...(formConfig.variantFields || []),
    ];

    allEnabledFields.forEach((field: ProductFieldSettings) => {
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

  // Create a single form instance used by both tabs
  const form = useForm({
    resolver: zodResolver(createValidationSchema()),
    defaultValues: createDefaultValues(),
    mode: "onChange",
  });

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);

    try {
      // Validate images
      const imagesField = formConfig.basicFields.find(
        (f: ProductFieldSettings) => f.fieldKey === "images"
      );
      if (imagesField?.isRequired && images.length === 0) {
        toast.error("At least one product image is required");
        setIsSubmitting(false);
        return;
      }

      // Check if we have variants (when variant tab is enabled and variants are configured)
      const hasVariants = formConfig.showVariantsTab && variants.length > 0;

      if (formConfig.showVariantsTab && variants.length === 0) {
        // If variant tab is shown but no variants configured
        toast.warning(
          "Please configure variants in the Variant Information tab or disable variant fields"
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

          if (Array.isArray(processedValue)) {
            processedValue = processedValue.filter(
              (item: any) =>
                item !== null &&
                item !== undefined &&
                String(item).trim() !== ""
            );
          }

          if (processedValue === "") {
            const field = formConfig.basicFields?.find(
              (f: ProductFieldSettings) => f.fieldKey === key
            );
            if (field?.fieldType === "number") {
              processedValue = 0;
            } else if (!field?.isRequired) {
              processedValue = undefined;
            }
          }

          if (processedValue !== undefined) {
            fields[key] = processedValue;
          }
        }
      });

      formData.append("fields", JSON.stringify(fields));

      images.forEach((image) => {
        formData.append("images", image);
      });

      // Add variant data if applicable
      if (hasVariants) {
        formData.append("hasVariants", "true");
        formData.append("variantAttributes", JSON.stringify(variantAttributes));
        formData.append("variants", JSON.stringify(variants));
      }

      await createProduct.mutateAsync(formData);

      toast.success("Product created successfully!");
      handleClose();
      onSuccess?.();
    } catch (error: any) {
      console.error("Product creation error:", error);
      toast.error(error.response?.data?.message || "Failed to create product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    form.reset();
    setImages([]);
    setVariants([]);
    setVariantAttributes([]);
    setIsSubmitting(false);
    setActiveTab("basic");
    onOpenChange(false);
  };

  const categories = categoriesData?.categories || [];
  const imagesField = formConfig.basicFields.find(
    (field: ProductFieldSettings) => field.fieldKey === "images"
  );
  const isLoading = categoriesLoading || formConfig.isLoading;

  const showTabs = formConfig.showVariantsTab;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full max-w-[95vw] sm:max-w-2xl md:max-w-4xl lg:max-w-5xl h-[95vh] sm:h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-4 sm:px-6 py-4 border-b bg-background/95 backdrop-blur">
          <DialogTitle className="text-lg sm:text-xl font-semibold">
            Add New Product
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
                      <BasicProductForm
                        categories={categories}
                        fields={formConfig.basicFields}
                        images={images}
                        setImages={setImages}
                        imagesField={imagesField}
                      />
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent
                  value="variants"
                  className="flex-1 min-h-0 mt-0 data-[state=active]:flex data-[state=active]:flex-col"
                >
                  <ScrollArea className="flex-1">
                    <div className="px-4 sm:px-6 py-4">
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
                      />
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            ) : (
              // No variants - show all fields in single scroll area
              <ScrollArea className="flex-1">
                <div className="px-4 sm:px-6 py-4 space-y-6">
                  <BasicProductForm
                    categories={categories}
                    fields={formConfig.basicFields}
                    images={images}
                    setImages={setImages}
                    imagesField={imagesField}
                  />
                </div>
              </ScrollArea>
            )}

            {/* SINGLE SUBMIT BUTTON AT THE BOTTOM */}
            <div className="flex-shrink-0 border-t bg-background/95 backdrop-blur px-4 sm:px-6 py-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="text-xs sm:text-sm text-muted-foreground order-2 sm:order-1">
                  <span className="text-destructive">*</span> Required fields
                  {formConfig.showVariantsTab && variants.length === 0 && (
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
                        Creating...
                      </>
                    ) : (
                      "Create Product"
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
