"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Package,
  Star,
  Eye,
  Trash2,
  Edit,
  AlertTriangle,
  ImageIcon,
  Tag,
  Clock,
  UserCheck,
  Palette,
  Sparkles,
  EyeOff,
  Layers,
  X,
  Calendar,
  TrendingUp,
  Info,
} from "lucide-react";
import Image from "next/image";
import { formatDate, cn } from "@/lib/utils";
import { PriceDisplay } from "@/components/ui/price-display";
import { useState } from "react";

interface ProductDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: any | null;
  onEdit?: (product: any) => void;
  onDelete?: (product: any) => void;
  onRestore?: (product: any) => void;
}

export function ProductDetailsDialog({
  open,
  onOpenChange,
  product,
  onEdit,
  onDelete,
  onRestore,
}: ProductDetailsDialogProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  if (!open || !product) return null;

  // Helper functions
  const getFieldValue = (fieldKey: string) => {
    const field = product?.customFields?.find((f: any) => f.fieldKey === fieldKey);
    return field?.value;
  };

  const getCategoryDisplay = () => {
    if (product.categoryInfo?.path) {
      return product.categoryInfo.path;
    }
    if (product.categoryInfo?.name) {
      return product.categoryInfo.name;
    }
    return "Uncategorized";
  };

  const images = getFieldValue("images") || [];
  const name = getFieldValue("name") || "Untitled Product";
  const price = getFieldValue("price") || 0;
  const comparePrice = getFieldValue("compareprice");
  const description = getFieldValue("description");
  const colors = getFieldValue("color") || [];
  
  // For products with variants, SKU and stock come from variants
  // For simple products, SKU comes from custom fields
  const hasVariants = product?.hasVariants || false;
  const variants = product?.variants || [];
  const simpleSku = getFieldValue("sku") || "N/A";
  const simpleStock = getFieldValue("stock");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] p-0 flex flex-col">
        <div className="overflow-y-auto flex-1">
          {/* Header with Gradient */}
          <div className="relative flex-shrink-0 overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 p-6 text-white sticky top-0 z-10">
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                  <Package className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-bold text-white">
                    {name}
                  </DialogTitle>
                  <DialogDescription className="text-blue-100 mt-1">
                    {hasVariants ? (
                      <span>Multiple SKUs (see variants below)</span>
                    ) : (
                      <span>SKU: {simpleSku}</span>
                    )}
                  </DialogDescription>
                </div>
              </div>

              {/* Quick Info Bar */}
              <div className="flex flex-wrap gap-2 mt-4">
                <Badge className={cn(
                  "text-white border-white/30",
                  product.isDeleted
                    ? "bg-red-500/80"
                    : product.isActive
                    ? "bg-green-500/80"
                    : "bg-orange-500/80"
                )}>
                  {product.isDeleted ? (
                    <>
                      <Trash2 className="h-3 w-3 mr-1" />
                      Deleted
                    </>
                  ) : product.isActive ? (
                    <>
                      <Sparkles className="h-3 w-3 mr-1" />
                      Active
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3 mr-1" />
                      Inactive
                    </>
                  )}
                </Badge>

                {hasVariants && (
                  <Badge className="bg-white/20 text-white border-white/30">
                    <Layers className="h-3 w-3 mr-1" />
                    {variants.length} Variants
                  </Badge>
                )}

                <Badge className="bg-white/20 text-white border-white/30">
                  <Tag className="h-3 w-3 mr-1" />
                  {getCategoryDisplay().split(" > ").pop()}
                </Badge>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 ml-4">
              {product.isDeleted && onRestore && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onRestore(product)}
                  className="h-8"
                >
                  <TrendingUp className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Restore</span>
                </Button>
              )}

              {!product.isDeleted && onEdit && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onEdit(product)}
                  className="h-8"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
              )}

              {onDelete && (
                <Button
                  size="sm"
                  variant={product.isDeleted ? "destructive" : "secondary"}
                  onClick={() => onDelete(product)}
                  className="h-8"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">
                    {product.isDeleted ? "Permanent" : "Delete"}
                  </span>
                </Button>
              )}

              <Button
                size="sm"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                className="h-8 hover:bg-white/20 text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 p-6 space-y-6">
            {/* Deleted Warning */}
            {product.isDeleted && (
              <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800 dark:text-red-200">
                  <p className="font-medium">This product has been deleted</p>
                  {product.deletedAt && (
                    <p className="text-sm mt-1">
                      Deleted on {formatDate(product.deletedAt)}
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column - Images */}
              <div className="space-y-4">
                <Card className="border-2">
                  <CardContent className="p-4">
                    {images.length > 0 ? (
                      <div className="space-y-4">
                        {/* Main Image */}
                        <div className="relative aspect-square w-full rounded-lg overflow-hidden border-2 bg-muted">
                          <Image
                            src={images[selectedImageIndex]}
                            alt={name}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 50vw"
                          />
                        </div>

                        {/* Thumbnails */}
                        {images.length > 1 && (
                          <div className="flex gap-2 flex-wrap">
                            {images.map((img: string, index: number) => (
                              <button
                                key={index}
                                onClick={() => setSelectedImageIndex(index)}
                                className={cn(
                                  "relative h-16 w-16 rounded-lg overflow-hidden border-2 transition-all",
                                  index === selectedImageIndex
                                    ? "border-primary ring-2 ring-primary/20"
                                    : "border-muted hover:border-primary/50"
                                )}
                              >
                                <Image
                                  src={img}
                                  alt={`${name} ${index + 1}`}
                                  fill
                                  className="object-cover"
                                  sizes="64px"
                                />
                              </button>
                            ))}
                          </div>
                        )}

                        <p className="text-center text-sm text-muted-foreground">
                          {selectedImageIndex + 1} of {images.length}
                        </p>
                      </div>
                    ) : (
                      <div className="aspect-square flex flex-col items-center justify-center bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 rounded-lg">
                        <ImageIcon className="h-16 w-16 text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">No images available</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Colors */}
                {colors.length > 0 && (
                  <Card className="border-2">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Palette className="h-4 w-4 text-muted-foreground" />
                        <h3 className="font-semibold">Available Colors</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {colors.map((color: string, index: number) => {
                          const colorOption = product.colorOptions?.find(
                            (opt: any) => opt.value === color
                          );
                          return (
                            <TooltipProvider key={index}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center gap-2 bg-muted border rounded-lg px-3 py-2">
                                    <div
                                      className="w-6 h-6 rounded-full border-2"
                                      style={{
                                        backgroundColor: colorOption?.colorValue || "#000",
                                      }}
                                    />
                                    <span className="text-sm font-medium">
                                      {colorOption?.label || color}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{colorOption?.colorValue || color}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Right Column - Details */}
              <div className="space-y-4">
                {/* Price Card */}
                <Card className="border-2 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20">
                  <CardContent className="p-6">
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Price</p>
                        <div className="flex items-baseline gap-3">
                          <div className="text-3xl font-bold">
                            <PriceDisplay 
                              price={price}
                              comparePrice={comparePrice}
                              size="xl"
                              showTax={false}
                              className="text-blue-600 dark:text-blue-400"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Rating */}
                      <div className="flex items-center gap-2 pt-3 border-t">
                        <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                        <span className="text-lg font-semibold">
                          {product.ratings?.toFixed(1) || "0.0"}
                        </span>
                        <span className="text-muted-foreground">
                          ({product.numOfReviews || 0} reviews)
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Category & Info */}
                <Card className="border-2">
                  <CardContent className="p-6 space-y-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">Category</p>
                      </div>
                      <Badge variant="outline" className="text-sm">
                        {getCategoryDisplay()}
                      </Badge>
                    </div>

                    {!hasVariants && (
                      <>
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Package className="h-4 w-4 text-muted-foreground" />
                            <p className="text-sm font-medium">SKU</p>
                          </div>
                          <code className="text-sm bg-muted px-2 py-1 rounded">
                            {simpleSku}
                          </code>
                        </div>

                        {simpleStock !== undefined && simpleStock !== null && (
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <Package className="h-4 w-4 text-muted-foreground" />
                              <p className="text-sm font-medium">Stock</p>
                            </div>
                            <Badge
                              variant={
                                simpleStock === 0
                                  ? "destructive"
                                  : simpleStock <= 10
                                  ? "secondary"
                                  : "default"
                              }
                              className="font-mono"
                            >
                              {simpleStock}
                            </Badge>
                          </div>
                        )}
                      </>
                    )}

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <UserCheck className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">Created By</p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {product.createdBy?.name || "Unknown"}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">Created</p>
                      </div>
                      <p className="text-sm text-muted-foreground font-mono">
                        {formatDate(product.createdAt)}
                      </p>
                    </div>

                    {product.updatedAt && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <p className="text-sm font-medium">Last Updated</p>
                        </div>
                        <p className="text-sm text-muted-foreground font-mono">
                          {formatDate(product.updatedAt)}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Description */}
                {description && (
                  <Card className="border-2">
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-3">Description</h3>
                      <div className="bg-muted/50 rounded-lg p-4 border">
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">
                          {description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            {/* Variants Section */}
            {hasVariants && variants.length > 0 && (
              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Layers className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-semibold">Product Variants</h3>
                    <Badge variant="secondary">
                      {variants.length} variants
                    </Badge>
                  </div>

                  <Alert className="mb-4 bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800">
                    <Info className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800 dark:text-blue-200 text-sm">
                      This product has variants. Each variant has its own SKU and stock level.
                    </AlertDescription>
                  </Alert>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {variants.map((variant: any, index: number) => (
                      <Card key={variant.variantId || index} className="border">
                        <CardContent className="p-4">
                          <div className="space-y-3">
                            {/* Variant Attributes */}
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(variant.attributes || {}).map(
                                ([key, value]: [string, any]) => (
                                  <Badge
                                    key={key}
                                    variant="outline"
                                    className="text-xs bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20"
                                  >
                                    {key}: {value}
                                  </Badge>
                                )
                              )}
                            </div>

                            {/* Variant SKU */}
                            {variant.sku && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">SKU</p>
                                <code className="text-xs bg-muted px-2 py-1 rounded block">
                                  {variant.sku}
                                </code>
                              </div>
                            )}

                            {/* Variant Price */}
                            {variant.price !== undefined && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Price</p>
                                <div className="font-semibold">
                                  <PriceDisplay
                                    price={variant.price}
                                    size="sm"
                                    showTax={false}
                                    className="text-blue-600 dark:text-blue-400"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Variant Stock */}
                            {variant.stock !== undefined && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Stock</p>
                                <Badge
                                  variant={
                                    variant.stock === 0
                                      ? "destructive"
                                      : variant.stock <= 10
                                      ? "secondary"
                                      : "default"
                                  }
                                  className="font-mono"
                                >
                                  {variant.stock}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Additional Product Fields */}
            {product.customFields && product.customFields.length > 0 && (
              <Card className="border-2">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Additional Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {product.customFields
                      .filter(
                        (field: any) =>
                          !["name", "price", "compareprice", "sku", "description", "images", "color"].includes(
                            field.fieldKey
                          )
                      )
                      .map((field: any) => (
                        <div key={field.fieldKey} className="space-y-2">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">{field.fieldName}</p>
                            <Badge variant="outline" className="text-xs">
                              {field.fieldType}
                            </Badge>
                          </div>
                          <div className="bg-muted/50 rounded-lg p-3 border">
                            <p className="text-sm break-words">
                              {field.value !== null && field.value !== undefined
                                ? Array.isArray(field.value)
                                  ? field.value.join(", ")
                                  : String(field.value)
                                : "Not set"}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}
        </div>
      </div>
      </DialogContent>
    </Dialog>
  );
}
