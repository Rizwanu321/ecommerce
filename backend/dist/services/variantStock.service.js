"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VariantStockService = void 0;
// backend/src/services/variantStock.service.ts - Complete rewrite
const Product_1 = __importDefault(require("../models/Product"));
const errorHandler_1 = require("../middleware/errorHandler");
const StoreSettings_1 = __importDefault(require("../models/StoreSettings"));
const stockStrategy_service_1 = require("./stockStrategy.service");
class VariantStockService {
    /**
     * Generate unique variant ID from attributes
     */
    static generateVariantId(attributes) {
        const sortedKeys = Object.keys(attributes).sort();
        const values = sortedKeys
            .map((key) => `${key}:${attributes[key]}`)
            .join("-");
        return Buffer.from(values)
            .toString("base64")
            .replace(/[^a-zA-Z0-9]/g, "");
    }
    static async upsertVariant(productId, variantData) {
        const product = await Product_1.default.findById(productId);
        if (!product)
            throw new errorHandler_1.AppError("Product not found", 404);
        const variantId = this.generateVariantId(variantData.attributes);
        const existingIndex = product.variants.findIndex((v) => v.variantId === variantId);
        const variant = {
            variantId,
            attributes: variantData.attributes,
            sku: variantData.sku,
            stock: variantData.stock,
            price: variantData.price,
            comparePrice: variantData.comparePrice,
            images: variantData.images,
            isActive: true,
        };
        if (existingIndex !== -1) {
            // Update existing variant
            product.variants[existingIndex] = variant;
        }
        else {
            // Add new variant
            product.variants.push(variant);
        }
        await product.save();
        return variant;
    }
    /**
     * Get variant stock - delegates to StockStrategyService
     */
    static async getVariantStock(productId, variantAttributes) {
        const product = await Product_1.default.findById(productId);
        if (!product)
            throw new errorHandler_1.AppError("Product not found", 404);
        const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(productId);
        if (!stockInfo.isVariantProduct) {
            return {
                stock: stockInfo.totalStock,
                variant: null,
                isActive: true,
            };
        }
        const variantId = this.generateVariantId(variantAttributes);
        const variant = product.variants.find((v) => v.variantId === variantId);
        return {
            stock: variant?.isActive ? variant?.stock || 0 : 0,
            variant: variant || null,
            isActive: variant?.isActive || false,
        };
    }
    /**
     * Validate variant stock availability - delegates to main stock service
     */
    static async validateVariantStock(productId, variantAttributes, requestedQuantity) {
        const product = await Product_1.default.findById(productId);
        if (!product)
            throw new errorHandler_1.AppError("Product not found", 404);
        // ✅ Get variant directly to return accurate stock
        if (variantAttributes) {
            const variant = stockStrategy_service_1.StockStrategyService.findVariantByAttributes(product, variantAttributes);
            if (!variant) {
                return {
                    isValid: false,
                    message: "Variant not found",
                    availableStock: 0,
                    canPurchase: false,
                };
            }
            const variantStock = variant.stock || 0;
            const storeSettings = await StoreSettings_1.default.getSettings();
            const canPurchase = variantStock >= requestedQuantity ||
                storeSettings.stockManagement.allowBackorders;
            return {
                isValid: canPurchase,
                availableStock: variantStock, // ✅ Return actual variant stock
                canPurchase,
                message: variantStock < requestedQuantity
                    ? `Only ${variantStock} available for this variant`
                    : undefined,
            };
        }
        // Fallback to regular stock service
        const { StockService } = await Promise.resolve().then(() => __importStar(require("./stock.service")));
        const result = await StockService.validateStockAvailability(productId, requestedQuantity, variantAttributes || undefined);
        return {
            isValid: result.isValid,
            message: result.message,
            availableStock: result.availableStock,
            canPurchase: result.canPurchase || false,
        };
    }
    /**
     * Update variant stock - delegates to StockStrategyService
     */
    static async updateVariantStock(productId, variantAttributes, quantity, operation) {
        await stockStrategy_service_1.StockStrategyService.updateStock(productId, quantity, operation === "set" ? "decrease" : operation, variantAttributes || undefined);
    }
    /**
     * Get all variant stock info for a product
     */
    static async getAllVariantStock(productId) {
        const product = await Product_1.default.findById(productId);
        if (!product || !product.hasVariants) {
            throw new errorHandler_1.AppError("Product not found or not a variant product", 404);
        }
        const storeSettings = await StoreSettings_1.default.getSettings();
        const lowStockThreshold = storeSettings.stockManagement.lowStockThreshold;
        let totalStock = 0;
        let activeStock = 0;
        let hasLowStock = false;
        let hasOutOfStock = false;
        let hasInactiveVariants = false;
        const variants = product.variants.map((variant) => {
            const stock = variant.stock || 0;
            if (variant.isActive) {
                activeStock += stock;
                if (stock === 0)
                    hasOutOfStock = true;
                if (stock > 0 && stock <= lowStockThreshold)
                    hasLowStock = true;
            }
            else {
                hasInactiveVariants = true;
            }
            totalStock += stock;
            let status = "In Stock";
            if (!variant.isActive) {
                status = "Disabled";
            }
            else if (stock === 0) {
                status = "Out of Stock";
            }
            else if (stock <= lowStockThreshold) {
                status = "Low Stock";
            }
            let attributesObj = {};
            if (variant.attributes instanceof Map) {
                attributesObj = Object.fromEntries(variant.attributes);
            }
            else if (typeof variant.attributes === "object") {
                attributesObj = variant.attributes;
            }
            return {
                variantId: variant.variantId,
                attributes: attributesObj,
                stock,
                sku: variant.sku,
                price: variant.price,
                isActive: variant.isActive,
                status,
            };
        });
        return {
            variants,
            totalStock,
            activeStock,
            hasLowStock,
            hasOutOfStock,
            hasInactiveVariants,
        };
    }
    /**
     * Bulk update variant stock
     */
    static async bulkUpdateVariantStock(productId, updates) {
        const product = await Product_1.default.findById(productId);
        if (!product || !product.hasVariants) {
            throw new errorHandler_1.AppError("Product not found or not a variant product", 404);
        }
        for (const update of updates) {
            const variantIndex = product.variants.findIndex((v) => v.variantId === update.variantId);
            if (variantIndex !== -1) {
                product.variants[variantIndex].stock = update.stock;
            }
        }
        await product.save();
    }
}
exports.VariantStockService = VariantStockService;
