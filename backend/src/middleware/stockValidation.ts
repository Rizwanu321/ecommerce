// backend/src/middleware/stockValidation.ts
import { Request, Response, NextFunction } from "express";
import { StockService } from "../services/stock.service";
import { StockStrategyService } from "../services/stockStrategy.service";

export const validateStockBeforeCheckout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { items } = req.body;
    const invalidItems = [];

    for (const item of items) {
      const stockInfo = await StockStrategyService.getProductStockInfo(
        item.productId
      );

      const validation = await StockService.validateStockAvailability(
        item.productId,
        item.quantity,
        stockInfo.isVariantProduct && item.variant
          ? item.variant.attributes
          : undefined
      );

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
  } catch (error) {
    next(error);
  }
};
