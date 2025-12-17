// frontend/app/admin/products/add/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useCategories } from "@/hooks/use-categories";
import { useProductFormConfiguration } from "@/hooks/use-product-form-configuration";
import { useProductFields } from "@/hooks/use-product-fields";
import { useCreateProduct } from "@/hooks/use-products";
import { toast } from "sonner";
import { 
  Loader2, 
  ArrowLeft, 
  Package, 
  Sparkles,
  Save,
  X,
  Info,
  Layers
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BasicProductForm } from "../components/BasicProductForm";
import { ProductFormWithVariantsTab } from "../components/ProductFormWithVariantsTab";
import { ProductFieldsSelector } from "../components/ProductFieldsSelector";
import { KeyHighlightsField } from "../components/KeyHighlightsField";
import { ProductFieldSettings } from "@/types/product.types";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function AddProductPage() {
  const router = useRouter();
  const [images, setImages] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [variants, setVariants] = useState<any[]>([]);
  const [variantAttributes, setVariantAttributes] = useState<string[]>([]);
  const [keyHighlights, setKeyHighlights] = useState<any[]>([]);
  const [formProgress, setFormProgress] = useState(0);

  const { data: categoriesData, isLoading: categoriesLoading } = useCategories();
  const { data: allFieldsData, isLoading: fieldsLoading } = useProductFields();
  const formConfig = useProductFormConfiguration();
  const createProduct = useCreateProduct();
  
  const [selectedFields, setSelectedFields] = useState<ProductFieldSettings[]>([]);
  
  // Initialize selected fields
  useEffect(() => {
    if (!fieldsLoading && allFieldsData?.fields && selectedFields.length === 0) {
      const initialFields = allFieldsData.fields.filter(
        (field: ProductFieldSettings) => field.isEnabled
      );
      setSelectedFields(initialFields);
    }
  }, [allFieldsData, fieldsLoading]);

  const createValidationSchema = (fields: ProductFieldSettings[]) => {
    const schemaFields: Record<string, z.ZodTypeAny> = {
      category: z.string().min(1, "Please select a category"),
    };

    fields
      .filter((field: ProductFieldSettings) => field.fieldKey !== "images")
      .forEach((field: ProductFieldSettings) => {
        const fieldKey = field.fieldKey;

        switch (field.fieldType) {
          case "number":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.coerce
                .number()
                .min(field.validation?.min ?? 0, `Minimum value is ${field.validation?.min ?? 0}`);
            } else {
              schemaFields[fieldKey] = z.coerce.number().min(field.validation?.min ?? 0).optional().default(0);
            }
            break;

          case "text":
            if (field.allowMultiple) {
              if (field.isRequired) {
                schemaFields[fieldKey] = z.array(z.string()).min(1, `At least one ${field.fieldName} is required`);
              } else {
                schemaFields[fieldKey] = z.array(z.string()).optional().default([]);
              }
            } else {
              if (field.isRequired) {
                schemaFields[fieldKey] = z.string().min(1, `${field.fieldName} is required`).max(field.validation?.maxLength ?? 500);
              } else {
                schemaFields[fieldKey] = z.string().max(field.validation?.maxLength ?? 500).optional().default("");
              }
            }
            break;

          case "textarea":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.string().min(1, `${field.fieldName} is required`).max(field.validation?.maxLength ?? 5000);
            } else {
              schemaFields[fieldKey] = z.string().max(field.validation?.maxLength ?? 5000).optional().default("");
            }
            break;

          case "select":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.string().min(1, `Please select ${field.fieldName.toLowerCase()}`);
            } else {
              schemaFields[fieldKey] = z.string().optional().default("");
            }
            break;

          case "multiselect":
          case "color":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.array(z.string()).min(1, `Please select at least one ${field.fieldName.toLowerCase()}`);
            } else {
              schemaFields[fieldKey] = z.array(z.string()).optional().default([]);
            }
            break;

          case "boolean":
            schemaFields[fieldKey] = z.boolean().optional().default(false);
            break;

          default:
            if (field.isRequired) {
              schemaFields[fieldKey] = z.string().min(1, `${field.fieldName} is required`);
            } else {
              schemaFields[fieldKey] = z.string().optional().default("");
            }
        }
      });

    return z.object(schemaFields);
  };

  const createDefaultValues = (fields: ProductFieldSettings[]): Record<string, any> => {
    const defaults: Record<string, any> = { category: "" };

    fields.forEach((field: ProductFieldSettings) => {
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
    resolver: zodResolver(createValidationSchema(selectedFields.length > 0 ? selectedFields : [])),
    defaultValues: createDefaultValues(selectedFields.length > 0 ? selectedFields : []),
    mode: "onChange",
  });

  // Update form schema when selectedFields change
  useEffect(() => {
    if (selectedFields.length > 0) {
      const newDefaults = createDefaultValues(selectedFields);
      form.reset(newDefaults);
    }
  }, [selectedFields.length]);

  // Calculate form completion progress - AFTER form is defined
  useEffect(() => {
    if (selectedFields.length === 0) return;
    
    const watchSubscription = form.watch((value) => {
      const totalFields = selectedFields.length + 1; // +1 for category
      let filledFields = value.category ? 1 : 0;
      
      selectedFields.forEach(field => {
        const fieldValue = value[field.fieldKey];
        if (fieldValue !== undefined && fieldValue !== null && fieldValue !== "" && 
            (!Array.isArray(fieldValue) || fieldValue.length > 0)) {
          filledFields++;
        }
      });
      
      const progress = totalFields > 0 ? (filledFields / totalFields) * 100 : 0;
      setFormProgress(Math.min(progress, 100));
    });
    
    return () => watchSubscription.unsubscribe();
  }, [selectedFields.length]);

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);

    try {
      const imagesField = formConfig.basicFields.find(
        (f: ProductFieldSettings) => f.fieldKey === "images"
      );
      if (imagesField?.isRequired && images.length === 0) {
        toast.error("At least one product image is required");
        setIsSubmitting(false);
        return;
      }

      const hasVariantFields = selectedVariantFields.length > 0;
      const hasVariants = hasVariantFields && variants.length > 0;

      if (hasVariantFields && variants.length === 0) {
        toast.warning("Please configure variants in the Variant Information tab");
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
              (item: any) => item !== null && item !== undefined && String(item).trim() !== ""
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
      
      const availableFieldsAtCreation = selectedFields.map(field => ({
        fieldKey: field.fieldKey,
        fieldName: field.fieldName,
        fieldType: field.fieldType,
        isRequired: field.isRequired,
      }));
      formData.append("availableFieldsAtCreation", JSON.stringify(availableFieldsAtCreation));
      
      if (keyHighlights && keyHighlights.length > 0) {
        formData.append("keyHighlights", JSON.stringify(keyHighlights));
      }

      if (hasVariants) {
        formData.append("hasVariants", "true");
        formData.append("variantAttributes", JSON.stringify(variantAttributes));
        formData.append("variants", JSON.stringify(variants));
      }

      await createProduct.mutateAsync(formData);

      toast.success("Product created successfully!");
      router.push("/admin/products");
    } catch (error: any) {
      console.error("Product creation error:", error);
      toast.error(error.response?.data?.message || "Failed to create product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push("/admin/products");
  };

  const categories = categoriesData?.categories || [];
  
  const variantFieldKeys = ['size', 'color', 'varient', 'weight', 'volume'];
  const hasVariantFieldsEnabled = selectedFields.some(
    (field: ProductFieldSettings) => variantFieldKeys.includes(field.fieldKey)
  );
  
  const fieldsToMoveToVariants = hasVariantFieldsEnabled 
    ? ['stock', 'sku', 'price', 'compareprice']
    : [];
  
  const selectedBasicFields = selectedFields.filter(
    (field: ProductFieldSettings) => {
      if (variantFieldKeys.includes(field.fieldKey)) return false;
      if (fieldsToMoveToVariants.includes(field.fieldKey)) return false;
      return true;
    }
  );
  
  const selectedVariantFields = selectedFields.filter(
    (field: ProductFieldSettings) => variantFieldKeys.includes(field.fieldKey)
  );
  
  const imagesField = selectedFields.find(
    (field: ProductFieldSettings) => field.fieldKey === "images"
  );
  
  const isLoading = categoriesLoading || formConfig.isLoading || fieldsLoading;
  const showTabs = hasVariantFieldsEnabled;
  const showPriceInVariants = hasVariantFieldsEnabled && selectedFields.some(f => f.fieldKey === 'price');
  const showStockInVariants = hasVariantFieldsEnabled && selectedFields.some(f => f.fieldKey === 'stock');
  const showSkuInVariants = hasVariantFieldsEnabled && selectedFields.some(f => f.fieldKey === 'sku');
  const showComparePriceInVariants = hasVariantFieldsEnabled && selectedFields.some(f => f.fieldKey === 'compareprice');
  
  const allAvailableFields = allFieldsData?.fields || [];

  return (
    <div className="h-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="container max-w-7xl py-4 px-4 sm:px-6 lg:px-8 h-full flex flex-col">
        {/* Gradient Header */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 p-4 sm:p-6 mb-4 shadow-xl">
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCancel}
                  className="h-10 w-10 bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white/20 backdrop-blur-sm rounded-lg">
                      <Package className="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold text-white">Add New Product</h1>
                      <p className="text-sm text-blue-100 mt-1">
                        Create a new product for your catalog
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              {allAvailableFields.length > 0 && (
                <ProductFieldsSelector
                  allFields={allAvailableFields}
                  selectedFields={selectedFields}
                  onFieldsChange={(fields) => {
                    setSelectedFields(fields);
                    form.reset(createDefaultValues(fields));
                    
                    const newVariantFields = fields.filter((f: ProductFieldSettings) =>
                      ['size', 'color', 'varient', 'weight', 'volume'].includes(f.fieldKey)
                    );
                    if (newVariantFields.length === 0) {
                      setVariants([]);
                      setVariantAttributes([]);
                    }
                  }}
                />
              )}
            </div>

            {/* Progress Bar */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-white text-sm">
                <span>Form Completion</span>
                <span className="font-semibold">{Math.round(formProgress)}%</span>
              </div>
              <Progress 
                value={formProgress} 
                className="h-2 bg-white/20"
                indicatorClassName="bg-white"
              />
            </div>
          </div>
        </div>
      
        {/* Info Banner */}
        <Alert className="mb-4 border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 dark:border-blue-800 shadow-sm">
          <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <AlertDescription>
            <div className="text-sm space-y-2">
              <p className="font-semibold text-blue-900 dark:text-blue-100">
                💡 Product-Specific Field Customization
              </p>
              <div className="text-blue-800 dark:text-blue-200 space-y-1 text-xs">
                <p>• <strong>Global Settings</strong>: Configure default fields in Settings → Product Fields</p>
                <p>• <strong>Per-Product</strong>: Use "Customize Fields" button to enable/disable fields for this product only</p>
                <p>• <strong>Smart Defaults</strong>: All globally enabled fields are pre-selected</p>
              </div>
            </div>
          </AlertDescription>
        </Alert>

        {/* Main Form Card */}
        <Card className="border-2 shadow-xl overflow-hidden flex-1 flex flex-col">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="p-6 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 rounded-full mb-4">
                    <Loader2 className="h-12 w-12 animate-spin text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="text-muted-foreground font-medium">Loading form configuration...</span>
                </div>
              ) : showTabs ? (
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col">
                  <div className="border-b bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 px-4 pt-4">
                    <TabsList className="grid w-full max-w-2xl grid-cols-2 h-auto p-1 bg-white dark:bg-gray-900 shadow-md">
                      <TabsTrigger 
                        value="basic"
                        className="flex flex-col items-start py-2 px-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
                      >
                        <div className="flex items-center gap-2 mb-0.5">
                          <Sparkles className="h-4 w-4" />
                          <span className="font-semibold">Basic Information</span>
                        </div>
                        <span className="text-xs opacity-80">
                          Product details & specifications
                        </span>
                      </TabsTrigger>
                      <TabsTrigger 
                        value="variants"
                        className="flex flex-col items-start py-2 px-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
                      >
                        <div className="flex items-center gap-2 mb-0.5">
                          <Layers className="h-4 w-4" />
                          <span className="font-semibold">Variant Information</span>
                          {variants.length > 0 && (
                            <Badge variant="secondary" className="ml-auto">
                              {variants.length}
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs opacity-80">
                          Size, color & stock variations
                        </span>
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="basic" className="px-4 py-4 space-y-4 m-0 flex-1 overflow-y-auto">
                    <BasicProductForm
                      categories={categories}
                      fields={selectedBasicFields}
                      images={images}
                      setImages={setImages}
                      imagesField={imagesField}
                    />
                    
                    {selectedFields.some(f => f.fieldKey === "keyhighlights") && form.watch("category") && (
                      <KeyHighlightsField
                        categoryId={form.watch("category")}
                        value={keyHighlights}
                        onChange={setKeyHighlights}
                      />
                    )}
                  </TabsContent>

                  <TabsContent value="variants" className="px-4 py-4 m-0 flex-1 overflow-y-auto">
                    <ProductFormWithVariantsTab
                      form={form}
                      variants={variants}
                      variantAttributes={variantAttributes}
                      onVariantsChange={setVariants}
                      onAttributesChange={setVariantAttributes}
                      showPriceField={showPriceInVariants}
                      showStockField={showStockInVariants}
                      showSkuField={showSkuInVariants}
                      showComparePriceField={showComparePriceInVariants}
                      selectedVariantFields={selectedVariantFields as any}
                    />
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="px-4 py-4 space-y-4 flex-1 overflow-y-auto">
                  <BasicProductForm
                    categories={categories}
                    fields={selectedBasicFields}
                    images={images}
                    setImages={setImages}
                    imagesField={imagesField}
                  />
                  
                  {selectedFields.some(f => f.fieldKey === "keyhighlights") && form.watch("category") && (
                    <KeyHighlightsField
                      categoryId={form.watch("category")}
                      value={keyHighlights}
                      onChange={setKeyHighlights}
                    />
                  )}
                  
                  {selectedFields.length > 0 && selectedVariantFields.length === 0 && (
                    <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
                      <Info className="h-4 w-4 text-amber-600" />
                      <AlertDescription className="text-amber-800 dark:text-amber-200">
                        <span className="font-semibold text-sm block">Variants Not Available</span>
                        <span className="text-xs mt-1 block">
                          To use product variants, click "Customize Fields" and enable at least one variant field: Size, Color, Variant, Weight, or Volume.
                        </span>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {/* Sticky Footer with Actions */}
              <div className="sticky bottom-0 border-t-2 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 px-4 py-3 shadow-lg">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="text-destructive text-lg">*</span>
                    <span>Required fields</span>
                    {selectedVariantFields.length > 0 && variants.length === 0 && (
                      <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                        Configure variants
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-3 w-full sm:w-auto">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCancel}
                      disabled={isSubmitting}
                      className="flex-1 sm:flex-none gap-2"
                    >
                      <X className="h-4 w-4" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 sm:flex-none min-w-[160px] bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 gap-2"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Create Product
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </Form>
        </Card>
      </div>
    </div>
  );
}
