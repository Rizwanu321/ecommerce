// backend/src/middleware/stockErrorHandler.ts
import { Request, Response, NextFunction } from "express";
import { AppError } from "./errorHandler";

export class StockError extends AppError {
  constructor(
    message: string,
    statusCode: number,
    public stockInfo?: {
      availableStock?: number;
      requestedQuantity?: number;
      currentQuantity?: number;
    }
  ) {
    super(message, statusCode);
  }
}

export const stockErrorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (error instanceof StockError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      stockInfo: error.stockInfo,
      type: "STOCK_ERROR",
    });
  }
  // Pass to next error handler if not a stock error
  next(error);
};
