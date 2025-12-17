"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockConfigurationService = void 0;
// backend/services/stockConfiguration.service.ts
const ProductFieldSettings_1 = __importDefault(require("../models/ProductFieldSettings"));
const StoreSettings_1 = __importDefault(require("../models/StoreSettings"));
class StockConfigurationService {
    static async getStockConfiguration() {
        // Get store settings
        const storeSettings = await StoreSettings_1.default.getSettings();
        // Get enabled fields
        const enabledFields = await ProductFieldSettings_1.default.find({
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
exports.StockConfigurationService = StockConfigurationService;
