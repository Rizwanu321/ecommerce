// frontend/components/ui/price-display.tsx
"use client";

import { useStoreSettings } from "@/contexts/store-settings-context";
import { cn } from "@/lib/utils";
import { Skeleton } from "./skeleton";

interface PriceDisplayProps {
  price: number;
  comparePrice?: number;
  showTax?: boolean;
  taxRate?: number;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showTaxBreakdown?: boolean;
  showOriginalPrice?: boolean;
}

export function PriceDisplay({
  price,
  comparePrice,
  showTax = true,
  taxRate,
  className,
  size = "md",
  showTaxBreakdown = false,
  showOriginalPrice = true,
}: PriceDisplayProps) {
  const { settings, isLoading, formatPrice, calculateTax } = useStoreSettings();

  if (isLoading) {
    return <Skeleton className={cn("h-6 w-20", className)} />;
  }

  const taxCalc =
    settings?.tax?.isEnabled && showTax ? calculateTax(price, taxRate) : null;

  const displayPrice =
    taxCalc && !settings?.tax?.taxIncluded ? taxCalc.totalPrice : price;

  const sizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
    xl: "text-xl",
  };

  return (
    <div className={cn("inline-flex flex-col", className)}>
      <div className="flex items-center gap-2">
        <span className={cn("font-semibold", sizeClasses[size])}>
          {formatPrice(displayPrice)}
        </span>
        {showOriginalPrice && comparePrice && comparePrice > price && (
          <span
            className={cn(
              "text-muted-foreground line-through",
              size === "sm" ? "text-xs" : "text-sm"
            )}
          >
            {formatPrice(comparePrice)}
          </span>
        )}
      </div>

      {showTaxBreakdown && taxCalc && settings?.tax?.displayTaxSeparately && (
        <div className="text-xs text-muted-foreground mt-1">
          {settings.tax.taxIncluded ? (
            <span>
              Includes {formatPrice(taxCalc.taxAmount)} {taxCalc.taxName}
            </span>
          ) : (
            <span>
              + {formatPrice(taxCalc.taxAmount)} {taxCalc.taxName}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
