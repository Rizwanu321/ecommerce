// frontend/types/analytics.types.ts
export interface VariantStockDetail {
  variantId: string;
  attributes: Record<string, string>;
  stock: number;
  isActive: boolean;
  status: string;
}

export interface ProductStockAnalytics {
  _id: string;
  name: string;
  hasVariants: boolean;
  isActive: boolean;
  isDeleted: boolean;

  // Regular product stock
  stockValue?: number | null;
  stockStatus?: string;

  // Variant product stock
  totalVariants?: number;
  activeVariants?: number;
  inactiveVariants?: number;
  totalStock?: number;
  lowestStock?: number;
  highestStock?: number;
  averageStock?: number;
  variantDetails?: VariantStockDetail[];

  // Common
  lastUpdated: Date;
  categoryId?: string;
  categoryName?: string;
  images?: string[];
}

export interface StockAnalyticsResponse {
  success: boolean;
  total: number;
  active: number;
  inactive: number;
  deleted: number;

  // Regular products
  regularProducts: number;
  regularInStock: number;
  regularLowStock: number;
  regularOutOfStock: number;
  regularNoTracking: number;

  // Variant products
  variantProducts: number;
  variantInStock: number;
  variantLowStock: number;
  variantOutOfStock: number;
  variantInactive: number;

  // Combined
  totalInStock: number;
  totalLowStock: number;
  totalOutOfStock: number;
  totalNoTracking: number;
  totalInactive: number;

  // Variant analytics
  totalVariants: number;
  activeVariants: number;
  inactiveVariants: number;
  totalStockValue: number;

  stockManagementEnabled: boolean;
  stockFieldEnabled: boolean;
  hasVariantFields: boolean;
  enabledVariantFields: string[];

  percentages: {
    inStock: string;
    lowStock: string;
    outOfStock: string;
    noTracking: string;
  };

  breakdown: {
    regular: {
      total: number;
      inStock: number;
      lowStock: number;
      outOfStock: number;
      noTracking: number;
    };
    variant: {
      total: number;
      products: {
        inStock: number;
        lowStock: number;
        outOfStock: number;
      };
      variants: {
        total: number;
        active: number;
        inactive: number;
        inStock: number;
        lowStock: number;
        outOfStock: number;
      };
    };
  };

  settings: {
    stockManagementEnabled: boolean;
    stockFieldEnabled: boolean;
    lowStockThreshold: number;
    hasVariantFields: boolean;
    enabledVariantFields: string[];
    showStockCount: boolean;
    showOutOfStock: boolean;
  };

  lastUpdated: string;
}
