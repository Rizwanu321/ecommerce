"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockWebSocketService = void 0;
const stock_service_1 = require("./stock.service");
class StockWebSocketService {
    constructor(io) {
        this.io = io;
        this.setupEventListeners();
    }
    setupEventListeners() {
        // Stock update event
        stock_service_1.stockEvents.on("stockUpdated", (data) => {
            this.io.emit(`stock:${data.productId}`, {
                type: "stockUpdated",
                ...data,
            });
        });
        // Bulk stock update after order
        stock_service_1.stockEvents.on("orderStockUpdated", (data) => {
            data.orderItems.forEach((item) => {
                this.io.emit(`stock:${item.productId}`, {
                    type: "stockUpdated",
                    productId: item.productId,
                    quantity: item.quantity,
                    timestamp: data.timestamp,
                });
            });
        });
        // Stock restored event
        stock_service_1.stockEvents.on("stockRestored", (data) => {
            this.io.emit(`stock:${data.productId}`, {
                type: "stockRestored",
                ...data,
            });
        });
    }
}
exports.StockWebSocketService = StockWebSocketService;
