"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockService = exports.stockEvents = void 0;
const StoreSettings_1 = __importDefault(require("../models/StoreSettings"));
const ProductFieldSettings_1 = __importDefault(require("../models/ProductFieldSettings"));
const events_1 = require("events");
const stockStrategy_service_1 = require("./stockStrategy.service");
exports.stockEvents = new events_1.EventEmitter();
class StockService {
    /**
     * Check if stock management is enabled globally
     */
    static async isStockManagementActive() {
        const storeSettings = await StoreSettings_1.default.getSettings();
        const stockField = await ProductFieldSettings_1.default.findOne({
            fieldKey: "stock",
        });
        // Check variant fields
        const variantFields = await ProductFieldSettings_1.default.find({
            fieldKey: { $in: ["size", "color", "varient", "weight", "volume"] },
            isEnabled: true,
        });
        return {
            isEnabled: storeSettings.stockManagement.isEnabled,
            settings: {
                ...storeSettings.stockManagement,
                stockFieldEnabled: stockField?.isEnabled || false,
                hasVariantFields: variantFields.length > 0,
                variantFields: variantFields.map((f) => f.fieldKey),
            },
        };
    }
    /**
     * Get available stock using the appropriate strategy
     */
    static async getAvailableStock(productId) {
        const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(productId);
        return {
            totalStock: stockInfo.totalStock,
            hasStockField: true,
            stockInfo,
        };
    }
    /**
     * Validate stock availability using strategy
     */
    static async validateStockAvailability(productId, requestedQuantity, variantAttributes) {
        const { isEnabled, settings } = await this.isStockManagementActive();
        if (!isEnabled || !settings.stockFieldEnabled) {
            return {
                isValid: true,
                availableStock: 0,
                stockManagementEnabled: isEnabled,
                productHasStock: false,
                canPurchase: true,
            };
        }
        const validation = await stockStrategy_service_1.StockStrategyService.validateStockForPurchase(productId, requestedQuantity, variantAttributes);
        return {
            isValid: validation.canPurchase,
            message: validation.message,
            availableStock: validation.availableStock,
            stockManagementEnabled: true,
            productHasStock: true,
            canPurchase: validation.canPurchase,
        };
    }
    /**
     * Process order stock updates
     */
    static async processOrderStockUpdate(orderItems) {
        try {
            for (const item of orderItems) {
                const variantAttributes = item.variant?.attributes
                    ? this.convertMapToObject(item.variant.attributes)
                    : undefined;
                await stockStrategy_service_1.StockStrategyService.updateStock(item.product.toString(), item.quantity, "decrease", variantAttributes);
            }
            // Emit events
            exports.stockEvents.emit("orderStockUpdated", {
                orderItems: orderItems.map((item) => ({
                    productId: item.product.toString(),
                    quantity: item.quantity,
                    variant: item.variant,
                })),
                timestamp: new Date(),
            });
        }
        catch (error) {
            console.error("Error processing order stock update:", error);
            throw error;
        }
    }
    /**
     * Restore stock
     */
    static async restoreStock(productId, quantity, reason, variantAttributes) {
        await stockStrategy_service_1.StockStrategyService.updateStock(productId, quantity, "increase", variantAttributes);
        exports.stockEvents.emit("stockRestored", {
            productId,
            quantity,
            reason,
            variantAttributes,
            timestamp: new Date(),
        });
    }
    // Helper methods
    static productHasStockField(product) {
        return (product.customFields?.some((f) => f.fieldKey === "stock") ||
            product.hasVariants ||
            false);
    }
    static getProductStock(product) {
        if (product.hasVariants && product.variants?.length > 0) {
            return product.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
        }
        const stockField = product.customFields?.find((f) => f.fieldKey === "stock");
        return stockField ? Number(stockField.value) || 0 : null;
    }
    /**
     * Validate cart items stock at checkout
     */
    static async validateCartStock(items) {
        const validations = await Promise.all(items.map(async (item) => {
            const validation = await this.validateStockAvailability(item.productId, item.quantity, item.variant?.attributes);
            return {
                productId: item.productId,
                isValid: validation.isValid,
                message: validation.message,
                availableStock: validation.availableStock,
            };
        }));
        return validations;
    }
    static convertMapToObject(map) {
        if (map instanceof Map) {
            return Object.fromEntries(map);
        }
        return map;
    }
}
exports.StockService = StockService;
