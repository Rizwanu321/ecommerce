"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderService = void 0;
const Order_1 = __importDefault(require("../models/Order"));
const Product_1 = __importDefault(require("../models/Product"));
const stock_service_1 = require("./stock.service");
const variantStock_service_1 = require("./variantStock.service");
const errorHandler_1 = require("../middleware/errorHandler");
const stockStrategy_service_1 = require("./stockStrategy.service");
class OrderService {
    /**
     * Process stock updates after successful payment
     */
    static async processOrderStock(order) {
        try {
            for (const item of order.orderItems) {
                const product = await Product_1.default.findById(item.product);
                if (!product) {
                    throw new errorHandler_1.AppError(`Product not found: ${item.product}`, 404);
                }
                // Use StockStrategyService to determine stock handling
                const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(item.product.toString());
                if (stockInfo.isVariantProduct && item.variant) {
                    // Convert Map to object if needed
                    const variantAttributes = this.convertMapToObject(item.variant.attributes);
                    // Update variant stock
                    await stock_service_1.StockService.processOrderStockUpdate([
                        {
                            product: item.product,
                            quantity: item.quantity,
                            variant: { attributes: variantAttributes },
                        },
                    ]);
                }
                else {
                    // Update regular stock
                    await stock_service_1.StockService.processOrderStockUpdate([
                        {
                            product: item.product,
                            quantity: item.quantity,
                        },
                    ]);
                }
            }
            console.log(`✅ Stock updated for order ${order.orderNumber}`);
        }
        catch (error) {
            console.error("Error updating stock for order:", error);
            throw error;
        }
    }
    /**
     * Restore stock when order is cancelled or refunded
     */
    static async restoreOrderStock(order, reason) {
        try {
            for (const item of order.orderItems) {
                const product = await Product_1.default.findById(item.product);
                if (!product)
                    continue;
                if (product.hasVariants && item.variant) {
                    // Convert Map to plain object if needed
                    const variantAttributes = item.variant.attributes instanceof Map
                        ? Object.fromEntries(item.variant.attributes)
                        : item.variant.attributes;
                    // Restore variant stock
                    await variantStock_service_1.VariantStockService.updateVariantStock(item.product.toString(), variantAttributes, item.quantity, "increase");
                }
                else {
                    // Restore regular stock
                    await stock_service_1.StockService.restoreStock(item.product.toString(), item.quantity, reason);
                }
            }
            console.log(`✅ Stock restored for order ${order.orderNumber} - Reason: ${reason}`);
        }
        catch (error) {
            console.error("Error restoring stock for order:", error);
            throw error;
        }
    }
    /**
     * Validate stock before creating order
     */
    static async validateOrderStock(items) {
        const invalidItems = [];
        for (const item of items) {
            const product = await Product_1.default.findById(item.productId);
            if (!product) {
                invalidItems.push({
                    productId: item.productId,
                    message: "Product not found",
                    availableStock: 0,
                });
                continue;
            }
            const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(item.productId);
            if (stockInfo.isVariantProduct && item.variant) {
                // Check if variant is active
                const variantId = stockStrategy_service_1.StockStrategyService.generateVariantId(item.variant.attributes);
                const variant = product.variants.find((v) => v.variantId === variantId);
                if (!variant) {
                    invalidItems.push({
                        productId: item.productId,
                        message: "Variant not found",
                        availableStock: 0,
                    });
                    continue;
                }
                if (!variant.isActive) {
                    invalidItems.push({
                        productId: item.productId,
                        message: "This variant is currently unavailable",
                        availableStock: 0,
                    });
                    continue;
                }
            }
            // Regular stock validation
            const validation = await stock_service_1.StockService.validateStockAvailability(item.productId, item.quantity, item.variant?.attributes);
            if (!validation.isValid) {
                invalidItems.push({
                    productId: item.productId,
                    message: validation.message || "Insufficient stock",
                    availableStock: validation.availableStock ?? 0,
                });
            }
        }
        return {
            isValid: invalidItems.length === 0,
            invalidItems,
        };
    }
    /**
     * Get order with enhanced product details
     */
    static async getOrderWithDetails(orderId) {
        const order = await Order_1.default.findById(orderId)
            .populate("user", "name email")
            .populate("orderItems.product");
        if (!order) {
            throw new errorHandler_1.AppError("Order not found", 404);
        }
        // Enhance order items with variant details
        const enhancedItems = await Promise.all(order.orderItems.map(async (item) => {
            const product = item.product;
            let variantDetails = null;
            if (product?.hasVariants && item.variant) {
                const variant = product.variants.find((v) => v.variantId === item.variant.variantId);
                variantDetails = variant;
            }
            return {
                ...item.toObject(),
                variantDetails,
            };
        }));
        return {
            ...order.toObject(),
            orderItems: enhancedItems,
        };
    }
    static convertMapToObject(map) {
        if (map instanceof Map) {
            return Object.fromEntries(map);
        }
        return map;
    }
}
exports.OrderService = OrderService;
