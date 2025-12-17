// frontend/app/admin/products/edit/[id]/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useCategories } from "@/hooks/use-categories";
import { useProductFormConfiguration } from "@/hooks/use-product-form-configuration";
import { useProductFields } from "@/hooks/use-product-fields";
import { useProduct, useUpdateProduct } from "@/hooks/use-products";
import { toast } from "sonner";
import { 
  Loader2, 
  ArrowLeft, 
  AlertTriangle, 
  Info, 
  Package,
  Sparkles,
  Save,
  X,
  Layers,
  Edit,
  CheckCircle
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BasicProductForm } from "../../components/BasicProductForm";
import { ProductFormWithVariantsTab } from "../../components/ProductFormWithVariantsTab";
import { ProductFieldsSelector } from "../../components/ProductFieldsSelector";
import { KeyHighlightsField } from "../../components/KeyHighlightsField";
import { ProductFieldSettings } from "@/types/product.types";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

// Helper functions
const getProductSpecificFields = (
  product: any,
  allAvailableFields: ProductFieldSettings[]
): ProductFieldSettings[] => {
  if (!product.availableFieldsAtCreation || product.availableFieldsAtCreation.length === 0) {
    return allAvailableFields.filter((field) => {
      const hasData = product.customFields?.some(
        (cf: any) => cf.fieldKey === field.fieldKey
      );
      return hasData || field.isRequired;
    });
  }

  const productFields = product.availableFieldsAtCreation
    .map((afac: any) => {
      const fullField = allAvailableFields.find(
        (f: any) => f.fieldKey === afac.fieldKey
      );

      return fullField || {
        _id: afac._id || afac.fieldKey,
        fieldKey: afac.fieldKey,
        fieldName: afac.fieldName,
        fieldType: afac.fieldType,
        isRequired: afac.isRequired,
        isEnabled: false,
        options: [],
        allowMultiple: false,
        validation: {},
        order: 0,
      };
    })
    .filter(Boolean);

  return productFields;
};

