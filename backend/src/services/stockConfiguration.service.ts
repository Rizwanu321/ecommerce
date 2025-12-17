// backend/services/stockConfiguration.service.ts
import ProductFieldSettings from "../models/ProductFieldSettings";
import StoreSettings from "../models/StoreSettings";

export class StockConfigurationService {
  static async getStockConfiguration() {
    // Get store settings
    const storeSettings = await StoreSettings.getSettings();

    // Get enabled fields
    const enabledFields = await ProductFieldSettings.find({
      isEnabled: true,
    });

    const stockFieldEnabled = enabledFields.some((f) => f.fieldKey === "stock");
    const skuFieldEnabled = enabledFields.some((f) => f.fieldKey === "sku");
    const sizeEnabled = enabledFields.some((f) => f.fieldKey === "size");
    const colorEnabled = enabledFields.some((f) => f.fieldKey === "color");
    const variantEnabled = enabledFields.some((f) => f.fieldKey === "varient");

    const hasVariantFields = sizeEnabled || colorEnabled || variantEnabled;

    return {
      stockManagementEnabled: storeSettings.stockManagement.isEnabled,
      stockFieldEnabled,
      skuFieldEnabled,
      hasVariantFields,
      requiresStockForVariants: hasVariantFields && stockFieldEnabled,
      requiresSKUForVariants: hasVariantFields && skuFieldEnabled,
      variantFieldsEnabled: {
        size: sizeEnabled,
        color: colorEnabled,
        variant: variantEnabled,
      },
      storeSettings: {
        lowStockThreshold: storeSettings.stockManagement.lowStockThreshold,
        allowBackorders: storeSettings.stockManagement.allowBackorders,
        showStockCount: storeSettings.display.showStockCount,
      },
    };
  }
}
