// backend/controllers/admin.controller.ts - FIXED for independent stock logic

import { Response } from "express";
import Order from "../models/Order";
import Product from "../models/Product";
import User from "../models/User";
import { AuthRequest } from "../middleware/auth";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { startOfMonth, endOfMonth, subMonths } from "date-fns";
import StoreSettings from "../models/StoreSettings";
import ProductFieldSettings from "../models/ProductFieldSettings";
import { StockStrategyService } from "../services/stockStrategy.service";
import { StockService } from "../services/stock.service";

// FIXED: Helper function to get stock value from product
const getStockValue = (product: any): number | null => {
  const stockField = product.customFields?.find(
    (field: any) => field.fieldKey === "stock"
  );
  return stockField ? stockField.value ?? 0 : null;
};

// FIXED: Updated getDashboardStats with proper stock logic
export const getDashboardStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    // Get current month stats
    const now = new Date();
    const startOfThisMonth = startOfMonth(now);
    const endOfThisMonth = endOfMonth(now);

    // Get store settings and stock field status
    const storeSettings = await StoreSettings.getSettings();
    const stockField = await ProductFieldSettings.findOne({
      fieldKey: "stock",
      isEnabled: true,
    });

    const stockManagementEnabled =
      storeSettings?.stockManagement?.isEnabled || false;
    const stockFieldEnabled = !!stockField;
    const lowStockThreshold =
      storeSettings?.stockManagement?.lowStockThreshold || 10;

    // Total revenue
    const totalRevenue = await Order.aggregate([
      { $match: { isPaid: true } },
      { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]);

    // Revenue this month
    const revenueThisMonth = await Order.aggregate([
      {
        $match: {
          isPaid: true,
          createdAt: { $gte: startOfThisMonth, $lte: endOfThisMonth },
        },
      },
      { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]);

    // Order counts
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({
      orderStatus: "pending",
    });

    // Product counts
    const totalProducts = await Product.countDocuments({
      isActive: true,
      isDeleted: { $ne: true },
    });

    // FIXED: Stock-related counts - calculate when stock management is enabled
    let lowStockProducts = 0;
    let outOfStockProducts = 0;
    let stockStats = {
      stockFieldEnabled,
      stockManagementEnabled,
      lowStockThreshold,
      message: "",
    };

    if (stockManagementEnabled) {
      // Get all active products and check their stock manually
      const activeProducts = await Product.find(
        { isActive: true, isDeleted: { $ne: true } },
        { customFields: 1 }
      );

      let lowStock = 0;
      let outOfStock = 0;
      let withStock = 0;
      let withoutStock = 0;

      activeProducts.forEach((product) => {
        const stockValue = getStockValue(product);

        if (stockValue === null) {
          withoutStock++;
        } else {
          withStock++;
          if (stockValue === 0) {
            outOfStock++;
          } else if (stockValue > 0 && stockValue <= lowStockThreshold) {
            lowStock++;
          }
        }
      });

      lowStockProducts = lowStock;
      outOfStockProducts = outOfStock;

      stockStats.message = `Stock management active: ${withStock} products with stock data, ${lowStock} low stock, ${outOfStock} out of stock`;
    } else {
      stockStats.message =
        "Stock management disabled - enable in store settings to track inventory";
    }

    // User counts
    const totalUsers = await User.countDocuments({ role: "user" });
    const newUsers = await User.countDocuments({
      role: "user",
      createdAt: { $gte: startOfThisMonth },
    });

    // Revenue chart data (last 12 months)
    const revenueChart = await Promise.all(
      Array.from({ length: 12 }, async (_, i) => {
        const date = subMonths(now, i);
        const start = startOfMonth(date);
        const end = endOfMonth(date);

        const revenue = await Order.aggregate([
          {
            $match: {
              isPaid: true,
              createdAt: { $gte: start, $lte: end },
            },
          },
          { $group: { _id: null, total: { $sum: "$totalPrice" } } },
        ]);

        return {
          name: date.toLocaleString("default", { month: "short" }),
          total: revenue[0]?.total || 0,
        };
      })
    ).then((data) => data.reverse());

    // Recent orders
    const recentOrders = await Order.find()
      .populate("user", "name email")
      .sort("-createdAt")
      .limit(5)
      .select("orderNumber totalPrice orderStatus createdAt");

    res.json({
      totalRevenue: totalRevenue[0]?.total || 0,
      revenueGrowth: calculateGrowthPercentage(
        revenueThisMonth[0]?.total || 0,
        revenueChart[revenueChart.length - 2]?.total || 0
      ),
      totalOrders,
      pendingOrders,
      totalProducts,
      // FIXED: Return stock data based on stock management setting
      lowStockProducts,
      outOfStockProducts,
      totalUsers,
      newUsers,
      revenueChart,
      recentOrders,
      // FIXED: Add stock configuration info for frontend
      stockConfiguration: stockStats,
    });
  }
);

