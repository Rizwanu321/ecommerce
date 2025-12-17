// backend/src/services/stockStrategy.service.ts
import Product, { IProduct } from "../models/Product";
import ProductFieldSettings from "../models/ProductFieldSettings";
import StoreSettings from "../models/StoreSettings";
import { AppError } from "../middleware/errorHandler";

export interface StockInfo {
  hasVariants: boolean;
  isVariantProduct: boolean;
  totalStock: number;
  stockByVariant?: Map<string, number>;
  lowestStock?: number;
  availableVariants?: number;
  outOfStockVariants?: number;
  totalVariants?: number;
  activeVariants?: number;
  inactiveVariants?: number;
}

export class StockStrategyService {
  /**
   * Determine if a product should use variant-based stock
   */
  static async shouldUseVariantStock(product: IProduct): Promise<boolean> {
    if (
      !product.hasVariants ||
      !product.variants ||
      product.variants.length === 0
    ) {
      return false;
    }

    // Check if any variant field is enabled
    const variantFields = await ProductFieldSettings.find({
      fieldKey: { $in: ["size", "color", "varient", "weight", "volume"] },
      isEnabled: true,
    });

    return variantFields.length > 0;
  }

  /**
   * Get comprehensive stock information for a product
   */
  static async getProductStockInfo(productId: string): Promise<StockInfo> {
    const product = await Product.findById(productId);
    if (!product) throw new AppError("Product not found", 404);

    const useVariantStock = await this.shouldUseVariantStock(product);

    if (useVariantStock) {
      return this.getVariantStockInfo(product);
    } else {
      return this.getRegularStockInfo(product);
    }
  }

  /**
   * Get stock info for variant-based products
   */
  private static getVariantStockInfo(product: IProduct): StockInfo {
    const stockByVariant = new Map<string, number>();
    let totalStock = 0;
    let lowestStock = Infinity;
    let outOfStockVariants = 0;
    let inactiveVariants = 0;
    let activeVariants = 0;

    product.variants.forEach((variant) => {
      // Handle Map to Object conversion if needed
      if (variant.attributes instanceof Map) {
        variant.attributes = Object.fromEntries(variant.attributes) as any;
      }

      // Count inactive variants separately
      if (!variant.isActive) {
        inactiveVariants++;
        return;
      }

      activeVariants++;
      const stock = variant.stock || 0;
      stockByVariant.set(variant.variantId, stock);
      totalStock += stock;
      if (stock < lowestStock) lowestStock = stock;
      if (stock === 0) outOfStockVariants++;
    });

    return {
      hasVariants: true,
      isVariantProduct: true,
      totalStock,
      stockByVariant,
      lowestStock: lowestStock === Infinity ? 0 : lowestStock,
      availableVariants: activeVariants - outOfStockVariants,
      outOfStockVariants,
      totalVariants: product.variants.length,
      activeVariants,
      inactiveVariants,
    };
  }

  /**
   * Get stock info for regular products
   */
  private static getRegularStockInfo(product: IProduct): StockInfo {
    const stockField = product.customFields?.find(
      (f) => f.fieldKey === "stock"
    );
    const stock = stockField?.value || 0;

    return {
      hasVariants: false,
      isVariantProduct: false,
      totalStock: stock,
      lowestStock: stock,
    };
  }

  /**
   * Validate stock availability for purchase
   */
  static async validateStockForPurchase(
    productId: string,
    quantity: number,
    variantAttributes?: Record<string, string>
  ): Promise<{
    canPurchase: boolean;
    availableStock: number;
    message?: string;
  }> {
    const product = await Product.findById(productId);
    if (!product) throw new AppError("Product not found", 404);

    const storeSettings = await StoreSettings.getSettings();
    const useVariantStock = await this.shouldUseVariantStock(product);

    if (useVariantStock && variantAttributes) {
      // Validate variant stock - use attribute matching for reliability
      const variant = this.findVariantByAttributes(product, variantAttributes);

      if (!variant) {
        // Try with generated variantId as fallback
        const variantId = this.generateVariantId(variantAttributes);
        const variantById = product.variants.find((v) => v.variantId === variantId);
        
        if (!variantById) {
          return {
            canPurchase: false,
            availableStock: 0,
            message: "Variant not found",
          };
        }
        
        return this.validateVariantStock(variantById, quantity, storeSettings);
      }

      return this.validateVariantStock(variant, quantity, storeSettings);
    } else {
      // Regular stock validation
      const stockField = product.customFields?.find(
        (f) => f.fieldKey === "stock"
      );
      const availableStock = stockField?.value || 0;
      const canPurchase =
        availableStock >= quantity ||
        storeSettings.stockManagement.allowBackorders;

      return {
        canPurchase,
        availableStock,
        message: this.getStockMessage(availableStock, quantity, storeSettings),
      };
    }
  }

