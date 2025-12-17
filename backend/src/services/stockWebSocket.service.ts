// backend/src/services/stockWebSocket.service.ts
import { Server } from "socket.io";
import { stockEvents } from "./stock.service";

export class StockWebSocketService {
  private io: Server;

  constructor(io: Server) {
    this.io = io;
    this.setupEventListeners();
  }

  private setupEventListeners() {
    // Stock update event
    stockEvents.on("stockUpdated", (data) => {
      this.io.emit(`stock:${data.productId}`, {
        type: "stockUpdated",
        ...data,
      });
    });

    // Bulk stock update after order
    stockEvents.on("orderStockUpdated", (data) => {
      data.orderItems.forEach((item: any) => {
        this.io.emit(`stock:${item.productId}`, {
          type: "stockUpdated",
          productId: item.productId,
          quantity: item.quantity,
          timestamp: data.timestamp,
        });
      });
    });

    // Stock restored event
    stockEvents.on("stockRestored", (data) => {
      this.io.emit(`stock:${data.productId}`, {
        type: "stockRestored",
        ...data,
      });
    });
  }
}
