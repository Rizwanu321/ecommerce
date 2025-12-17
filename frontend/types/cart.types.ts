// frontend/types/cart.types.ts
export interface CartStockInfo {
  isEnabled: boolean;
  availableStock: number | null;
  reservedStock: number;
  lowStock: boolean;
  message?: string;
}

export interface CartPricing {
  itemsPrice: number;
  taxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  currency: {
    code: string;
    symbol: string;
    position: "before" | "after";
  };
}

export interface CartValidationResult {
  isValid: boolean;
  errors: Array<{
    itemId: string;
    productName: string;
    issue: "out_of_stock" | "insufficient_stock" | "inactive_product";
    availableQuantity?: number;
  }>;
}
