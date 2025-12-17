"use strict";
// backend/controllers/admin.controller.ts - FIXED for independent stock logic
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOrderStats = exports.deleteUser = exports.updateUserRole = exports.getAllUsers = exports.updateOrderStatus = exports.getAllOrders = exports.getProductAnalytics = exports.getDashboardStats = void 0;
const Order_1 = __importDefault(require("../models/Order"));
const Product_1 = __importDefault(require("../models/Product"));
const User_1 = __importDefault(require("../models/User"));
const errorHandler_1 = require("../middleware/errorHandler");
const date_fns_1 = require("date-fns");
const StoreSettings_1 = __importDefault(require("../models/StoreSettings"));
const ProductFieldSettings_1 = __importDefault(require("../models/ProductFieldSettings"));
// FIXED: Helper function to get stock value from product
const getStockValue = (product) => {
    const stockField = product.customFields?.find((field) => field.fieldKey === "stock");
    return stockField ? stockField.value ?? 0 : null;
};
// FIXED: Updated getDashboardStats with proper stock logic
exports.getDashboardStats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    // Get current month stats
    const now = new Date();
    const startOfThisMonth = (0, date_fns_1.startOfMonth)(now);
    const endOfThisMonth = (0, date_fns_1.endOfMonth)(now);
    // Get store settings and stock field status
    const storeSettings = await StoreSettings_1.default.getSettings();
    const stockField = await ProductFieldSettings_1.default.findOne({
        fieldKey: "stock",
        isEnabled: true,
    });
    const stockManagementEnabled = storeSettings?.stockManagement?.isEnabled || false;
    const stockFieldEnabled = !!stockField;
    const lowStockThreshold = storeSettings?.stockManagement?.lowStockThreshold || 10;
    // Total revenue
    const totalRevenue = await Order_1.default.aggregate([
        { $match: { isPaid: true } },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]);
    // Revenue this month
    const revenueThisMonth = await Order_1.default.aggregate([
        {
            $match: {
                isPaid: true,
                createdAt: { $gte: startOfThisMonth, $lte: endOfThisMonth },
            },
        },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]);
    // Order counts
    const totalOrders = await Order_1.default.countDocuments();
    const pendingOrders = await Order_1.default.countDocuments({
        orderStatus: "pending",
    });
    // Product counts
    const totalProducts = await Product_1.default.countDocuments({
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
        const activeProducts = await Product_1.default.find({ isActive: true, isDeleted: { $ne: true } }, { customFields: 1 });
        let lowStock = 0;
        let outOfStock = 0;
        let withStock = 0;
        let withoutStock = 0;
        activeProducts.forEach((product) => {
            const stockValue = getStockValue(product);
            if (stockValue === null) {
                withoutStock++;
            }
            else {
                withStock++;
                if (stockValue === 0) {
                    outOfStock++;
                }
                else if (stockValue > 0 && stockValue <= lowStockThreshold) {
                    lowStock++;
                }
            }
        });
        lowStockProducts = lowStock;
        outOfStockProducts = outOfStock;
        stockStats.message = `Stock management active: ${withStock} products with stock data, ${lowStock} low stock, ${outOfStock} out of stock`;
    }
    else {
        stockStats.message =
            "Stock management disabled - enable in store settings to track inventory";
    }
    // User counts
    const totalUsers = await User_1.default.countDocuments({ role: "user" });
    const newUsers = await User_1.default.countDocuments({
        role: "user",
        createdAt: { $gte: startOfThisMonth },
    });
    // Revenue chart data (last 12 months)
    const revenueChart = await Promise.all(Array.from({ length: 12 }, async (_, i) => {
        const date = (0, date_fns_1.subMonths)(now, i);
        const start = (0, date_fns_1.startOfMonth)(date);
        const end = (0, date_fns_1.endOfMonth)(date);
        const revenue = await Order_1.default.aggregate([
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
    })).then((data) => data.reverse());
    // Recent orders
    const recentOrders = await Order_1.default.find()
        .populate("user", "name email")
        .sort("-createdAt")
        .limit(5)
        .select("orderNumber totalPrice orderStatus createdAt");
    res.json({
        totalRevenue: totalRevenue[0]?.total || 0,
        revenueGrowth: calculateGrowthPercentage(revenueThisMonth[0]?.total || 0, revenueChart[revenueChart.length - 2]?.total || 0),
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
});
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
exports.getProductAnalytics = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    // Get stock field status
    const stockField = await ProductFieldSettings_1.default.findOne({
        fieldKey: "stock",
        isEnabled: true,
    });
    const stockFieldEnabled = !!stockField;
    // Top selling products
    const topProducts = await Order_1.default.aggregate([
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
                    status: stockValue === null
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
    const categoryPerformance = await Order_1.default.aggregate([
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
});
function calculateGrowthPercentage(current, previous) {
    if (previous === 0)
        return 100;
    return Math.round(((current - previous) / previous) * 100);
}
exports.getAllOrders = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const query = { orderStatus: { $ne: "draft" } };
    // Status filter
    if (req.query.status && req.query.status !== "all") {
        query.orderStatus = req.query.status;
    }
    // Payment status filter
    if (req.query.paymentStatus === "paid") {
        query.isPaid = true;
    }
    else if (req.query.paymentStatus === "unpaid") {
        query.isPaid = false;
    }
    // Date range filter
    const dateRange = req.query.dateRange;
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
        const searchRegex = new RegExp(req.query.search, "i");
        query.$or = [
            { orderNumber: searchRegex },
            { "user.name": searchRegex },
            { "user.email": searchRegex },
        ];
    }
    // Execute query with aggregation for user data
    const orders = await Order_1.default.aggregate([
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
    const total = await Order_1.default.countDocuments(query);
    res.json({
        success: true,
        orders,
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
    });
});
exports.updateOrderStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { status, trackingNumber } = req.body;
    const order = await Order_1.default.findById(req.params.id);
    if (!order) {
        throw new errorHandler_1.AppError("Order not found", 404);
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
});
exports.getAllUsers = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const users = await User_1.default.find()
        .select("-password")
        .sort("-createdAt")
        .limit(limit)
        .skip(skip);
    const total = await User_1.default.countDocuments();
    res.json({
        success: true,
        users,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
    });
});
exports.updateUserRole = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { role } = req.body;
    const user = await User_1.default.findById(req.params.id);
    if (!user) {
        throw new errorHandler_1.AppError("User not found", 404);
    }
    user.role = role;
    await user.save();
    res.json({
        success: true,
        user,
    });
});
exports.deleteUser = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_1.default.findById(req.params.id);
    if (!user) {
        throw new errorHandler_1.AppError("User not found", 404);
    }
    if (user.role === "admin") {
        throw new errorHandler_1.AppError("Cannot delete admin user", 400);
    }
    await user.deleteOne();
    res.json({
        success: true,
        message: "User deleted successfully",
    });
});
exports.getOrderStats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    // Get various order counts
    const [totalOrders, pendingOrders, processingOrders, shippedOrders, deliveredOrders, cancelledOrders, todayOrders, todayRevenue, monthRevenue,] = await Promise.all([
        Order_1.default.countDocuments({ orderStatus: { $ne: "draft" } }),
        Order_1.default.countDocuments({ orderStatus: "pending" }),
        Order_1.default.countDocuments({ orderStatus: "processing" }),
        Order_1.default.countDocuments({ orderStatus: "shipped" }),
        Order_1.default.countDocuments({ orderStatus: "delivered" }),
        Order_1.default.countDocuments({ orderStatus: "cancelled" }),
        Order_1.default.countDocuments({
            createdAt: { $gte: today },
            orderStatus: { $ne: "draft" },
        }),
        Order_1.default.aggregate([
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
        Order_1.default.aggregate([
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
});
