// frontend/app/admin/products/components/BasicProductForm.tsx
"use client";

import { useFormContext } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { CategorySelect } from "./category-select";
import { ImprovedImageUpload } from "./image-upload";
import { ImprovedDynamicField } from "./dynamic-field";
import {
  Tag,
  ImageIcon,
  FileText,
  DollarSign,
  Package,
  Info,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface BasicProductFormProps {
  categories: any[];
  fields: any[];
  images: File[];
  setImages: (images: File[]) => void;
  imagesField?: any;
  existingImages?: string[];
  onExistingImagesChange?: (images: string[]) => void;
  isEditMode?: boolean;
  productData?: any;
}

export function BasicProductForm({
  categories,
  fields,
  images,
  setImages,
  imagesField,
  existingImages = [],
  onExistingImagesChange,
  isEditMode = false,
  productData,
}: BasicProductFormProps) {
  const form = useFormContext();

  if (!form) {
    throw new Error("BasicProductForm must be used within a Form provider");
  }

  // Group fields by category
  const essentialFields = ["name", "sku", "description"];
  const pricingFields = ["price", "compareprice"];
  // Exclude images and keyhighlights as they have their own dedicated components
  const specialFields = ["images", "keyhighlights"];
  const otherFields = fields.filter(
    (f) => ![...essentialFields, ...pricingFields, ...specialFields].includes(f.fieldKey)
  );

  const totalImages = existingImages.length + images.length;

  return (
    <div className="space-y-4">
      {/* Category Selection Card */}
      <Card className="border-2 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 px-4 py-3 border-b">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Tag className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Category</h3>
              <p className="text-xs text-muted-foreground">Select the category for this product</p>
            </div>
          </div>
        </div>
        <CardContent className="p-6">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium">
                  Product Category <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <CategorySelect
                    categories={categories}
                    value={field.value || ""}
                    onValueChange={(value) => field.onChange(value)}
                    placeholder="Select a category for your product"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </CardContent>
      </Card>

      {/* Product Images Card */}
      {imagesField && (
        <Card className="border-2 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 px-4 py-3 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-500/10 rounded-lg">
                  <ImageIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Product Images</h3>
                  <p className="text-xs text-muted-foreground">Upload high-quality product images</p>
                </div>
              </div>
              <Badge variant={totalImages > 0 ? "default" : "secondary"} className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                {totalImages} / 5
              </Badge>
            </div>
          </div>
          <CardContent className="p-6">
            <ImprovedImageUpload
              images={images}
              onImagesChange={setImages}
              existingImages={existingImages}
              onExistingImagesChange={onExistingImagesChange}
              maxImages={5}
              isRequired={imagesField.isRequired}
              disabled={false}
            />
            {imagesField.isRequired && totalImages === 0 && (
              <Alert className="mt-4 border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
                <Info className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
                  At least one image is required for this product
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Essential Information Card */}
      {fields.filter((f) => essentialFields.includes(f.fieldKey)).length > 0 && (
        <Card className="border-2 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 px-4 py-3 border-b">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Essential Information</h3>
                <p className="text-xs text-muted-foreground">Core product details and description</p>
              </div>
            </div>
          </div>
          <CardContent className="p-4 space-y-4">
            {fields
              .filter((f) => essentialFields.includes(f.fieldKey))
              .sort((a, b) => {
                const order = ["name", "sku", "description"];
                return order.indexOf(a.fieldKey) - order.indexOf(b.fieldKey);
              })
              .map((field) => (
                <ImprovedDynamicField
                  key={field.fieldKey}
                  field={field}
                  form={form}
                  className="space-y-3"
                />
              ))}
          </CardContent>
        </Card>
      )}

      {/* Pricing Information Card */}
      {fields.filter((f) => pricingFields.includes(f.fieldKey)).length > 0 && (
        <Card className="border-2 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 px-4 py-3 border-b">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Pricing</h3>
                <p className="text-xs text-muted-foreground">Set the price for this product</p>
              </div>
            </div>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {fields
                .filter((f) => pricingFields.includes(f.fieldKey))
                .sort((a, b) => {
                  return pricingFields.indexOf(a.fieldKey) - pricingFields.indexOf(b.fieldKey);
                })
                .map((field) => (
                  <ImprovedDynamicField
                    key={field.fieldKey}
                    field={field}
                    form={form}
                    className="space-y-3"
                  />
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Additional Details Card */}
      {otherFields.length > 0 && (
        <Card className="border-2 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-950/20 dark:to-yellow-950/20 px-4 py-3 border-b">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <Package className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Additional Details</h3>
                <p className="text-xs text-muted-foreground">Extra product specifications and attributes</p>
              </div>
            </div>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {otherFields
                .sort((a, b) => a.order - b.order)
                .map((field) => (
                  <ImprovedDynamicField
                    key={field.fieldKey}
                    field={field}
                    form={form}
                    className="space-y-3"
                  />
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