// backend/src/controllers/admin.controller.ts - Updated product stats
{
  /*
export const getProductStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const includeDeleted = req.query.includeDeleted === "true";

    try {
      const { isEnabled, settings } =
        await StockService.isStockManagementActive();

      const filter: any = {};
      if (!includeDeleted) {
        filter.isDeleted = { $ne: true };
      }

      const allProducts = await Product.find(filter);

      // Separate products by type
      const variantProducts = [];
      const regularProducts = [];

      for (const product of allProducts) {
        const stockInfo = await StockStrategyService.getProductStockInfo(
          product._id.toString()
        );

        if (stockInfo.isVariantProduct) {
          variantProducts.push({ product, stockInfo });
        } else {
          regularProducts.push({ product, stockInfo });
        }
      }

      // Calculate stats
      const stats = {
        total: allProducts.length,
        active: allProducts.filter((p) => p.isActive).length,
        inactive: allProducts.filter((p) => !p.isActive).length,
        deleted: allProducts.filter((p) => p.isDeleted).length,

        // Variant products stats
        variantProducts: variantProducts.length,
        variantProductsOutOfStock: variantProducts.filter(
          ({ stockInfo }) => stockInfo.totalStock === 0
        ).length,
        variantProductsLowStock: variantProducts.filter(
          ({ stockInfo }) =>
            stockInfo.lowestStock > 0 &&
            stockInfo.lowestStock <= settings.lowStockThreshold
        ).length,

        // Regular products stats
        regularProducts: regularProducts.length,
        regularProductsOutOfStock: regularProducts.filter(
          ({ stockInfo }) => stockInfo.totalStock === 0
        ).length,
        regularProductsLowStock: regularProducts.filter(
          ({ stockInfo }) =>
            stockInfo.totalStock > 0 &&
            stockInfo.totalStock <= settings.lowStockThreshold
        ).length,

        // Combined stats
        totalOutOfStock: 0,
        totalLowStock: 0,

        // Settings
        stockManagementEnabled: isEnabled,
        stockFieldEnabled: settings.stockFieldEnabled,
        hasVariantFields: settings.hasVariantFields,
      };

      stats.totalOutOfStock =
        stats.variantProductsOutOfStock + stats.regularProductsOutOfStock;
      stats.totalLowStock =
        stats.variantProductsLowStock + stats.regularProductsLowStock;

      res.json({
        success: true,
        ...stats,
        lowStockThreshold: settings.lowStockThreshold || 10,
        settings: {
          stockManagement: settings,
          variantFields: settings.variantFields,
        },
        breakdown: {
          variant: {
            total: variantProducts.length,
            outOfStock: stats.variantProductsOutOfStock,
            lowStock: stats.variantProductsLowStock,
          },
          regular: {
            total: regularProducts.length,
            outOfStock: stats.regularProductsOutOfStock,
            lowStock: stats.regularProductsLowStock,
          },
        },
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error in getProductStats:", error);
      throw new AppError("Failed to get product statistics", 500);
    }
  }
);
*/
}

// FIXED: Update getProductAnalytics with proper stock handling
export const getProductAnalytics = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    // Get stock field status
    const stockField = await ProductFieldSettings.findOne({
      fieldKey: "stock",
      isEnabled: true,
    });
    const stockFieldEnabled = !!stockField;

    // Top selling products
    const topProducts = await Order.aggregate([
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$orderItems.product",
          totalSold: { $sum: "$orderItems.quantity" },
          revenue: {
            $sum: { $multiply: ["$orderItems.price", "$orderItems.quantity"] },
          },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
    ]);

    // FIXED: Add stock information to top products if stock field is enabled
    const enhancedTopProducts = stockFieldEnabled
      ? topProducts.map((item) => {
          const stockValue = getStockValue(item.product);
          return {
            ...item,
            stockInfo: {
              hasStock: stockValue !== null,
              quantity: stockValue,
              status:
                stockValue === null
                  ? "No Stock Data"
                  : stockValue === 0
                  ? "Out of Stock"
                  : stockValue <= 10
                  ? "Low Stock"
                  : "In Stock",
            },
          };
        })
      : topProducts.map((item) => ({
          ...item,
          stockInfo: {
            hasStock: false,
            message: "Stock field not enabled",
          },
        }));

    // Category performance
    const categoryPerformance = await Order.aggregate([
      { $unwind: "$orderItems" },
      {
        $lookup: {
          from: "products",
          localField: "orderItems.product",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $group: {
          _id: "$product.category",
          totalSold: { $sum: "$orderItems.quantity" },
          revenue: {
            $sum: { $multiply: ["$orderItems.price", "$orderItems.quantity"] },
          },
        },
      },
      { $sort: { revenue: -1 } },
    ]);

    res.json({
      success: true,
      topProducts: enhancedTopProducts,
      categoryPerformance,
      stockFieldEnabled,
      analysisNote: stockFieldEnabled
        ? "Stock data included in product analytics"
        : "Enable stock field to see inventory levels in analytics",
    });
  }
);