const isUsingProductSpecificFields = (product: any): boolean => {
  return !!(product.availableFieldsAtCreation && product.availableFieldsAtCreation.length > 0);
};

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [productSpecificFields, setProductSpecificFields] = useState<ProductFieldSettings[]>([]);
  const [isInitialLoadComplete, setIsInitialLoadComplete] = useState(false);
  const [userSelectedFields, setUserSelectedFields] = useState<ProductFieldSettings[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [variantAttributes, setVariantAttributes] = useState<string[]>([]);
  const [keyHighlights, setKeyHighlights] = useState<any[]>([]);
  const [formProgress, setFormProgress] = useState(0);

  const { data: productData, isLoading: productLoading, error: productError } = useProduct(productId);
  const { data: categoriesData, isLoading: categoriesLoading } = useCategories();
  const { data: allFieldsData, isLoading: fieldsLoading } = useProductFields();
  const allAvailableFields = allFieldsData?.fields || [];

  const formConfig = useProductFormConfiguration();
  const updateProduct = useUpdateProduct();

  const findCategoryInTree = (categories: any[], targetId: string): any => {
    if (!categories || !Array.isArray(categories)) return null;

    for (const category of categories) {
      if (category._id === targetId) return category;

      const subcategories = category.subcategories || category.children || [];
      if (subcategories.length > 0) {
        const found = findCategoryInTree(subcategories, targetId);
        if (found) return found;
      }
    }
    return null;
  };

  const extractCategoryId = (productData: any): string => {
    if (!productData) return "";
    if (typeof productData.category === "string") return productData.category;
    if (productData.category && typeof productData.category === "object") {
      return productData.category._id || "";
    }
    return "";
  };

  const createValidationSchema = () => {
    const schemaFields: Record<string, z.ZodTypeAny> = {
      category: z.string().min(1, "Please select a category"),
    };

    productSpecificFields
      .filter((field: ProductFieldSettings) => field.fieldKey !== "images")
      .forEach((field: ProductFieldSettings) => {
        const fieldKey = field.fieldKey;

        switch (field.fieldType) {
          case "number":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.coerce.number().min(field.validation?.min ?? 0);
            } else {
              schemaFields[fieldKey] = z.coerce.number().min(field.validation?.min ?? 0).optional().default(0);
            }
            break;

          case "text":
            if (field.allowMultiple) {
              if (field.isRequired) {
                schemaFields[fieldKey] = z.array(z.string()).min(1);
              } else {
                schemaFields[fieldKey] = z.array(z.string()).optional().default([]);
              }
            } else {
              if (field.isRequired) {
                schemaFields[fieldKey] = z.string().min(1).max(field.validation?.maxLength ?? 500);
              } else {
                schemaFields[fieldKey] = z.string().max(field.validation?.maxLength ?? 500).optional().default("");
              }
            }
            break;

          case "textarea":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.string().min(1).max(field.validation?.maxLength ?? 5000);
            } else {
              schemaFields[fieldKey] = z.string().max(field.validation?.maxLength ?? 5000).optional().default("");
            }
            break;

          case "select":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.string().min(1);
            } else {
              schemaFields[fieldKey] = z.string().optional().default("");
            }
            break;

          case "multiselect":
          case "color":
            if (field.isRequired) {
              schemaFields[fieldKey] = z.array(z.string()).min(1);
            } else {
              schemaFields[fieldKey] = z.array(z.string()).optional().default([]);
            }
            break;

          case "boolean":
            schemaFields[fieldKey] = z.boolean().optional().default(false);
            break;

          default:
            if (field.isRequired) {
              schemaFields[fieldKey] = z.string().min(1);
            } else {
              schemaFields[fieldKey] = z.string().optional().default("");
            }
        }
      });

    return z.object(schemaFields);
  };

  const createDefaultValues = (): Record<string, any> => {
    const defaults: Record<string, any> = { category: "" };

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

  const getFieldValue = (fieldKey: string) => {
    const field = productData?.customFields?.find((f: any) => f.fieldKey === fieldKey);
    return field?.value;
  };

  const form = useForm({
    resolver: zodResolver(createValidationSchema()),
    defaultValues: createDefaultValues(),
    mode: "onChange",
  });

  // Calculate form progress
  useEffect(() => {
    const watchSubscription = form.watch((value) => {
      const totalFields = productSpecificFields.length + 1;
      let filledFields = value.category ? 1 : 0;
      
      productSpecificFields.forEach(field => {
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
  }, [productSpecificFields, form]);

  useEffect(() => {
    if (isInitialLoadComplete && productData && form) {
      const categoryId = extractCategoryId(productData);
      if (categoryId) {
        form.setValue("category", categoryId, {
          shouldValidate: true,
          shouldDirty: false,
          shouldTouch: false,
        });
      }
    }
  }, [isInitialLoadComplete, productData, form]);

  useEffect(() => {
    if (productData && formConfig && !formConfig.isLoading && categoriesData?.categories && categoriesData.categories.length > 0) {
      const allAvailableFieldsForProduct = allFieldsData?.fields || [];
      const specificFields = getProductSpecificFields(productData, allAvailableFieldsForProduct);

      const variantFieldKeys = ["size", "color", "varient", "weight", "volume"];
      const basicSpecificFields = specificFields.filter(
        (f) => !variantFieldKeys.includes(f.fieldKey)
      );

      setProductSpecificFields(basicSpecificFields);

      if (productData.availableFieldsAtCreation && productData.availableFieldsAtCreation.length > 0) {
        const allAvailableFields = allFieldsData?.fields || [];
        const productFields = productData.availableFieldsAtCreation
          .map((afac: any) => {
            const fullField = allAvailableFields.find((f: any) => f.fieldKey === afac.fieldKey);
            return fullField || {
              _id: afac._id || afac.fieldKey,
              fieldKey: afac.fieldKey,
              fieldName: afac.fieldName,
              fieldType: afac.fieldType,
              isRequired: afac.isRequired,
              isEnabled: false,
              options: [],
              order: 0,
            };
          })
          .filter(Boolean);

        setUserSelectedFields(productFields);
      } else {
        setUserSelectedFields(specificFields);
      }

      const categoryId = extractCategoryId(productData);
      let validCategoryId = "";
      if (categoryId) {
        const categoryExists = findCategoryInTree(categoriesData.categories, categoryId);
        if (categoryExists) {
          validCategoryId = categoryId;
        }
      }

      const formValues: any = { category: validCategoryId };
      const existingFieldsMap = new Map();
      productData.customFields?.forEach((field: any) => {
        existingFieldsMap.set(field.fieldKey, field);
      });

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

      if (productData.hasVariants && productData.variants && productData.variants.length > 0) {
        let priceValue = 0;
        const priceField = existingFieldsMap.get("price");
        if (priceField && priceField.value) {
          priceValue = Number(priceField.value) || 0;
        }

        if (priceValue === 0) {
          const activeVariant = productData.variants.find((v: any) => v.isActive && v.price > 0);
          if (activeVariant) {
            priceValue = activeVariant.price;
          } else if (productData.variants[0]?.price) {
            priceValue = productData.variants[0].price;
          }
        }

        formValues.price = priceValue;

        let comparePriceValue = 0;
        const comparePriceField = existingFieldsMap.get("compareprice");
        if (comparePriceField && comparePriceField.value) {
          comparePriceValue = Number(comparePriceField.value) || 0;
        }

        if (comparePriceValue === 0) {
          const variantWithComparePrice = productData.variants.find(
            (v: any) => v.comparePrice && v.comparePrice > 0
          );
          if (variantWithComparePrice) {
            comparePriceValue = variantWithComparePrice.comparePrice;
          }
        }

        formValues.compareprice = comparePriceValue;
      }

      const imagesField = existingFieldsMap.get("images");
      const imageUrls = imagesField?.value || [];
      setExistingImages(Array.isArray(imageUrls) ? imageUrls : []);

      if (productData.keyHighlights && Array.isArray(productData.keyHighlights)) {
        setKeyHighlights(productData.keyHighlights);
      }

      if (productData.hasVariants && productData.variants) {
        const processedVariants = productData.variants.map((v: any) => {
          if (v.attributes && v.attributes._id) {
            const attrs: any = {};
            for (const [key, value] of Object.entries(v.attributes)) {
              if (key !== "_id" && key !== "__v") {
                attrs[key] = value;
              }
            }
            return { ...v, attributes: attrs };
          }
          return v;
        });

        setVariants(processedVariants);

        let fixedVariantAttributes = productData.variantAttributes || [];
        if (Array.isArray(fixedVariantAttributes) && fixedVariantAttributes.length > 0) {
          if (typeof fixedVariantAttributes[0] === "string" && fixedVariantAttributes[0].startsWith("[")) {
            try {
              fixedVariantAttributes = JSON.parse(fixedVariantAttributes[0]);
            } catch (e) {
              console.error("Error parsing variant attributes:", e);
            }
          }
        }
        setVariantAttributes(fixedVariantAttributes);
      }

      form.reset(formValues);
      setImages([]);
      setIsInitialLoadComplete(true);

      setTimeout(() => {
        form.trigger("category");
      }, 100);
    }
  }, [productData, formConfig, categoriesData?.categories?.length, allFieldsData]);

  useEffect(() => {
    if (productSpecificFields.length > 0 && productData) {
      const currentValues = form.getValues();
      form.reset(currentValues, {
        keepValues: true,
        keepErrors: false,
        keepDirty: false,
        keepIsSubmitted: false,
      });
    }
  }, [productSpecificFields]);

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);

    try {
      const imagesField = productSpecificFields.find(
        (f: ProductFieldSettings) => f.fieldKey === "images"
      );
      if (imagesField?.isRequired && existingImages.length === 0 && images.length === 0) {
        toast.error("At least one product image is required");
        setIsSubmitting(false);
        return;
      }

      // Check if product has variant fields enabled (from product-specific or global settings)
      const productHasVariantFieldsEnabled = effectiveVariantFields.length > 0;
      const hasVariantsToSave = productHasVariantFieldsEnabled && variants.length > 0;
      
      // If product originally has variants but we have no variant data now, warn user
      if (productHasVariantFieldsEnabled && variants.length === 0 && productData?.hasVariants) {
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
            const field = productSpecificFields?.find(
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

      if (existingImages.length > 0) {
        fields.images = existingImages;
      }

      formData.append("fields", JSON.stringify(fields));

      images.forEach((image) => {
        formData.append("images", image);
      });

      if (userSelectedFields.length > 0) {
        const updatedAvailableFields = userSelectedFields.map((field) => ({
          fieldKey: field.fieldKey,
          fieldName: field.fieldName,
          fieldType: field.fieldType,
          isRequired: field.isRequired,
        }));
        formData.append("availableFieldsAtCreation", JSON.stringify(updatedAvailableFields));
      }
      
      if (keyHighlights) {
        formData.append("keyHighlights", JSON.stringify(keyHighlights));
      }

      // Handle variant data update - CRITICAL: ALWAYS PRESERVE EXISTING VARIANTS
      console.log("Variant Update Debug:", {
        hasVariantsToSave,
        productHadVariants: productData?.hasVariants,
        variantsInState: variants.length,
        variantsInProduct: productData?.variants?.length || 0,
        variantAttributesInProduct: productData?.variantAttributes || [],
      });

      if (hasVariantsToSave) {
        // Product has variant fields enabled and variants configured - send new data
        console.log("✅ Saving updated variants:", { count: variants.length, attributes: variantAttributes });
        formData.append("hasVariants", "true");
        formData.append("variantAttributes", JSON.stringify(variantAttributes));
        formData.append("variants", JSON.stringify(variants));
      } else if (productData && productData.hasVariants === true) {
        // Product originally had variants - ALWAYS PRESERVE THEM
        console.log("✅ Preserving existing variants from productData:", { 
          count: productData.variants?.length || 0, 
          attributes: productData.variantAttributes || [],
          hasVariantsFlag: productData.hasVariants
        });
        formData.append("hasVariants", "true");
        formData.append("variantAttributes", JSON.stringify(productData.variantAttributes || []));
        formData.append("variants", JSON.stringify(productData.variants || []));
      } else {
        // No variants at all
        console.log("⚠️ No variants to save or preserve");
      }

      // Debug: Log what we're sending
      console.log("📤 FormData being sent to backend:");
      console.log("- hasVariants:", formData.get("hasVariants"));
      console.log("- variantAttributes:", formData.get("variantAttributes"));
      console.log("- variants:", formData.get("variants") ? "Present" : "Not sent");

      await updateProduct.mutateAsync({ id: productId, data: formData });

      toast.success("Product updated successfully!");
      router.push("/admin/products");
    } catch (error: any) {
      console.error("Product update error:", error);
      toast.error(error.response?.data?.message || "Failed to update product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push("/admin/products");
  };

  if (productError) {
    return (
      <div className="h-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex items-center justify-center p-6">
        <Card className="max-w-md w-full border-red-200 shadow-xl">
          <Alert variant="destructive" className="border-0">
            <AlertTriangle className="h-5 w-5" />
            <AlertDescription className="text-base">
              <span className="font-semibold mb-2 block">Failed to load product</span>
              <span className="text-sm block">The product could not be found or there was an error loading it.</span>
            </AlertDescription>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleCancel}
              className="mt-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Products
            </Button>
          </Alert>
        </Card>
      </div>
    );
  }

  if (productLoading || formConfig.isLoading || categoriesLoading || fieldsLoading) {
    return (
      <div className="h-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="container max-w-7xl py-6 px-4 sm:px-6 lg:px-8">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
            <Card className="border-2">
              <Skeleton className="h-[600px] w-full" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const categories = categoriesData?.categories || [];
  const effectiveFields = userSelectedFields.length > 0 ? userSelectedFields : productSpecificFields;

  const variantFieldKeys = ["size", "color", "varient", "weight", "volume"];
  const effectiveVariantFields = effectiveFields.filter(
    (field: ProductFieldSettings) => variantFieldKeys.includes(field.fieldKey)
  );

  const hasVariantFieldsEnabled = effectiveVariantFields.length > 0;
  const fieldsToMoveToVariants = hasVariantFieldsEnabled ? ["stock", "sku", "price", "compareprice"] : [];

  const effectiveBasicFields = effectiveFields.filter(
    (field: ProductFieldSettings) => {
      if (variantFieldKeys.includes(field.fieldKey)) return false;
      if (fieldsToMoveToVariants.includes(field.fieldKey)) return false;
      return true;
    }
  );

  const imagesField = effectiveFields.find(
    (field: ProductFieldSettings) => field.fieldKey === "images"
  );

  const showTabs = productData?.hasVariants || hasVariantFieldsEnabled;
  const showPriceInVariants = hasVariantFieldsEnabled && effectiveFields.some((f) => f.fieldKey === "price");
  const showStockInVariants = hasVariantFieldsEnabled && effectiveFields.some((f) => f.fieldKey === "stock");
  const showSkuInVariants = hasVariantFieldsEnabled && effectiveFields.some((f) => f.fieldKey === "sku");
  const showComparePriceInVariants = hasVariantFieldsEnabled && effectiveFields.some((f) => f.fieldKey === "compareprice");

  const formErrors = Object.keys(form.formState.errors).length > 0;
  const productName = getFieldValue("name") || "Untitled Product";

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
                      <Edit className="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold text-white">Edit Product</h1>
                      <p className="text-sm text-blue-100 mt-1">
                        Editing: {productName}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              {allAvailableFields.length > 0 && productData && (
                <ProductFieldsSelector
                  allFields={allAvailableFields}
                  selectedFields={effectiveFields}
                  onFieldsChange={(fields) => {
                    setUserSelectedFields(fields);
                  }}
                />
              )}
            </div>

            {/* Status Badges */}
            <div className="flex flex-wrap gap-2 mt-6">
              <Badge className="bg-white/20 text-white border-white/30">
                <CheckCircle className="h-3 w-3 mr-1" />
                {productData?.isActive ? "Active" : "Inactive"}
              </Badge>
              {productData?.hasVariants && (
                <Badge className="bg-white/20 text-white border-white/30">
                  <Layers className="h-3 w-3 mr-1" />
                  {productData.variants?.length || 0} Variants
                </Badge>
              )}
              <Badge className="bg-white/20 text-white border-white/30">
                <Package className="h-3 w-3 mr-1" />
                {effectiveFields.length} Fields
              </Badge>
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

        {/* Field Info Banner */}
        {productData?.availableFieldsAtCreation && (
          <Alert className="mb-4 border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 dark:border-blue-800 shadow-sm">
            <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <AlertDescription>
              <div className="text-sm space-y-2">
                <p className="font-semibold text-blue-900 dark:text-blue-100">
                  📋 Product-Specific Field Configuration
                </p>
                <p className="text-blue-800 dark:text-blue-200 text-xs">
                  This product was created with {productData.availableFieldsAtCreation.length} fields. 
                  Currently using {effectiveFields.length} fields. Click "Customize Fields" to modify.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Main Form Card */}
        <Card className="border-2 shadow-xl overflow-hidden flex-1 flex flex-col">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full">
              {formErrors && (
                <Alert variant="destructive" className="m-6 border-2 shadow-sm">
                  <AlertTriangle className="h-5 w-5" />
                  <AlertDescription className="font-medium">
                    Please fix the validation errors before submitting.
                  </AlertDescription>
                </Alert>
              )}

              {showTabs ? (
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
                      fields={effectiveBasicFields}
                      images={images}
                      setImages={setImages}
                      imagesField={imagesField}
                      existingImages={existingImages}
                      onExistingImagesChange={setExistingImages}
                      isEditMode={true}
                      productData={productData}
                    />
                    
                    {effectiveFields.some(f => f.fieldKey === "keyhighlights") && form.watch("category") && (
                      <KeyHighlightsField
                        categoryId={form.watch("category")}
                        value={keyHighlights}
                        onChange={setKeyHighlights}
                      />
                    )}
                  </TabsContent>

                  <TabsContent value="variants" className="px-4 py-4 m-0 flex-1 overflow-y-auto">
                    {productData && (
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
                        existingProduct={productData}
                        isEditMode={true}
                        selectedVariantFields={effectiveVariantFields as any}
                      />
                    )}
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="px-4 py-4 space-y-4 flex-1 overflow-y-auto">
                  <BasicProductForm
                    categories={categories}
                    fields={effectiveBasicFields}
                    images={images}
                    setImages={setImages}
                    imagesField={imagesField}
                    existingImages={existingImages}
                    onExistingImagesChange={setExistingImages}
                    isEditMode={true}
                    productData={productData}
                  />
                  
                  {effectiveFields.some(f => f.fieldKey === "keyhighlights") && form.watch("category") && (
                    <KeyHighlightsField
                      categoryId={form.watch("category")}
                      value={keyHighlights}
                      onChange={setKeyHighlights}
                    />
                  )}
                </div>
              )}

              {/* Sticky Footer with Actions */}
              <div className="sticky bottom-0 border-t-2 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 px-4 py-3 shadow-lg">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="text-destructive text-lg">*</span>
                    <span>Required fields</span>
                    {formConfig.showVariantsTab && productData?.hasVariants && variants.length === 0 && (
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
                      className="flex-1 sm:flex-none gap-2 border-2"
                    >
                      <X className="h-4 w-4" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 sm:flex-none min-w-[160px] bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 gap-2 shadow-lg"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Update Product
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
