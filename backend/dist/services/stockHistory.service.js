"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockHistoryService = void 0;
// backend/services/stockHistory.service.ts
const StockHistory_1 = __importDefault(require("../models/StockHistory"));
const Product_1 = __importDefault(require("../models/Product"));
const mongoose_1 = __importDefault(require("mongoose"));
class StockHistoryService {
    static async recordStockChange(params) {
        try {
            const product = await Product_1.default.findById(params.productId);
            if (!product)
                throw new Error("Product not found");
            const isVariantProduct = product.hasVariants && !!params.variantId;
            const historyEntry = await StockHistory_1.default.create({
                ...params,
                isVariantProduct,
                variantAttributes: isVariantProduct
                    ? params.variantAttributes
                    : undefined,
            });
            return historyEntry;
        }
        catch (error) {
            console.error("Error recording stock history:", error);
            throw error;
        }
    }
    static async getProductHistory(productId, options = {}) {
        const { variantId, startDate, endDate, actionType, limit = 50, page = 1, } = options;
        const query = { productId };
        if (variantId) {
            query.variantId = variantId;
        }
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate)
                query.createdAt.$gte = startDate;
            if (endDate)
                query.createdAt.$lte = endDate;
        }
        if (actionType) {
            query.actionType = actionType;
        }
        const total = await StockHistory_1.default.countDocuments(query);
        const history = await StockHistory_1.default.find(query)
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip((page - 1) * limit)
            .populate("performedBy", "name email")
            .populate("relatedOrder", "orderNumber");
        return {
            history,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
        };
    }
    static async getStockMovementSummary(productId, period = "month") {
        const now = new Date();
        let startDate = new Date();
        switch (period) {
            case "day":
                startDate.setDate(now.getDate() - 1);
                break;
            case "week":
                startDate.setDate(now.getDate() - 7);
                break;
            case "month":
                startDate.setMonth(now.getMonth() - 1);
                break;
            case "year":
                startDate.setFullYear(now.getFullYear() - 1);
                break;
        }
        const summary = await StockHistory_1.default.aggregate([
            {
                $match: {
                    productId: new mongoose_1.default.Types.ObjectId(productId),
                    createdAt: { $gte: startDate, $lte: now },
                },
            },
            {
                $group: {
                    _id: "$actionType",
                    totalQuantity: { $sum: "$quantity" },
                    count: { $sum: 1 },
                },
            },
        ]);
        return summary;
    }
    static async getVariantStockHistory(productId, variantId) {
        const history = await StockHistory_1.default.find({
            productId,
            variantId,
        })
            .sort({ createdAt: -1 })
            .limit(20)
            .populate("performedBy", "name");
        return history;
    }
    // Batch record for multiple variant updates
    static async recordBulkVariantStockChange(productId, updates, performedBy, performedByName, reason) {
        const historyEntries = updates.map((update) => ({
            productId,
            variantId: update.variantId,
            actionType: "adjustment",
            previousStock: update.previousStock,
            newStock: update.newStock,
            quantity: update.newStock - update.previousStock,
            reason,
            performedBy,
            performedByName,
            isVariantProduct: true,
            variantAttributes: update.variantAttributes,
            metadata: {
                source: "manual",
            },
        }));
        return await StockHistory_1.default.insertMany(historyEntries);
    }
}
exports.StockHistoryService = StockHistoryService;
