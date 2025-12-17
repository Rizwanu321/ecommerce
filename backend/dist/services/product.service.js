"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
// backend/src/services/product.service.ts
const Product_1 = __importDefault(require("../models/Product"));
const stock_service_1 = require("./stock.service");
const stockHelpers_1 = require("../utils/stockHelpers");
class ProductService {
    static async getProductWithStockInfo(productId) {
        const product = await Product_1.default.findById(productId);
        if (!product)
            return null;
        const stockInfo = await stock_service_1.StockService.getAvailableStock(productId);
        const { isEnabled, settings } = await stock_service_1.StockService.isStockManagementActive();
        const stockValue = stock_service_1.StockService.getProductStock(product);
        const hasStock = stock_service_1.StockService.productHasStockField(product);
        return {
            ...product.toObject(),
            stockInfo: {
                stockManagementEnabled: isEnabled,
                stockFieldEnabled: settings.stockFieldEnabled,
                hasStock,
                value: stockValue,
                availableStock: stockValue, // In simplified system, available = total
                reservedStock: 0, // No reservations in simplified system
                status: (0, stockHelpers_1.getStockStatus)(stockValue, settings.lowStockThreshold || 10, settings.stockFieldEnabled),
                canPurchase: (0, stockHelpers_1.getCanPurchase)(stockValue, isEnabled, settings.stockFieldEnabled, settings),
                allowBackorders: settings.allowBackorders,
                showStock: settings.showStockCount && isEnabled && hasStock,
                lowStock: stockValue !== null && stockValue <= settings.lowStockThreshold,
            },
        };
    }
}
exports.ProductService = ProductService;