function calculateGrowthPercentage(current: number, previous: number): number {
  if (previous === 0) return 100;
  return Math.round(((current - previous) / previous) * 100);
}

export const getAllOrders = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const query: any = { orderStatus: { $ne: "draft" } };

    // Status filter
    if (req.query.status && req.query.status !== "all") {
      query.orderStatus = req.query.status;
    }

    // Payment status filter
    if (req.query.paymentStatus === "paid") {
      query.isPaid = true;
    } else if (req.query.paymentStatus === "unpaid") {
      query.isPaid = false;
    }

    // Date range filter
    const dateRange = req.query.dateRange as string;
    if (dateRange && dateRange !== "all") {
      const now = new Date();
      let startDate = new Date();

      switch (dateRange) {
        case "today":
          startDate.setHours(0, 0, 0, 0);
          break;
        case "yesterday":
          startDate.setDate(now.getDate() - 1);
          startDate.setHours(0, 0, 0, 0);
          now.setDate(now.getDate() - 1);
          now.setHours(23, 59, 59, 999);
          break;
        case "week":
          startDate.setDate(now.getDate() - 7);
          break;
        case "month":
          startDate.setMonth(now.getMonth() - 1);
          break;
        case "year":
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }

      query.createdAt = { $gte: startDate, $lte: now };
    }

    // Search filter
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search as string, "i");
      query.$or = [
        { orderNumber: searchRegex },
        { "user.name": searchRegex },
        { "user.email": searchRegex },
      ];
    }

    // Execute query with aggregation for user data
    const orders = await Order.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "user",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: query },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      orders,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    });
  }
);

export const updateOrderStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { status, trackingNumber } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    order.orderStatus = status;

    if (status === "shipped" && trackingNumber) {
      order.trackingNumber = trackingNumber;
    }

    if (status === "delivered") {
      order.isDelivered = true;
      order.deliveredAt = new Date();
    }

    await order.save();

    res.json({
      success: true,
      order,
    });
  }
);

export const getAllUsers = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const users = await User.find()
      .select("-password")
      .sort("-createdAt")
      .limit(limit)
      .skip(skip);

    const total = await User.countDocuments();

    res.json({
      success: true,
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    });
  }
);

export const updateUserRole = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { role } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    user.role = role;
    await user.save();

    res.json({
      success: true,
      user,
    });
  }
);

export const deleteUser = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.role === "admin") {
      throw new AppError("Cannot delete admin user", 400);
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: "User deleted successfully",
    });
  }
);

export const getOrderStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);

    // Get various order counts
    const [
      totalOrders,
      pendingOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      todayOrders,
      todayRevenue,
      monthRevenue,
    ] = await Promise.all([
      Order.countDocuments({ orderStatus: { $ne: "draft" } }),
      Order.countDocuments({ orderStatus: "pending" }),
      Order.countDocuments({ orderStatus: "processing" }),
      Order.countDocuments({ orderStatus: "shipped" }),
      Order.countDocuments({ orderStatus: "delivered" }),
      Order.countDocuments({ orderStatus: "cancelled" }),
      Order.countDocuments({
        createdAt: { $gte: today },
        orderStatus: { $ne: "draft" },
      }),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: today },
            isPaid: true,
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalPrice" },
          },
        },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: thisMonth },
            isPaid: true,
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalPrice" },
          },
        },
      ]),
    ]);

    res.json({
      success: true,
      totalOrders,
      pendingOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      todayOrders,
      todayRevenue: todayRevenue[0]?.total || 0,
      monthRevenue: monthRevenue[0]?.total || 0,
    });
  }
);
