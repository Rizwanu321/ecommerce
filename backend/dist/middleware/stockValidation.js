"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateStockBeforeCheckout = void 0;
const stock_service_1 = require("../services/stock.service");
const stockStrategy_service_1 = require("../services/stockStrategy.service");
const validateStockBeforeCheckout = async (req, res, next) => {
    try {
        const { items } = req.body;
        const invalidItems = [];
        for (const item of items) {
            const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(item.productId);
            const validation = await stock_service_1.StockService.validateStockAvailability(item.productId, item.quantity, stockInfo.isVariantProduct && item.variant
                ? item.variant.attributes
                : undefined);
            if (!validation.isValid) {
                invalidItems.push({
                    productId: item.productId,
                    productName: item.productName,
                    requestedQuantity: item.quantity,
                    availableStock: validation.availableStock,
                    message: validation.message,
                    isVariantProduct: stockInfo.isVariantProduct,
                    variant: item.variant,
                });
            }
        }
        if (invalidItems.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Some items have stock issues",
                invalidItems,
                canProceed: false,
            });
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.validateStockBeforeCheckout = validateStockBeforeCheckout;
