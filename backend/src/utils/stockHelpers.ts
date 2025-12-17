// backend/src/utils/stockHelpers.ts - Updated signatures
export const getStockStatus = (
  stockValue: number | null,
  threshold: number,
  stockFieldEnabled: boolean
): string => {
  if (!stockFieldEnabled) {
    return "Stock field not enabled";
  }

  if (stockValue === null || stockValue === undefined) {
    return "No stock data";
  }

  if (stockValue === 0) {
    return "Out of Stock";
  }

  if (stockValue <= threshold) {
    return "Low Stock";
  }

  return "In Stock";
};

export const getCanPurchase = (
  stockValue: number | null,
  stockManagementEnabled: boolean,
  stockFieldEnabled: boolean,
  settings: any
): boolean => {
  // If stock management is disabled, always allow purchase
  if (!stockManagementEnabled) {
    return true;
  }

  // If stock field is disabled, allow purchase
  if (!stockFieldEnabled) {
    return true;
  }

  // If no stock data exists, allow purchase
  if (stockValue === null || stockValue === undefined) {
    return true;
  }

  // If out of stock, check backorder settings
  if (stockValue === 0) {
    return settings?.allowBackorders === true;
  }

  return true;
};
