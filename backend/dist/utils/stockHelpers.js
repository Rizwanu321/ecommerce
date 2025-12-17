"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCanPurchase = exports.getStockStatus = void 0;
// backend/src/utils/stockHelpers.ts - Updated signatures
const getStockStatus = (stockValue, threshold, stockFieldEnabled) => {
    if (!stockFieldEnabled) {
        return "Stock field not enabled";
    }
    if (stockValue === null || stockValue === undefined) {
        return "No stock data";
    }
    if (stockValue === 0) {
        return "Out of Stock";
    }
    if (stockValue <= threshold) {
        return "Low Stock";
    }
    return "In Stock";
};
exports.getStockStatus = getStockStatus;
const getCanPurchase = (stockValue, stockManagementEnabled, stockFieldEnabled, settings) => {
    // If stock management is disabled, always allow purchase
    if (!stockManagementEnabled) {
        return true;
    }
    // If stock field is disabled, allow purchase
    if (!stockFieldEnabled) {
        return true;
    }
    // If no stock data exists, allow purchase
    if (stockValue === null || stockValue === undefined) {
        return true;
    }
    // If out of stock, check backorder settings
    if (stockValue === 0) {
        return settings?.allowBackorders === true;
    }
    return true;
};
exports.getCanPurchase = getCanPurchase;
