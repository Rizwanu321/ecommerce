// backend/src/services/product.service.ts
import Product from "../models/Product";
import StoreSettings from "../models/StoreSettings";
import { StockService } from "./stock.service";
import { getStockStatus, getCanPurchase } from "../utils/stockHelpers";

export class ProductService {
  static async getProductWithStockInfo(productId: string) {
    const product = await Product.findById(productId);
    if (!product) return null;

    const stockInfo = await StockService.getAvailableStock(productId);
    const { isEnabled, settings } =
      await StockService.isStockManagementActive();

    const stockValue = StockService.getProductStock(product);
    const hasStock = StockService.productHasStockField(product);

    return {
      ...product.toObject(),
      stockInfo: {
        stockManagementEnabled: isEnabled,
        stockFieldEnabled: settings.stockFieldEnabled,
        hasStock,
        value: stockValue,
        availableStock: stockValue, // In simplified system, available = total
        reservedStock: 0, // No reservations in simplified system
        status: getStockStatus(
          stockValue,
          settings.lowStockThreshold || 10,
          settings.stockFieldEnabled
        ),
        canPurchase: getCanPurchase(
          stockValue,
          isEnabled,
          settings.stockFieldEnabled,
          settings
        ),
        allowBackorders: settings.allowBackorders,
        showStock: settings.showStockCount && isEnabled && hasStock,
        lowStock:
          stockValue !== null && stockValue <= settings.lowStockThreshold,
      },
    };
  }
}
