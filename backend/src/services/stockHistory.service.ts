// backend/services/stockHistory.service.ts
import StockHistory, { IStockHistory } from "../models/StockHistory";
import Product from "../models/Product";
import { StockStrategyService } from "./stockStrategy.service";
import mongoose from "mongoose";

export class StockHistoryService {
  static async recordStockChange(params: {
    productId: string;
    variantId?: string;
    actionType: IStockHistory["actionType"];
    previousStock: number;
    newStock: number;
    quantity: number;
    reason?: string;
    notes?: string;
    performedBy: string;
    performedByName?: string;
    relatedOrder?: string;
    metadata?: IStockHistory["metadata"];
    variantAttributes?: { [key: string]: string };
  }): Promise<IStockHistory> {
    try {
      const product = await Product.findById(params.productId);
      if (!product) throw new Error("Product not found");

      const isVariantProduct = product.hasVariants && !!params.variantId;

      const historyEntry = await StockHistory.create({
        ...params,
        isVariantProduct,
        variantAttributes: isVariantProduct
          ? params.variantAttributes
          : undefined,
      });

      return historyEntry;
    } catch (error) {
      console.error("Error recording stock history:", error);
      throw error;
    }
  }

  static async getProductHistory(
    productId: string,
    options: {
      variantId?: string;
      startDate?: Date;
      endDate?: Date;
      actionType?: string;
      limit?: number;
      page?: number;
    } = {}
  ) {
    const {
      variantId,
      startDate,
      endDate,
      actionType,
      limit = 50,
      page = 1,
    } = options;

    const query: any = { productId };

    if (variantId) {
      query.variantId = variantId;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = startDate;
      if (endDate) query.createdAt.$lte = endDate;
    }

    if (actionType) {
      query.actionType = actionType;
    }

    const total = await StockHistory.countDocuments(query);

    const history = await StockHistory.find(query)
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

  static async getStockMovementSummary(
    productId: string,
    period: "day" | "week" | "month" | "year" = "month"
  ) {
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

    const summary = await StockHistory.aggregate([
      {
        $match: {
          productId: new mongoose.Types.ObjectId(productId),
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

  static async getVariantStockHistory(productId: string, variantId: string) {
    const history = await StockHistory.find({
      productId,
      variantId,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("performedBy", "name");

    return history;
  }

  // Batch record for multiple variant updates
  static async recordBulkVariantStockChange(
    productId: string,
    updates: Array<{
      variantId: string;
      previousStock: number;
      newStock: number;
      variantAttributes?: { [key: string]: string };
    }>,
    performedBy: string,
    performedByName: string,
    reason?: string
  ) {
    const historyEntries = updates.map((update) => ({
      productId,
      variantId: update.variantId,
      actionType: "adjustment" as const,
      previousStock: update.previousStock,
      newStock: update.newStock,
      quantity: update.newStock - update.previousStock,
      reason,
      performedBy,
      performedByName,
      isVariantProduct: true,
      variantAttributes: update.variantAttributes,
      metadata: {
        source: "manual" as const,
      },
    }));

    return await StockHistory.insertMany(historyEntries);
  }
}
