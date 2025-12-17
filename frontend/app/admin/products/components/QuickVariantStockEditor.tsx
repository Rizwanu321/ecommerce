// frontend/app/admin/products/components/QuickVariantStockEditor.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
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
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { 
  Edit3, 
  Save, 
  Package, 
  AlertCircle,
  TrendingUp,
  X,
  Sparkles,
  Layers
} from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface QuickVariantStockEditorProps {
  product: any;
  onSuccess?: () => void;
}

export function QuickVariantStockEditor({
  product,
  onSuccess,
}: QuickVariantStockEditorProps) {
  const [open, setOpen] = useState(false);
  const [variants, setVariants] = useState(product?.variants || []);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const updateStock = (index: number, newStock: number) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], stock: newStock };
    setVariants(updated);
    setHasChanges(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await api.put(`/products/${product._id}/variants/stock`, {
        variants: variants.map((v: any) => ({
          variantId: v.variantId,
          stock: v.stock,
        })),
      });

      toast.success("Variant stock updated successfully");
      setOpen(false);
      setHasChanges(false);
      onSuccess?.();
    } catch (error) {
      toast.error("Failed to update stock");
    } finally {
      setIsSaving(false);
    }
  };

  const getVariantLabel = (variant: any) => {
    return Object.entries(variant.attributes)
      .map(([key, value]) => `${key}: ${value}`)
      .join(", ");
  };

  const getTotalStock = () => {
    return variants.reduce((sum: number, v: any) => sum + (v.stock || 0), 0);
  };

  const getLowStockCount = () => {
    return variants.filter((v: any) => v.stock > 0 && v.stock <= 10).length;
  };

  const getOutOfStockCount = () => {
    return variants.filter((v: any) => v.stock === 0).length;
  };

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { variant: "destructive", label: "Out of Stock", color: "text-red-600" };
    if (stock <= 10) return { variant: "secondary", label: "Low Stock", color: "text-yellow-600" };
    return { variant: "default", label: "In Stock", color: "text-green-600" };
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-7 w-7 p-0 hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-950 transition-colors"
        >
          <Edit3 className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 rounded-lg">
              <Layers className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1">
              <DialogTitle className="text-2xl">Manage Variant Stock</DialogTitle>
              <DialogDescription className="text-sm mt-1">
                Update stock levels for all product variants
              </DialogDescription>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  <Package className="h-3 w-3 mr-1" />
                  {product?.customFields?.find((f: any) => f.fieldKey === "name")?.value || "Product"}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {variants.length} variants
                </Badge>
              </div>
            </div>
          </div>

          {/* Stock Summary Cards */}
          <div className="grid grid-cols-3 gap-3 pt-3 border-t">
            <Card className="border-2">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-100 dark:bg-blue-950 rounded-lg">
                    <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Stock</p>
                    <p className="text-lg font-bold text-blue-600">{getTotalStock()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-yellow-100 dark:bg-yellow-950 rounded-lg">
                    <TrendingUp className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Low Stock</p>
                    <p className="text-lg font-bold text-yellow-600">{getLowStockCount()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-red-100 dark:bg-red-950 rounded-lg">
                    <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Out of Stock</p>
                    <p className="text-lg font-bold text-red-600">{getOutOfStockCount()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </DialogHeader>

        {/* Variants Table */}
        <div className="flex-1 overflow-auto border rounded-lg mt-4">
          <Table>
            <TableHeader className="sticky top-0 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 z-10">
              <TableRow>
                <TableHead className="font-semibold">Variant</TableHead>
                <TableHead className="font-semibold">SKU</TableHead>
                <TableHead className="font-semibold text-center">Current Stock</TableHead>
                <TableHead className="font-semibold">New Stock</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variants.map((variant: any, index: number) => {
                const stockStatus = getStockStatus(variant.stock);
                return (
                  <TableRow 
                    key={variant.variantId} 
                    className={cn(
                      "transition-colors hover:bg-accent/50",
                      variant.stock === 0 && "bg-red-50/30 dark:bg-red-950/10"
                    )}
                  >
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {Object.entries(variant.attributes).map(
                          ([key, value]: [string, any]) => (
                            <Badge
                              key={key}
                              variant="outline"
                              className="text-xs bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20"
                            >
                              <span className="font-medium">{key}:</span>
                              <span className="ml-1">{value}</span>
                            </Badge>
                          )
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">
                        {variant.sku}
                      </code>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={stockStatus.variant as any}
                        className="font-mono font-semibold min-w-[60px]"
                      >
                        {variant.stock}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={variant.stock}
                        onChange={(e) =>
                          updateStock(index, parseInt(e.target.value) || 0)
                        }
                        className="w-28 h-9 text-center font-semibold border-2 focus:border-primary"
                        min="0"
                      />
                    </TableCell>
                    <TableCell>
                      <div className={cn("text-xs font-medium flex items-center gap-1", stockStatus.color)}>
                        {variant.stock === 0 ? (
                          <AlertCircle className="h-3 w-3" />
                        ) : variant.stock <= 10 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        {stockStatus.label}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-4 pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {hasChanges && (
              <span className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                <AlertCircle className="h-4 w-4" />
                You have unsaved changes
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setOpen(false);
                setVariants(product?.variants || []);
                setHasChanges(false);
              }}
              className="gap-2"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button 
              onClick={handleSave} 
              disabled={isSaving || !hasChanges}
              className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
