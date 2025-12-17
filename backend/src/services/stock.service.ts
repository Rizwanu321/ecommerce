// backend/src/services/stock.service.ts - Updated version
import mongoose from "mongoose";
import Product from "../models/Product";
import StoreSettings from "../models/StoreSettings";
import ProductFieldSettings from "../models/ProductFieldSettings";
import { AppError } from "../middleware/errorHandler";
import { EventEmitter } from "events";
import { StockStrategyService } from "./stockStrategy.service";

export const stockEvents = new EventEmitter();

export class StockService {
  /**
   * Check if stock management is enabled globally
   */
  static async isStockManagementActive(): Promise<{
    isEnabled: boolean;
    settings: any;
  }> {
    const storeSettings = await StoreSettings.getSettings();
    const stockField = await ProductFieldSettings.findOne({
      fieldKey: "stock",
    });

    // Check variant fields
    const variantFields = await ProductFieldSettings.find({
      fieldKey: { $in: ["size", "color", "varient", "weight", "volume"] },
      isEnabled: true,
    });

    return {
      isEnabled: storeSettings.stockManagement.isEnabled,
      settings: {
        ...storeSettings.stockManagement,
        stockFieldEnabled: stockField?.isEnabled || false,
        hasVariantFields: variantFields.length > 0,
        variantFields: variantFields.map((f) => f.fieldKey),
      },
    };
  }

  /**
   * Get available stock using the appropriate strategy
   */
  static async getAvailableStock(productId: string): Promise<{
    totalStock: number | null;
    hasStockField: boolean;
    stockInfo?: any;
  }> {
    const stockInfo = await StockStrategyService.getProductStockInfo(productId);

    return {
      totalStock: stockInfo.totalStock,
      hasStockField: true,
      stockInfo,
    };
  }

  /**
   * Validate stock availability using strategy
   */
  static async validateStockAvailability(
    productId: string,
    requestedQuantity: number,
    variantAttributes?: Record<string, string>
  ): Promise<{
    isValid: boolean;
    message?: string;
    availableStock: number;
    stockManagementEnabled: boolean;
    productHasStock: boolean;
    canPurchase?: boolean;
  }> {
    const { isEnabled, settings } = await this.isStockManagementActive();

    if (!isEnabled || !settings.stockFieldEnabled) {
      return {
        isValid: true,
        availableStock: 0,
        stockManagementEnabled: isEnabled,
        productHasStock: false,
        canPurchase: true,
      };
    }

    const validation = await StockStrategyService.validateStockForPurchase(
      productId,
      requestedQuantity,
      variantAttributes
    );

    return {
      isValid: validation.canPurchase,
      message: validation.message,
      availableStock: validation.availableStock,
      stockManagementEnabled: true,
      productHasStock: true,
      canPurchase: validation.canPurchase,
    };
  }

  /**
   * Process order stock updates
   */
  static async processOrderStockUpdate(orderItems: any[]): Promise<void> {
    try {
      for (const item of orderItems) {
        const variantAttributes = item.variant?.attributes
          ? this.convertMapToObject(item.variant.attributes)
          : undefined;

        await StockStrategyService.updateStock(
          item.product.toString(),
          item.quantity,
          "decrease",
          variantAttributes
        );
      }

      // Emit events
      stockEvents.emit("orderStockUpdated", {
        orderItems: orderItems.map((item) => ({
          productId: item.product.toString(),
          quantity: item.quantity,
          variant: item.variant,
        })),
        timestamp: new Date(),
      });
    } catch (error) {
      console.error("Error processing order stock update:", error);
      throw error;
    }
  }

  /**
   * Restore stock
   */
  static async restoreStock(
    productId: string,
    quantity: number,
    reason: string,
    variantAttributes?: Record<string, string>
  ): Promise<void> {
    await StockStrategyService.updateStock(
      productId,
      quantity,
      "increase",
      variantAttributes
    );

    stockEvents.emit("stockRestored", {
      productId,
      quantity,
      reason,
      variantAttributes,
      timestamp: new Date(),
    });
  }

  // Helper methods
  static productHasStockField(product: any): boolean {
    return (
      product.customFields?.some((f: any) => f.fieldKey === "stock") ||
      product.hasVariants ||
      false
    );
  }

  static getProductStock(product: any): number | null {
    if (product.hasVariants && product.variants?.length > 0) {
      return product.variants.reduce(
        (sum: number, v: any) => sum + (v.stock || 0),
        0
      );
    }

    const stockField = product.customFields?.find(
      (f: any) => f.fieldKey === "stock"
    );
    return stockField ? Number(stockField.value) || 0 : null;
  }

  /**
   * Validate cart items stock at checkout
   */
  static async validateCartStock(
    items: Array<{ productId: string; quantity: number; variant?: any }>
  ): Promise<
    Array<{
      productId: string;
      isValid: boolean;
      message?: string;
      availableStock: number;
    }>
  > {
    const validations = await Promise.all(
      items.map(async (item) => {
        const validation = await this.validateStockAvailability(
          item.productId,
          item.quantity,
          item.variant?.attributes
        );
        return {
          productId: item.productId,
          isValid: validation.isValid,
          message: validation.message,
          availableStock: validation.availableStock,
        };
      })
    );

    return validations;
  }

  private static convertMapToObject(map: any): Record<string, string> {
    if (map instanceof Map) {
      return Object.fromEntries(map);
    }
    return map;
  }
}
