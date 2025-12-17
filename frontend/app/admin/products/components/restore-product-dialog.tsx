// frontend/app/admin/products/components/restore-product-dialog.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRestoreProduct } from "@/hooks/use-products";
import {
  RotateCcw,
  Package,
  AlertTriangle,
  Info,
  CheckCircle,
  Clock,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import Image from "next/image";

interface RestoreProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: any;
  onSuccess?: () => void;
}

export function RestoreProductDialog({
  open,
  onOpenChange,
  product,
  onSuccess,
}: RestoreProductDialogProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const restoreProduct = useRestoreProduct();

  const handleRestore = async () => {
    if (!product) return;

    setIsConfirming(true);
    try {
      await restoreProduct.mutateAsync(product._id);
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to restore product:", error);
    } finally {
      setIsConfirming(false);
    }
  };

  if (!product) return null;

  // Helper to get field value from customFields
  const getFieldValue = (fieldKey: string) => {
    const field = product.customFields?.find(
      (f: any) => f.fieldKey === fieldKey
    );
    return field?.value;
  };

  const productName = getFieldValue("name") || "Untitled Product";
  const productImages = getFieldValue("images") || [];
  const productSku = getFieldValue("sku") || "N/A";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-green-600" />
            Restore Product
          </DialogTitle>
          <DialogDescription>
            This will restore the product and make it active again.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Product Preview */}
          <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg border">
            <div className="relative h-12 w-12 rounded-md overflow-hidden border bg-background flex-shrink-0">
              {productImages[0] ? (
                <Image
                  src={productImages[0]}
                  alt={productName}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center">
                  <Package className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="font-medium truncate">{productName}</h4>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-muted-foreground">
                  SKU: {productSku}
                </span>
                <Badge variant="destructive" className="text-xs">
                  Deleted
                </Badge>
              </div>
            </div>
          </div>

          {/* Deletion Info */}
          {product.deletedAt && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    <span className="text-sm">
                      Deleted on {formatDate(product.deletedAt)}
                    </span>
                  </div>
                  {product.deletedBy && (
                    <div className="text-sm text-muted-foreground">
                      by {product.deletedBy.name}
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Restore Information */}
          <Alert className="bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800 dark:text-green-200">
              <div className="space-y-2">
                <p className="font-medium">What happens when you restore:</p>
                <ul className="text-sm space-y-1 ml-4">
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-green-600 rounded-full"></span>
                    Product will be marked as active
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-green-600 rounded-full"></span>
                    Will appear in customer-facing listings
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-green-600 rounded-full"></span>
                    Deletion information will be cleared
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-green-600 rounded-full"></span>
                    Can be edited and managed normally
                  </li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>

          {/* Warning for potential issues */}
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium">Before restoring, please verify:</p>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Product information is still accurate</li>
                  <li>• Pricing and stock levels are correct</li>
                  <li>• Category assignment is valid</li>
                  <li>• Images and content are up to date</li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isConfirming}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRestore}
            disabled={isConfirming}
            className="bg-green-600 hover:bg-green-700"
          >
            {isConfirming ? (
              <>
                <RotateCcw className="h-4 w-4 mr-2 animate-spin" />
                Restoring...
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore Product
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