  /**
   * Update stock after purchase or return
   */
  static async updateStock(
    productId: string,
    quantity: number,
    operation: "decrease" | "increase",
    variantAttributes?: Record<string, string>
  ): Promise<void> {
    const product = await Product.findById(productId);
    if (!product) throw new AppError("Product not found", 404);

    const useVariantStock = await this.shouldUseVariantStock(product);

    if (useVariantStock && variantAttributes) {
      // Update variant stock - use attribute matching for reliability
      const variant = this.findVariantByAttributes(product, variantAttributes);
      
      if (!variant) {
        throw new AppError("Variant not found", 404);
      }
      
      const variantIndex = product.variants.findIndex(
        (v) => v.variantId === variant.variantId
      );

      if (variantIndex === -1) {
        throw new AppError("Variant not found", 404);
      }

      // Only update if variant is active
      if (!product.variants[variantIndex].isActive) {
        throw new AppError("Cannot update stock for inactive variant", 400);
      }

      const currentStock = product.variants[variantIndex].stock || 0;
      const newStock =
        operation === "decrease"
          ? Math.max(0, currentStock - quantity)
          : currentStock + quantity;

      await Product.findByIdAndUpdate(productId, {
        [`variants.${variantIndex}.stock`]: newStock,
      });
    } else {
      // Update regular stock
      const stockFieldIndex = product.customFields.findIndex(
        (f) => f.fieldKey === "stock"
      );

      if (stockFieldIndex === -1) return;

      const currentStock = product.customFields[stockFieldIndex].value || 0;
      const newStock =
        operation === "decrease"
          ? Math.max(0, currentStock - quantity)
          : currentStock + quantity;

      await Product.findByIdAndUpdate(productId, {
        [`customFields.${stockFieldIndex}.value`]: newStock,
      });
    }
  }

  static generateVariantId(attributes: Record<string, string>): string {
    // Sort keys to ensure consistency
    const sortedKeys = Object.keys(attributes).sort();

    // Create string in format: "key1:value1|key2:value2"
    const values = sortedKeys
      .map((key) => `${key}:${attributes[key]}`)
      .join("|"); // Changed from "-" to "|" to match backend generation

    // Create base64 encoded ID
    const base64 = Buffer.from(values).toString("base64");

    // Remove special characters to create clean ID
    return base64.replace(/[^a-zA-Z0-9]/g, "");
  }

  /**
   * Alternative: Find variant by matching attributes instead of variantId
   */
  static findVariantByAttributes(
    product: any,
    attributes: Record<string, string>
  ): any | null {
    if (!product.variants || product.variants.length === 0) {
      return null;
    }

    return product.variants.find((variant: any) => {
      const variantAttrs =
        variant.attributes instanceof Map
          ? Object.fromEntries(variant.attributes)
          : variant.attributes;

      // Check if all attributes match
      return Object.keys(attributes).every(
        (key) => variantAttrs[key] === attributes[key]
      );
    });
  }

  /**
   * Validate stock for a specific variant
   */
  private static validateVariantStock(
    variant: any,
    quantity: number,
    storeSettings: any
  ): {
    canPurchase: boolean;
    availableStock: number;
    message?: string;
  } {
    // Check if variant is active
    if (!variant.isActive) {
      return {
        canPurchase: false,
        availableStock: 0,
        message: "This variant is currently unavailable",
      };
    }

    const variantStock = variant.stock || 0; // ✅ Get variant's actual stock
    const canPurchase =
      variantStock >= quantity ||
      storeSettings.stockManagement.allowBackorders;

    return {
      canPurchase,
      availableStock: variantStock, // ✅ Return variant's actual stock
      message: this.getStockMessage(variantStock, quantity, storeSettings),
    };
  }

  /**
   * Generate unique variant ID from attributes - MAKE THIS PUBLIC
   */

  private static getStockMessage(
    availableStock: number,
    requestedQuantity: number,
    settings: any
  ): string {
    if (availableStock >= requestedQuantity) {
      return "";
    }

    if (availableStock === 0) {
      return settings.stockManagement.allowBackorders
        ? "Out of stock - Will be backordered"
        : "Out of stock";
    }

    return `Only ${availableStock} items available`;
  }
}
