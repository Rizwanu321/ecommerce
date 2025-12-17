// frontend/app/admin/products/components/enhanced-delete-product-dialog.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertTriangle,
  Trash2,
  RotateCcw,
  Zap,
  Package,
  Calendar,
  User,
} from "lucide-react";
import {
  useDeleteProduct,
  useRestoreProduct,
  usePermanentDeleteProduct,
} from "@/hooks/use-products";
import { formatDate } from "@/lib/utils";
import Image from "next/image";

interface EnhancedDeleteProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: any;
  onSuccess?: () => void;
}

export function EnhancedDeleteProductDialog({
  open,
  onOpenChange,
  product,
  onSuccess,
}: EnhancedDeleteProductDialogProps) {
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [permanentDeleteConfirmed, setPermanentDeleteConfirmed] =
    useState(false);

  const deleteProductMutation = useDeleteProduct();
  const restoreProductMutation = useRestoreProduct();
  const permanentDeleteMutation = usePermanentDeleteProduct();

  // Reset state when dialog closes
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setDeleteConfirmed(false);
      setPermanentDeleteConfirmed(false);
    }
    onOpenChange(newOpen);
  };

  // Helper to get field value
  const getFieldValue = (fieldKey: string) => {
    const field = product?.customFields?.find(
      (f: any) => f.fieldKey === fieldKey
    );
    return field?.value;
  };

  const productName = getFieldValue("name") || "Untitled Product";
  const productImages = getFieldValue("images") || [];
  const productSku = getFieldValue("sku") || "N/A";

  const handleSoftDelete = async () => {
    if (!product?._id || !deleteConfirmed) return;

    try {
      await deleteProductMutation.mutateAsync(product._id);
      onSuccess?.();
      handleOpenChange(false);
    } catch (error) {
      console.error("Failed to delete product:", error);
    }
  };

  const handleRestore = async () => {
    if (!product?._id) return;

    try {
      await restoreProductMutation.mutateAsync(product._id);
      onSuccess?.();
      handleOpenChange(false);
    } catch (error) {
      console.error("Failed to restore product:", error);
    }
  };

  const handlePermanentDelete = async () => {
    if (!product?._id || !permanentDeleteConfirmed) return;

    try {
      await permanentDeleteMutation.mutateAsync(product._id);
      onSuccess?.();
      handleOpenChange(false);
    } catch (error) {
      console.error("Failed to permanently delete product:", error);
    }
  };

  if (!product) return null;

  const isDeleted = product.isDeleted;
  const isLoading =
    deleteProductMutation.isPending ||
    restoreProductMutation.isPending ||
    permanentDeleteMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isDeleted ? (
              <>
                <Zap className="h-5 w-5 text-destructive" />
                Permanently Delete Product
              </>
            ) : (
              <>
                <Trash2 className="h-5 w-5 text-orange-600" />
                Delete Product
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Product Preview */}
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
            <div className="relative h-12 w-12 rounded-md overflow-hidden border flex-shrink-0">
              {productImages[0] ? (
                <Image
                  src={productImages[0]}
                  alt={productName}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="h-full w-full bg-muted flex items-center justify-center">
                  <Package className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{productName}</p>
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground">
                  SKU: {productSku}
                </p>
                <Badge
                  variant={isDeleted ? "destructive" : "outline"}
                  className="text-xs"
                >
                  {isDeleted ? "Deleted" : "Active"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Deleted Product Info */}
          {isDeleted && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-1">
                  <p className="font-medium">This product is already deleted</p>
                  {product.deletedBy && (
                    <div className="text-sm flex items-center gap-1">
                      <User className="h-3 w-3" />
                      Deleted by {product.deletedBy.name}
                    </div>
                  )}
                  {product.deletedAt && (
                    <div className="text-sm flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(product.deletedAt)}
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {!isDeleted ? (
            // Soft Delete Section
            <div className="space-y-3">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">
                      This action will soft delete the product
                    </p>
                    <ul className="text-sm space-y-1 ml-4">
                      <li>• Product will be hidden from customers</li>
                      <li>• Product will be marked as inactive</li>
                      <li>• Product data will be preserved</li>
                      <li>• Product can be restored later</li>
                    </ul>
                  </div>
                </AlertDescription>
              </Alert>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="delete-confirm"
                  checked={deleteConfirmed}
                  onCheckedChange={(checked) =>
                    setDeleteConfirmed(checked as boolean)
                  }
                />
                <label
                  htmlFor="delete-confirm"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  I understand this will soft delete the product
                </label>
              </div>
            </div>
          ) : (
            // Permanent Delete or Restore Section
            <div className="space-y-4">
              {/* Restore Option */}
              <Alert>
                <RotateCcw className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">
                      You can restore or permanently delete this product
                    </p>
                    <ul className="text-sm space-y-1 ml-4">
                      <li>
                        • <strong>Restore:</strong> Make the product active
                        again
                      </li>
                      <li>
                        • <strong>Permanent Delete:</strong> Remove all data
                        forever
                      </li>
                    </ul>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Permanent Delete Warning */}
              <Alert variant="destructive">
                <Zap className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">
                      Permanent deletion cannot be undone!
                    </p>
                    <ul className="text-sm space-y-1 ml-4">
                      <li>• All product data will be permanently removed</li>
                      <li>• Product images will be deleted from storage</li>
                      <li>• All reviews and ratings will be deleted</li>
                      <li>• This action cannot be reversed</li>
                    </ul>
                  </div>
                </AlertDescription>
              </Alert>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="permanent-delete-confirm"
                  checked={permanentDeleteConfirmed}
                  onCheckedChange={(checked) =>
                    setPermanentDeleteConfirmed(checked as boolean)
                  }
                />
                <label
                  htmlFor="permanent-delete-confirm"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  I understand this will permanently delete all product data
                </label>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <div className="flex items-center gap-2 w-full">
            <Button
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isLoading}
              className="flex-1"
            >
              Cancel
            </Button>

            {!isDeleted ? (
              // Soft Delete Button
              <Button
                variant="destructive"
                onClick={handleSoftDelete}
                disabled={!deleteConfirmed || isLoading}
                className="flex-1"
              >
                {deleteProductMutation.isPending ? (
                  "Deleting..."
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Product
                  </>
                )}
              </Button>
            ) : (
              // Restore and Permanent Delete Buttons
              <div className="flex gap-2 flex-1">
                <Button
                  variant="outline"
                  onClick={handleRestore}
                  disabled={isLoading}
                  className="flex-1"
                >
                  {restoreProductMutation.isPending ? (
                    "Restoring..."
                  ) : (
                    <>
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Restore
                    </>
                  )}
                </Button>

                <Button
                  variant="destructive"
                  onClick={handlePermanentDelete}
                  disabled={!permanentDeleteConfirmed || isLoading}
                  className="flex-1"
                >
                  {permanentDeleteMutation.isPending ? (
                    "Deleting..."
                  ) : (
                    <>
                      <Zap className="h-4 w-4 mr-2" />
                      Delete Forever
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
