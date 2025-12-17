// frontend/types/stock.types.ts
export interface VariantStockDetail {
  variantId: string;
  attributes: Record<string, string>;
  stock: number;
  isActive: boolean;
  canPurchase: boolean;
  status: string;
  price?: number;
  comparePrice?: number;
}

export interface ProductStockInfo {
  stockManagementEnabled: boolean;
  stockFieldEnabled: boolean;
  hasStock: boolean;
  isVariantBased?: boolean;
  value?: number | null;
  totalStock?: number | null;
  availableStock?: number | null;
  reservedStock?: number;
  status?: string;
  showStockCount?: boolean;
  canPurchase?: boolean;
  allowBackorders?: boolean;
  lowStockThreshold?: number;
  // Variant-specific properties
  variantStockDetails?: VariantStockDetail[];
  lowestVariantStock?: number;
  availableVariants?: number;
  outOfStockVariants?: number;
  totalVariants?: number;
  activeVariants?: number;
  inactiveVariants?: number;
  hasInactiveVariants?: boolean;
}
