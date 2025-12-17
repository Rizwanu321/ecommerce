// frontend/app/admin/products/components/ManualVariantRow.tsx
"use client";

import { useState } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";

interface ManualVariantRowProps {
  missingVariants: any[];
  filteredAttributes: any[];
  showSkuField: boolean;
  showStockField: boolean;
  showPriceField: boolean;
  showComparePriceField: boolean;
  basePrice: number;
  comparePrice: number;
  onAdd: (variant: any) => void;
  onCancel: () => void;
  getAttributeLabel: (key: string, value: string) => string;
  getAttributeColor: (key: string, value: string) => string | null;
}

export function ManualVariantRow({
  missingVariants,
  filteredAttributes,
  showSkuField,
  showStockField,
  showPriceField,
  showComparePriceField,
  basePrice,
  comparePrice,
  onAdd,
  onCancel,
  getAttributeLabel,
  getAttributeColor,
}: ManualVariantRowProps) {
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [sku, setSku] = useState("");
  const [stock, setStock] = useState(0);
  const [price, setPrice] = useState(basePrice);
  const [comparePriceValue, setComparePriceValue] = useState(comparePrice);

  const selectedVariant = missingVariants.find(
    (v) => v.variantId === selectedVariantId
  );

  // Update SKU when variant is selected
  const handleVariantSelect = (variantId: string) => {
    setSelectedVariantId(variantId);
    const variant = missingVariants.find((v) => v.variantId === variantId);
    if (variant) {
      setSku(variant.suggestedSku);
    }
  };

  const handleAdd = () => {
    if (!selectedVariant) return;

    // Pass all the values exactly as entered
    onAdd({
      variantId: selectedVariant.variantId,
      attributes: selectedVariant.attributes,
      sku: showSkuField ? sku : "",
      stock: showStockField ? stock : undefined,
      price: showPriceField ? price : undefined,
      comparePrice: showComparePriceField ? comparePriceValue : undefined,
      isActive: true,
    });

    // Reset form
    setSelectedVariantId("");
    setSku("");
    setStock(0);
    setPrice(basePrice);
    setComparePriceValue(comparePrice);
  };

  const formatVariantOption = (variant: any) => {
    return Object.entries(variant.attributes)
      .map(([key, value]) => {
        const attr = filteredAttributes.find(
          (a: any) => a.attributeKey === key
        );
        const label = attr?.attributeName || key;
        const displayValue = getAttributeLabel(key, value as string);
        return `${label}: ${displayValue}`;
      })
      .join(", ");
  };

  return (
    <TableRow className="bg-muted/50">
      <TableCell>
        <Select value={selectedVariantId} onValueChange={handleVariantSelect}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a variant to add" />
          </SelectTrigger>
          <SelectContent>
            {missingVariants.map((variant) => (
              <SelectItem key={variant.variantId} value={variant.variantId}>
                <div className="flex items-center gap-2">
                  {Object.entries(variant.attributes).map(
                    ([key, value]: [string, any]) => {
                      const color = getAttributeColor(key, value);
                      if (key === "color" && color) {
                        return (
                          <div key={key} className="flex items-center gap-1">
                            <div
                              className="w-3 h-3 rounded-full border"
                              style={{
                                backgroundColor: color,
                                borderColor:
                                  color === "#FFFFFF"
                                    ? "#e5e5e5"
                                    : "transparent",
                              }}
                            />
                          </div>
                        );
                      }
                      return null;
                    }
                  )}
                  <span>{formatVariantOption(variant)}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>

      {showSkuField && (
        <TableCell>
          <Input
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="w-32"
            placeholder="SKU"
            disabled={!selectedVariantId}
          />
        </TableCell>
      )}

      {showStockField && (
        <TableCell>
          <Input
            type="number"
            value={stock}
            onChange={(e) => setStock(parseInt(e.target.value) || 0)}
            className="w-20"
            placeholder="0"
            min="0"
            disabled={!selectedVariantId}
          />
        </TableCell>
      )}

      {showPriceField && (
        <TableCell>
          <Input
            type="number"
            value={price}
            onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
            className="w-24"
            min="0"
            step="0.01"
            disabled={!selectedVariantId}
          />
        </TableCell>
      )}

      {showComparePriceField && (
        <TableCell>
          <Input
            type="number"
            value={comparePriceValue}
            onChange={(e) =>
              setComparePriceValue(parseFloat(e.target.value) || 0)
            }
            className="w-24"
            min="0"
            step="0.01"
            placeholder="0.00"
            disabled={!selectedVariantId}
          />
        </TableCell>
      )}

      <TableCell>
        <span className="text-sm text-muted-foreground">Active</span>
      </TableCell>

      <TableCell>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleAdd}
            disabled={!selectedVariantId || (showSkuField && !sku)}
            className="h-8 w-8"
          >
            <Check className="h-4 w-4 text-green-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCancel}
            className="h-8 w-8"
          >
            <X className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
