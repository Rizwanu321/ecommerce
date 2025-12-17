"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stockErrorHandler = exports.StockError = void 0;
const errorHandler_1 = require("./errorHandler");
class StockError extends errorHandler_1.AppError {
    constructor(message, statusCode, stockInfo) {
        super(message, statusCode);
        this.stockInfo = stockInfo;
    }
}
exports.StockError = StockError;
const stockErrorHandler = (error, req, res, next) => {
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
exports.stockErrorHandler = stockErrorHandler;
