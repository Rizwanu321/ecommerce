// frontend/app/admin/analytics/stock/components/ManualStockAdjustment.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Plus, Minus, Edit3 } from "lucide-react";

interface ManualStockAdjustmentProps {
  product: any;
  variant?: any;
  onSuccess?: () => void;
}

export function ManualStockAdjustment({
  product,
  variant,
  onSuccess,
}: ManualStockAdjustmentProps) {
  const [open, setOpen] = useState(false);
  const [adjustmentType, setAdjustmentType] = useState<
    "add" | "subtract" | "set"
  >("add");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  const queryClient = useQueryClient();

  const adjustStock = useMutation({
    mutationFn: async (data: any) => {
      if (variant) {
        return api.put(`/products/${product._id}/variants/stock`, {
          variants: [
            {
              variantId: variant.variantId,
              stock: data.newStock,
            },
          ],
          reason: data.reason,
          notes: data.notes,
        });
      } else {
        return api.put(`/products/${product._id}/stock`, {
          stock: data.quantity,
          adjustmentType: data.adjustmentType,
          reason: data.reason,
          notes: data.notes,
        });
      }
    },
    onSuccess: () => {
      toast.success("Stock adjusted successfully");
      queryClient.invalidateQueries({ queryKey: ["stock-analytics"] });
      queryClient.invalidateQueries({ queryKey: ["stock-history"] });
      setOpen(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to adjust stock");
    },
  });

  const handleSubmit = () => {
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty < 0) {
      toast.error("Please enter a valid quantity");
      return;
    }

    if (!reason) {
      toast.error("Please provide a reason for the adjustment");
      return;
    }

    let adjustmentData: any = {
      quantity: qty,
      adjustmentType,
      reason,
      notes,
    };

    if (variant) {
      const currentStock = variant.stock || 0;
      let newStock = qty;

      if (adjustmentType === "add") {
        newStock = currentStock + qty;
      } else if (adjustmentType === "subtract") {
        newStock = Math.max(0, currentStock - qty);
      }

      adjustmentData.newStock = newStock;
    }

    adjustStock.mutate(adjustmentData);
  };

  const currentStock = variant ? variant.stock : product.stockInfo?.value || 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Edit3 className="h-4 w-4" />
          Adjust Stock
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Manual Stock Adjustment</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Current Stock Display */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Current Stock
              </span>
              <span className="text-2xl font-bold">{currentStock}</span>
            </div>
            {variant && (
              <div className="mt-2 flex gap-1">
                {Object.entries(variant.attributes || {}).map(
                  ([key, value]) => (
                    <span
                      key={key}
                      className="text-xs bg-background px-2 py-1 rounded"
                    >
                      {key}: {String(value)}
                    </span>
                  )
                )}
              </div>
            )}
          </div>

          {/* Adjustment Type */}
          <div className="space-y-2">
            <Label>Adjustment Type</Label>
            <Select
              value={adjustmentType}
              onValueChange={(v: any) => setAdjustmentType(v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">
                  <div className="flex items-center gap-2">
                    <Plus className="h-4 w-4 text-green-600" />
                    Add Stock
                  </div>
                </SelectItem>
                <SelectItem value="subtract">
                  <div className="flex items-center gap-2">
                    <Minus className="h-4 w-4 text-red-600" />
                    Remove Stock
                  </div>
                </SelectItem>
                <SelectItem value="set">
                  <div className="flex items-center gap-2">
                    <Edit3 className="h-4 w-4 text-blue-600" />
                    Set Stock To
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label>
              {adjustmentType === "set" ? "New Stock Value" : "Quantity"}
            </Label>
            <Input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={
                adjustmentType === "set"
                  ? "Enter new stock value"
                  : "Enter quantity"
              }
              min="0"
            />
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label>
              Reason <span className="text-red-500">*</span>
            </Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inventory_count">
                  Physical Inventory Count
                </SelectItem>
                <SelectItem value="damaged">Damaged Goods</SelectItem>
                <SelectItem value="lost">Lost/Missing Items</SelectItem>
                <SelectItem value="returned">Customer Return</SelectItem>
                <SelectItem value="supplier_delivery">
                  Supplier Delivery
                </SelectItem>
                <SelectItem value="correction">Stock Correction</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Additional Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional details..."
              rows={3}
            />
          </div>

          {/* Preview */}
          {quantity && (
            <div className="bg-blue-50 dark:bg-blue-950/20 rounded-lg p-4">
              <div className="text-sm font-medium mb-1">Preview</div>
              <div className="text-sm text-muted-foreground">
                Stock will change from{" "}
                <span className="font-mono font-bold">{currentStock}</span> to{" "}
                <span className="font-mono font-bold">
                  {adjustmentType === "add"
                    ? currentStock + parseInt(quantity)
                    : adjustmentType === "subtract"
                    ? Math.max(0, currentStock - parseInt(quantity))
                    : parseInt(quantity)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!quantity || !reason || adjustStock.isPending}
          >
            {adjustStock.isPending ? "Adjusting..." : "Confirm Adjustment"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
