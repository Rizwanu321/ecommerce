// backend/src/services/order.service.ts
import mongoose from "mongoose";
import Order, { IOrder } from "../models/Order";
import Product from "../models/Product";
import { StockService } from "./stock.service";
import { VariantStockService } from "./variantStock.service";
import { AppError } from "../middleware/errorHandler";
import { convertMapToObject } from "../utils/mapHelpers";
import { StockStrategyService } from "./stockStrategy.service";

export class OrderService {
  /**
   * Process stock updates after successful payment
   */
  static async processOrderStock(order: IOrder): Promise<void> {
    try {
      for (const item of order.orderItems) {
        const product = await Product.findById(item.product);
        if (!product) {
          throw new AppError(`Product not found: ${item.product}`, 404);
        }

        // Use StockStrategyService to determine stock handling
        const stockInfo = await StockStrategyService.getProductStockInfo(
          item.product.toString()
        );

        if (stockInfo.isVariantProduct && item.variant) {
          // Convert Map to object if needed
          const variantAttributes = this.convertMapToObject(
            item.variant.attributes
          );

          // Update variant stock
          await StockService.processOrderStockUpdate([
            {
              product: item.product,
              quantity: item.quantity,
              variant: { attributes: variantAttributes },
            },
          ]);
        } else {
          // Update regular stock
          await StockService.processOrderStockUpdate([
            {
              product: item.product,
              quantity: item.quantity,
            },
          ]);
        }
      }

      console.log(`✅ Stock updated for order ${order.orderNumber}`);
    } catch (error) {
      console.error("Error updating stock for order:", error);
      throw error;
    }
  }

  /**
   * Restore stock when order is cancelled or refunded
   */
  static async restoreOrderStock(order: IOrder, reason: string): Promise<void> {
    try {
      for (const item of order.orderItems) {
        const product = await Product.findById(item.product);
        if (!product) continue;

        if (product.hasVariants && item.variant) {
          // Convert Map to plain object if needed
          const variantAttributes =
            item.variant.attributes instanceof Map
              ? Object.fromEntries(item.variant.attributes)
              : item.variant.attributes;

          // Restore variant stock
          await VariantStockService.updateVariantStock(
            item.product.toString(),
            variantAttributes as Record<string, string>,
            item.quantity,
            "increase"
          );
        } else {
          // Restore regular stock
          await StockService.restoreStock(
            item.product.toString(),
            item.quantity,
            reason
          );
        }
      }

      console.log(
        `✅ Stock restored for order ${order.orderNumber} - Reason: ${reason}`
      );
    } catch (error) {
      console.error("Error restoring stock for order:", error);
      throw error;
    }
  }

  /**
   * Validate stock before creating order
   */
  static async validateOrderStock(
    items: Array<{
      productId: string;
      quantity: number;
      variant?: { attributes: Record<string, string> };
    }>
  ): Promise<{
    isValid: boolean;
    invalidItems: Array<{
      productId: string;
      message: string;
      availableStock: number;
    }>;
  }> {
    const invalidItems: Array<{
      productId: string;
      message: string;
      availableStock: number;
    }> = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        invalidItems.push({
          productId: item.productId,
          message: "Product not found",
          availableStock: 0,
        });
        continue;
      }

      const stockInfo = await StockStrategyService.getProductStockInfo(
        item.productId
      );

      if (stockInfo.isVariantProduct && item.variant) {
        // Check if variant is active
        const variantId = StockStrategyService.generateVariantId(
          item.variant.attributes
        );
        const variant = product.variants.find((v) => v.variantId === variantId);

        if (!variant) {
          invalidItems.push({
            productId: item.productId,
            message: "Variant not found",
            availableStock: 0,
          });
          continue;
        }

        if (!variant.isActive) {
          invalidItems.push({
            productId: item.productId,
            message: "This variant is currently unavailable",
            availableStock: 0,
          });
          continue;
        }
      }

      // Regular stock validation
      const validation = await StockService.validateStockAvailability(
        item.productId,
        item.quantity,
        item.variant?.attributes
      );

      if (!validation.isValid) {
        invalidItems.push({
          productId: item.productId,
          message: validation.message || "Insufficient stock",
          availableStock: validation.availableStock ?? 0,
        });
      }
    }

    return {
      isValid: invalidItems.length === 0,
      invalidItems,
    };
  }

  /**
   * Get order with enhanced product details
   */
  static async getOrderWithDetails(orderId: string): Promise<any> {
    const order = await Order.findById(orderId)
      .populate("user", "name email")
      .populate("orderItems.product");

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    // Enhance order items with variant details
    const enhancedItems = await Promise.all(
      order.orderItems.map(async (item: any) => {
        const product = item.product;
        let variantDetails = null;

        if (product?.hasVariants && item.variant) {
          const variant = product.variants.find(
            (v: any) => v.variantId === item.variant.variantId
          );
          variantDetails = variant;
        }

        return {
          ...item.toObject(),
          variantDetails,
        };
      })
    );

    return {
      ...order.toObject(),
      orderItems: enhancedItems,
    };
  }

  private static convertMapToObject(
    map: Map<string, string> | Record<string, string>
  ): Record<string, string> {
    if (map instanceof Map) {
      return Object.fromEntries(map);
    }
    return map;
  }
}
