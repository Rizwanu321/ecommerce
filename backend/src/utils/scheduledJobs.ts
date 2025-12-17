// backend/src/utils/scheduledJobs.ts
import cron from "node-cron";
import Order from "../models/Order";
import Cart from "../models/Cart";

export function initializeScheduledJobs() {
  // Clean up old draft orders every hour
  cron.schedule("0 * * * *", async () => {
    try {
      const result = await Order.cleanupDraftOrders();
      console.log(`Cleaned up ${result.deletedCount} draft orders`);
    } catch (error) {
      console.error("Error cleaning up draft orders:", error);
    }
  });

  // Clean up old guest carts every day at 2 AM
  cron.schedule("0 2 * * *", async () => {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await Cart.deleteMany({
        sessionId: { $exists: true },
        user: null,
        updatedAt: { $lt: thirtyDaysAgo },
      });

      console.log(`Cleaned up ${result.deletedCount} old guest carts`);
    } catch (error) {
      console.error("Error cleaning up guest carts:", error);
    }
  });
}
