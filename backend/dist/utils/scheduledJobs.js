"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeScheduledJobs = initializeScheduledJobs;
// backend/src/utils/scheduledJobs.ts
const node_cron_1 = __importDefault(require("node-cron"));
const Order_1 = __importDefault(require("../models/Order"));
const Cart_1 = __importDefault(require("../models/Cart"));
function initializeScheduledJobs() {
    // Clean up old draft orders every hour
    node_cron_1.default.schedule("0 * * * *", async () => {
        try {
            const result = await Order_1.default.cleanupDraftOrders();
            console.log(`Cleaned up ${result.deletedCount} draft orders`);
        }
        catch (error) {
            console.error("Error cleaning up draft orders:", error);
        }
    });
    // Clean up old guest carts every day at 2 AM
    node_cron_1.default.schedule("0 2 * * *", async () => {
        try {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const result = await Cart_1.default.deleteMany({
                sessionId: { $exists: true },
                user: null,
                updatedAt: { $lt: thirtyDaysAgo },
            });
            console.log(`Cleaned up ${result.deletedCount} old guest carts`);
        }
        catch (error) {
            console.error("Error cleaning up guest carts:", error);
        }
    });
}
