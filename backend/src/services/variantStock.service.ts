// backend/src/services/variantStock.service.ts - Complete rewrite
import Product, { IProduct, IProductVariant } from "../models/Product";
import { AppError } from "../middleware/errorHandler";
import StoreSettings from "../models/StoreSettings";
import { StockStrategyService } from "./stockStrategy.service";

export class VariantStockService {
  /**
   * Generate unique variant ID from attributes
   */
  static generateVariantId(attributes: { [key: string]: string }): string {
    const sortedKeys = Object.keys(attributes).sort();
    const values = sortedKeys
      .map((key) => `${key}:${attributes[key]}`)
      .join("-");
    return Buffer.from(values)
      .toString("base64")
      .replace(/[^a-zA-Z0-9]/g, "");
  }

  static async upsertVariant(
    productId: string,
    variantData: {
      attributes: { [key: string]: string };
      sku: string;
      stock: number;
      price?: number;
      comparePrice?: number;
      images?: string[];
    }
  ): Promise<IProductVariant> {
    const product = await Product.findById(productId);
    if (!product) throw new AppError("Product not found", 404);

    const variantId = this.generateVariantId(variantData.attributes);
    const existingIndex = product.variants.findIndex(
      (v) => v.variantId === variantId
    );

    const variant: IProductVariant = {
      variantId,
      attributes: variantData.attributes,
      sku: variantData.sku,
      stock: variantData.stock,
      price: variantData.price,
      comparePrice: variantData.comparePrice,
      images: variantData.images,
      isActive: true,
    };

    if (existingIndex !== -1) {
      // Update existing variant
      product.variants[existingIndex] = variant;
    } else {
      // Add new variant
      product.variants.push(variant);
    }

    await product.save();
    return variant;
  }

  /**
   * Get variant stock - delegates to StockStrategyService
   */
  static async getVariantStock(
    productId: string,
    variantAttributes: { [key: string]: string }
  ): Promise<{
    stock: number;
    variant: IProductVariant | null;
    isActive: boolean;
  }> {
    const product = await Product.findById(productId);
    if (!product) throw new AppError("Product not found", 404);

    const stockInfo = await StockStrategyService.getProductStockInfo(productId);

    if (!stockInfo.isVariantProduct) {
      return {
        stock: stockInfo.totalStock,
        variant: null,
        isActive: true,
      };
    }

    const variantId = this.generateVariantId(variantAttributes);
    const variant = product.variants.find((v) => v.variantId === variantId);

    return {
      stock: variant?.isActive ? variant?.stock || 0 : 0,
      variant: variant || null,
      isActive: variant?.isActive || false,
    };
  }

  /**
   * Validate variant stock availability - delegates to main stock service
   */
  static async validateVariantStock(
    productId: string,
    variantAttributes: { [key: string]: string } | null,
    requestedQuantity: number
  ): Promise<{
    isValid: boolean;
    message?: string;
    availableStock: number;
    canPurchase: boolean;
  }> {
    const product = await Product.findById(productId);
    if (!product) throw new AppError("Product not found", 404);

    // ✅ Get variant directly to return accurate stock
    if (variantAttributes) {
      const variant = StockStrategyService.findVariantByAttributes(
        product,
        variantAttributes
      );

      if (!variant) {
        return {
          isValid: false,
          message: "Variant not found",
          availableStock: 0,
          canPurchase: false,
        };
      }

      const variantStock = variant.stock || 0;
      const storeSettings = await StoreSettings.getSettings();
      const canPurchase = 
        variantStock >= requestedQuantity || 
        storeSettings.stockManagement.allowBackorders;

      return {
        isValid: canPurchase,
        availableStock: variantStock, // ✅ Return actual variant stock
        canPurchase,
        message: variantStock < requestedQuantity 
          ? `Only ${variantStock} available for this variant`
          : undefined,
      };
    }

    // Fallback to regular stock service
    const { StockService } = await import("./stock.service");
    const result = await StockService.validateStockAvailability(
      productId,
      requestedQuantity,
      variantAttributes || undefined
    );

    return {
      isValid: result.isValid,
      message: result.message,
      availableStock: result.availableStock,
      canPurchase: result.canPurchase || false,
    };
  }

  /**
   * Update variant stock - delegates to StockStrategyService
   */
  static async updateVariantStock(
    productId: string,
    variantAttributes: { [key: string]: string } | null,
    quantity: number,
    operation: "decrease" | "increase" | "set"
  ): Promise<void> {
    await StockStrategyService.updateStock(
      productId,
      quantity,
      operation === "set" ? "decrease" : operation,
      variantAttributes || undefined
    );
  }

  /**
   * Get all variant stock info for a product
   */
  static async getAllVariantStock(productId: string): Promise<{
    variants: Array<{
      variantId: string;
      attributes: Record<string, string>;
      stock: number;
      sku: string;
      price?: number;
      isActive: boolean;
      status: string;
    }>;
    totalStock: number;
    activeStock: number;
    hasLowStock: boolean;
    hasOutOfStock: boolean;
    hasInactiveVariants: boolean;
  }> {
    const product = await Product.findById(productId);
    if (!product || !product.hasVariants) {
      throw new AppError("Product not found or not a variant product", 404);
    }

    const storeSettings = await StoreSettings.getSettings();
    const lowStockThreshold = storeSettings.stockManagement.lowStockThreshold;

    let totalStock = 0;
    let activeStock = 0;
    let hasLowStock = false;
    let hasOutOfStock = false;
    let hasInactiveVariants = false;

    const variants = product.variants.map((variant) => {
      const stock = variant.stock || 0;

      if (variant.isActive) {
        activeStock += stock;
        if (stock === 0) hasOutOfStock = true;
        if (stock > 0 && stock <= lowStockThreshold) hasLowStock = true;
      } else {
        hasInactiveVariants = true;
      }

      totalStock += stock;

      let status = "In Stock";
      if (!variant.isActive) {
        status = "Disabled";
      } else if (stock === 0) {
        status = "Out of Stock";
      } else if (stock <= lowStockThreshold) {
        status = "Low Stock";
      }

      let attributesObj: Record<string, string> = {};
      if (variant.attributes instanceof Map) {
        attributesObj = Object.fromEntries(variant.attributes);
      } else if (typeof variant.attributes === "object") {
        attributesObj = variant.attributes as Record<string, string>;
      }

      return {
        variantId: variant.variantId,
        attributes: attributesObj,
        stock,
        sku: variant.sku,
        price: variant.price,
        isActive: variant.isActive,
        status,
      };
    });

    return {
      variants,
      totalStock,
      activeStock,
      hasLowStock,
      hasOutOfStock,
      hasInactiveVariants,
    };
  }

  /**
   * Bulk update variant stock
   */
  static async bulkUpdateVariantStock(
    productId: string,
    updates: Array<{
      variantId: string;
      stock: number;
    }>
  ): Promise<void> {
    const product = await Product.findById(productId);
    if (!product || !product.hasVariants) {
      throw new AppError("Product not found or not a variant product", 404);
    }

    for (const update of updates) {
      const variantIndex = product.variants.findIndex(
        (v) => v.variantId === update.variantId
      );

      if (variantIndex !== -1) {
        product.variants[variantIndex].stock = update.stock;
      }
    }

    await product.save();
  }
}
