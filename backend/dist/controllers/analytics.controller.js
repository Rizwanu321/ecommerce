"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductStockTrends = exports.getStockHistoryAnalytics = exports.getVariantAnalytics = exports.getStockTrends = exports.getStockReport = exports.getProductAnalytics = void 0;
const Product_1 = __importDefault(require("../models/Product"));
const StoreSettings_1 = __importDefault(require("../models/StoreSettings"));
const ProductFieldSettings_1 = __importDefault(require("../models/ProductFieldSettings"));
const errorHandler_1 = require("../middleware/errorHandler");
const mongoose_1 = __importDefault(require("mongoose"));
const StockHistory_1 = __importDefault(require("../models/StockHistory"));
// Helper functions
const getEnabledVariantFields = async () => {
    const variantFields = await ProductFieldSettings_1.default.find({
        fieldKey: { $in: ["size", "color", "varient", "weight", "volume"] },
        isEnabled: true,
    });
    return {
        fields: variantFields.map((f) => f.fieldKey),
        hasAny: variantFields.length > 0,
    };
};
const getFieldValue = (product, fieldKey) => {
    const field = product.customFields?.find((f) => f.fieldKey === fieldKey);
    return field?.value;
};
const getVariantStockStatus = (stock, threshold, isActive) => {
    if (!isActive)
        return "inactive";
    if (stock === 0)
        return "out-of-stock";
    if (stock <= threshold)
        return "low-stock";
    return "in-stock";
};
const getProductStockStatus = (stock, threshold, hasStockField) => {
    if (!hasStockField || stock === null)
        return "no-tracking";
    if (stock === 0)
        return "out-of-stock";
    if (stock <= threshold)
        return "low-stock";
    return "in-stock";
};
const getProductFieldValue = (product, fieldKey) => {
    const field = product.customFields?.find((f) => f.fieldKey === fieldKey);
    return field?.value;
};
/**
 * Get comprehensive product analytics with variant support
 */
exports.getProductAnalytics = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const includeDeleted = req.query.includeDeleted === "true";
    try {
        // Get settings
        const storeSettings = await StoreSettings_1.default.getSettings();
        const stockField = await ProductFieldSettings_1.default.findOne({
            fieldKey: "stock",
            isEnabled: true,
        });
        const variantFields = await ProductFieldSettings_1.default.find({
            fieldKey: { $in: ["size", "color", "varient", "weight", "volume"] },
            isEnabled: true,
        });
        const stockManagementEnabled = storeSettings?.stockManagement?.isEnabled || false;
        const stockFieldEnabled = !!stockField;
        const hasVariantFields = variantFields.length > 0;
        const lowStockThreshold = storeSettings?.stockManagement?.lowStockThreshold || 10;
        // Build filter
        const filter = {};
        if (!includeDeleted) {
            filter.isDeleted = { $ne: true };
        }
        const allProducts = await Product_1.default.find(filter).populate("category", "name");
        // Initialize counters
        let total = 0;
        let active = 0;
        let inactive = 0;
        let deleted = 0;
        let lowStock = 0;
        let outOfStock = 0;
        let productsWithStock = 0;
        let productsWithoutStock = 0;
        let stockNotApplicable = 0;
        // Breakdown counters
        const breakdown = {
            regular: {
                total: 0,
                active: 0,
                inactive: 0,
                inStock: 0,
                lowStock: 0,
                outOfStock: 0,
                noTracking: 0,
            },
            variant: {
                total: 0,
                active: 0,
                inactive: 0,
                products: {
                    inStock: 0,
                    lowStock: 0,
                    outOfStock: 0,
                    mixed: 0,
                },
                variants: {
                    total: 0,
                    active: 0,
                    inactive: 0,
                    inStock: 0,
                    lowStock: 0,
                    outOfStock: 0,
                },
            },
        };
        // Process each product
        for (const product of allProducts) {
            total++;
            // Count by status
            if (product.isDeleted) {
                deleted++;
                continue;
            }
            else if (product.isActive) {
                active++;
            }
            else {
                inactive++;
            }
            // Check if THIS specific product has stock field enabled
            const productHasStockField = product.availableFieldsAtCreation?.some((f) => f.fieldKey === "stock") || false;
            // Check if product uses variants - FIXED LOGIC
            const isVariantProduct = product.hasVariants &&
                product.variants &&
                product.variants.length > 0;
            if (isVariantProduct) {
                // VARIANT PRODUCT
                breakdown.variant.total++;
                if (product.isActive)
                    breakdown.variant.active++;
                else
                    breakdown.variant.inactive++;
                if (!product.isActive)
                    continue;
                if (productHasStockField) {
                    productsWithStock++;
                }
                let totalVariantStock = 0;
                let hasLowStockVariant = false;
                let hasOutOfStockVariant = false;
                let hasInStockVariant = false;
                let allVariantsOutOfStock = true;
                for (const variant of product.variants) {
                    breakdown.variant.variants.total++;
                    if (variant.isActive) {
                        breakdown.variant.variants.active++;
                        const variantStock = variant.stock || 0;
                        totalVariantStock += variantStock;
                        if (variantStock > lowStockThreshold) {
                            hasInStockVariant = true;
                            allVariantsOutOfStock = false;
                            breakdown.variant.variants.inStock++;
                        }
                        else if (variantStock > 0) {
                            hasLowStockVariant = true;
                            allVariantsOutOfStock = false;
                            breakdown.variant.variants.lowStock++;
                        }
                        else {
                            hasOutOfStockVariant = true;
                            breakdown.variant.variants.outOfStock++;
                        }
                    }
                    else {
                        breakdown.variant.variants.inactive++;
                    }
                }
                // Categorize variant product stock status
                if (allVariantsOutOfStock) {
                    outOfStock++;
                    breakdown.variant.products.outOfStock++;
                }
                else if (hasInStockVariant &&
                    !hasLowStockVariant &&
                    !hasOutOfStockVariant) {
                    breakdown.variant.products.inStock++;
                }
                else if (hasLowStockVariant || hasOutOfStockVariant) {
                    lowStock++;
                    breakdown.variant.products.lowStock++;
                    if (hasInStockVariant &&
                        (hasLowStockVariant || hasOutOfStockVariant)) {
                        breakdown.variant.products.mixed++;
                    }
                }
            }
            else {
                // REGULAR PRODUCT
                breakdown.regular.total++;
                if (product.isActive)
                    breakdown.regular.active++;
                else
                    breakdown.regular.inactive++;
                if (!product.isActive)
                    continue;
                if (productHasStockField) {
                    productsWithStock++;
                    const stockField = product.customFields?.find((f) => f.fieldKey === "stock");
                    const stockValue = stockField?.value;
                    const stock = stockValue !== null && stockValue !== undefined
                        ? Number(stockValue)
                        : null;
                    if (stock === 0) {
                        outOfStock++;
                        breakdown.regular.outOfStock++;
                    }
                    else if (stock !== null && stock <= lowStockThreshold) {
                        lowStock++;
                        breakdown.regular.lowStock++;
                    }
                    else if (stock !== null && stock > lowStockThreshold) {
                        breakdown.regular.inStock++;
                    }
                }
                else {
                    productsWithoutStock++;
                    stockNotApplicable++;
                    breakdown.regular.noTracking++;
                }
            }
        }
        // Build the response - ENSURE breakdown is included
        const response = {
            success: true,
            total,
            active,
            inactive,
            deleted,
            lowStock,
            outOfStock,
            productsWithStock,
            productsWithoutStock,
            stockNotApplicable,
            stockManagementEnabled,
            stockFieldEnabled,
            lowStockThreshold,
            breakdown: breakdown, // EXPLICITLY INCLUDE BREAKDOWN
            settings: {
                stockManagement: {
                    isEnabled: stockManagementEnabled,
                    lowStockThreshold,
                    outOfStockBehavior: storeSettings?.stockManagement?.outOfStockBehavior || "show",
                    trackStockQuantity: storeSettings?.stockManagement?.trackStockQuantity || true,
                    allowBackorders: storeSettings?.stockManagement?.allowBackorders || false,
                    stockReservationTime: storeSettings?.stockManagement?.stockReservationTime || 15,
                    stockFieldEnabled,
                    hasVariantFields,
                    variantFields: variantFields.map((f) => f.fieldKey),
                },
            },
            lastUpdated: new Date().toISOString(),
        };
        console.log("Analytics Response:", {
            regularTotal: breakdown.regular.total,
            variantTotal: breakdown.variant.total,
            hasBreakdown: !!response.breakdown,
        });
        res.json(response);
    }
    catch (error) {
        console.error("Error in getProductAnalytics:", error);
        throw new errorHandler_1.AppError("Failed to fetch product analytics", 500);
    }
});
/**
 * Get detailed stock report with variant information
 */
exports.getStockReport = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const includeDeleted = req.query.includeDeleted === "true";
    const category = req.query.category;
    const stockStatus = req.query.stockStatus;
    const search = req.query.search;
    try {
        const storeSettings = await StoreSettings_1.default.getSettings();
        const stockField = await ProductFieldSettings_1.default.findOne({
            fieldKey: "stock",
            isEnabled: true,
        });
        const { hasAny: hasVariantFields } = await getEnabledVariantFields();
        const stockManagementEnabled = storeSettings?.stockManagement?.isEnabled || false;
        const stockFieldEnabled = !!stockField;
        const lowStockThreshold = storeSettings?.stockManagement?.lowStockThreshold || 10;
        if (!stockManagementEnabled) {
            return res.json({
                success: true,
                message: "Stock management is not enabled",
                stockManagementEnabled: false,
                products: [],
            });
        }
        // Build filter
        const filter = {};
        if (!includeDeleted) {
            filter.isDeleted = { $ne: true };
            filter.isActive = true;
        }
        if (category && category !== "all") {
            filter.category = category;
        }
        if (search) {
            filter.$or = [
                { "customFields.value": { $regex: search, $options: "i" } },
            ];
        }
        // Populate category with proper typing
        const products = await Product_1.default.find(filter).populate({
            path: "category",
            select: "_id name",
        });
        // Process products
        const processedProducts = [];
        for (const product of products) {
            const productObj = product.toObject();
            const hasProductStockField = productObj.availableFieldsAtCreation?.some((f) => f.fieldKey === "stock");
            const name = getProductFieldValue(productObj, "name") || "Untitled Product";
            const images = getProductFieldValue(productObj, "images") || [];
            const isVariantProduct = productObj.hasVariants &&
                productObj.variants &&
                productObj.variants.length > 0 &&
                hasVariantFields;
            // FIX: Properly handle category typing
            let categoryId;
            let categoryName;
            // Type guard function
            const isPopulatedCategory = (cat) => {
                return cat && typeof cat === "object" && "name" in cat;
            };
            if (productObj.category) {
                if (isPopulatedCategory(productObj.category)) {
                    // Category is populated object
                    categoryId = productObj.category._id.toString();
                    categoryName = productObj.category.name;
                }
                else {
                    // Category is ObjectId
                    categoryId = String(productObj.category);
                    categoryName = undefined;
                }
            }
            if (isVariantProduct) {
                // VARIANT PRODUCT
                const variants = productObj.variants;
                const activeVariants = variants.filter((v) => v.isActive);
                let totalStock = 0;
                let lowestStock = Infinity;
                let highestStock = 0;
                const variantStocks = [];
                const variantDetails = variants.map((variant) => {
                    const stock = variant.stock || 0;
                    const isActive = variant.isActive !== false;
                    if (isActive) {
                        totalStock += stock;
                        variantStocks.push(stock);
                        if (stock < lowestStock)
                            lowestStock = stock;
                        if (stock > highestStock)
                            highestStock = stock;
                    }
                    return {
                        variantId: variant.variantId,
                        attributes: variant.attributes instanceof Map
                            ? Object.fromEntries(variant.attributes)
                            : variant.attributes,
                        stock,
                        isActive,
                        status: getVariantStockStatus(stock, lowStockThreshold, isActive),
                    };
                });
                const averageStock = variantStocks.length > 0
                    ? variantStocks.reduce((a, b) => a + b, 0) / variantStocks.length
                    : 0;
                // Determine overall product status
                let productStatus = "in-stock";
                const allOutOfStock = activeVariants.every((v) => (v.stock || 0) === 0);
                const someLowStock = activeVariants.some((v) => {
                    const stock = v.stock || 0;
                    return stock > 0 && stock <= lowStockThreshold;
                });
                const someOutOfStock = activeVariants.some((v) => (v.stock || 0) === 0);
                if (allOutOfStock) {
                    productStatus = "out-of-stock";
                }
                else if (someLowStock || someOutOfStock) {
                    productStatus = "low-stock";
                }
                const productData = {
                    _id: product._id.toString(),
                    name,
                    hasVariants: true,
                    isActive: productObj.isActive,
                    isDeleted: productObj.isDeleted || false,
                    totalVariants: variants.length,
                    activeVariants: activeVariants.length,
                    inactiveVariants: variants.length - activeVariants.length,
                    totalStock,
                    lowestStock: lowestStock === Infinity ? 0 : lowestStock,
                    highestStock,
                    averageStock: Math.round(averageStock),
                    variantDetails,
                    stockStatus: productStatus,
                    lastUpdated: product.updatedAt,
                    categoryId,
                    categoryName,
                    images: images.slice(0, 1),
                };
                if (!stockStatus ||
                    stockStatus === "all" ||
                    productStatus === stockStatus) {
                    processedProducts.push(productData);
                }
            }
            else {
                // REGULAR PRODUCT
                if (!hasProductStockField) {
                    const productData = {
                        _id: product._id.toString(),
                        name,
                        hasVariants: false,
                        isActive: productObj.isActive,
                        isDeleted: productObj.isDeleted || false,
                        stockValue: null,
                        stockStatus: "no-tracking",
                        lastUpdated: product.updatedAt,
                        categoryId,
                        categoryName,
                        images: images.slice(0, 1),
                    };
                    if (!stockStatus ||
                        stockStatus === "all" ||
                        stockStatus === "no-tracking") {
                        processedProducts.push(productData);
                    }
                    continue;
                }
                const stockValue = getProductFieldValue(productObj, "stock");
                const stock = stockValue !== null && stockValue !== undefined
                    ? Number(stockValue)
                    : null;
                const status = getProductStockStatus(stock, lowStockThreshold, hasProductStockField);
                const productData = {
                    _id: product._id.toString(),
                    name,
                    hasVariants: false,
                    isActive: productObj.isActive,
                    isDeleted: productObj.isDeleted || false,
                    stockValue: stock,
                    stockStatus: status,
                    lastUpdated: product.updatedAt,
                    categoryId,
                    categoryName,
                    images: images.slice(0, 1),
                };
                if (!stockStatus || stockStatus === "all" || status === stockStatus) {
                    processedProducts.push(productData);
                }
            }
        }
        // Group by status
        const groupedProducts = {
            inStock: processedProducts.filter((p) => p.stockStatus === "in-stock"),
            lowStock: processedProducts.filter((p) => p.stockStatus === "low-stock"),
            outOfStock: processedProducts.filter((p) => p.stockStatus === "out-of-stock"),
            noTracking: processedProducts.filter((p) => p.stockStatus === "no-tracking"),
        };
        res.json({
            success: true,
            stockManagementEnabled,
            stockFieldEnabled,
            hasVariantFields,
            totalProducts: processedProducts.length,
            summary: {
                inStock: groupedProducts.inStock.length,
                lowStock: groupedProducts.lowStock.length,
                outOfStock: groupedProducts.outOfStock.length,
                noTracking: groupedProducts.noTracking.length,
            },
            products: stockStatus && stockStatus !== "all"
                ? processedProducts
                : groupedProducts,
            settings: {
                lowStockThreshold,
            },
            lastUpdated: new Date().toISOString(),
        });
    }
    catch (error) {
        console.error("Error in getStockReport:", error);
        throw new errorHandler_1.AppError("Failed to generate stock report", 500);
    }
});
/**
 * Get stock trends over time
 */
exports.getStockTrends = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const days = parseInt(req.query.days) || 30;
    try {
        // For now, return mock data structure
        // In production, you'd query historical stock data from a separate collection
        const trendData = [];
        const today = new Date();
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            trendData.push({
                date: date.toISOString().split("T")[0],
                dateFormatted: date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                }),
                regularProducts: {
                    inStock: 0,
                    lowStock: 0,
                    outOfStock: 0,
                },
                variantProducts: {
                    inStock: 0,
                    lowStock: 0,
                    outOfStock: 0,
                },
                variants: {
                    total: 0,
                    inStock: 0,
                    lowStock: 0,
                    outOfStock: 0,
                    inactive: 0,
                },
            });
        }
        res.json({
            success: true,
            trends: trendData,
            period: `${days} days`,
            message: "Historical trend data would be available with stock history tracking",
        });
    }
    catch (error) {
        console.error("Error in getStockTrends:", error);
        throw new errorHandler_1.AppError("Failed to fetch stock trends", 500);
    }
});
// Add this new endpoint specifically for variant analytics
exports.getVariantAnalytics = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const storeSettings = await StoreSettings_1.default.getSettings();
        const variantFields = await ProductFieldSettings_1.default.find({
            fieldKey: { $in: ["size", "color", "varient", "weight", "volume"] },
            isEnabled: true,
        });
        const hasVariantFields = variantFields.length > 0;
        const lowStockThreshold = storeSettings?.stockManagement?.lowStockThreshold || 10;
        // Get all products
        const allProducts = await Product_1.default.find({ isDeleted: { $ne: true } });
        // Initialize variant analytics data with proper typing
        const variantAnalytics = {
            hasVariantFields,
            variantFields: variantFields.map((f) => f.fieldKey),
            breakdown: {
                regular: {
                    total: 0,
                    active: 0,
                    inactive: 0,
                    inStock: 0,
                    lowStock: 0,
                    outOfStock: 0,
                    noTracking: 0,
                },
                variant: {
                    total: 0,
                    active: 0,
                    inactive: 0,
                    products: {
                        inStock: 0,
                        lowStock: 0,
                        outOfStock: 0,
                        mixed: 0,
                    },
                    variants: {
                        total: 0,
                        active: 0,
                        inactive: 0,
                        inStock: 0,
                        lowStock: 0,
                        outOfStock: 0,
                    },
                },
            },
            topVariantProducts: [], // Explicitly typed
            recentActivity: [],
        };
        // Process each product
        for (const product of allProducts) {
            const hasVariants = product.hasVariants &&
                product.variants &&
                product.variants.length > 0;
            const productHasStockField = product.availableFieldsAtCreation?.some((f) => f.fieldKey === "stock");
            if (hasVariants) {
                variantAnalytics.breakdown.variant.total++;
                if (product.isActive) {
                    variantAnalytics.breakdown.variant.active++;
                }
                else {
                    variantAnalytics.breakdown.variant.inactive++;
                }
                // Process variants
                let productInStock = false;
                let productLowStock = false;
                let productOutOfStock = false;
                for (const variant of product.variants) {
                    variantAnalytics.breakdown.variant.variants.total++;
                    if (variant.isActive) {
                        variantAnalytics.breakdown.variant.variants.active++;
                        const stock = variant.stock || 0;
                        if (stock === 0) {
                            variantAnalytics.breakdown.variant.variants.outOfStock++;
                            productOutOfStock = true;
                        }
                        else if (stock <= lowStockThreshold) {
                            variantAnalytics.breakdown.variant.variants.lowStock++;
                            productLowStock = true;
                        }
                        else {
                            variantAnalytics.breakdown.variant.variants.inStock++;
                            productInStock = true;
                        }
                    }
                    else {
                        variantAnalytics.breakdown.variant.variants.inactive++;
                    }
                }
                // Categorize product
                if (productOutOfStock && !productInStock) {
                    variantAnalytics.breakdown.variant.products.outOfStock++;
                }
                else if (productInStock && !productLowStock && !productOutOfStock) {
                    variantAnalytics.breakdown.variant.products.inStock++;
                }
                else if (productLowStock || (productInStock && productOutOfStock)) {
                    variantAnalytics.breakdown.variant.products.lowStock++;
                    if (productInStock && productOutOfStock) {
                        variantAnalytics.breakdown.variant.products.mixed++;
                    }
                }
                // Add to top products if it has many variants
                if (product.variants.length > 5) {
                    const topProduct = {
                        id: product._id.toString(), // Convert ObjectId to string
                        name: product.customFields.find((f) => f.fieldKey === "name")
                            ?.value || "Unknown",
                        variantCount: product.variants.length,
                        activeVariants: product.variants.filter((v) => v.isActive)
                            .length,
                    };
                    variantAnalytics.topVariantProducts.push(topProduct);
                }
            }
            else {
                // Regular product
                variantAnalytics.breakdown.regular.total++;
                if (product.isActive) {
                    variantAnalytics.breakdown.regular.active++;
                }
                else {
                    variantAnalytics.breakdown.regular.inactive++;
                }
                if (productHasStockField && product.isActive) {
                    const stockField = product.customFields?.find((f) => f.fieldKey === "stock");
                    const stock = stockField?.value || 0;
                    if (stock === 0) {
                        variantAnalytics.breakdown.regular.outOfStock++;
                    }
                    else if (stock <= lowStockThreshold) {
                        variantAnalytics.breakdown.regular.lowStock++;
                    }
                    else {
                        variantAnalytics.breakdown.regular.inStock++;
                    }
                }
                else {
                    variantAnalytics.breakdown.regular.noTracking++;
                }
            }
        }
        // Sort top variant products
        variantAnalytics.topVariantProducts.sort((a, b) => b.variantCount - a.variantCount);
        variantAnalytics.topVariantProducts =
            variantAnalytics.topVariantProducts.slice(0, 5);
        res.json({
            success: true,
            ...variantAnalytics,
        });
    }
    catch (error) {
        console.error("Error in getVariantAnalytics:", error);
        throw new errorHandler_1.AppError("Failed to fetch variant analytics", 500);
    }
});
// backend/controllers/analytics.controller.ts - Add these methods
exports.getStockHistoryAnalytics = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { productId, period = "30d" } = req.query;
    // Parse period
    const days = parseInt(period.toString().replace("d", "")) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const matchQuery = { createdAt: { $gte: startDate } };
    if (productId) {
        matchQuery.productId = new mongoose_1.default.Types.ObjectId(productId);
    }
    // Aggregate stock movements
    const movements = await StockHistory_1.default.aggregate([
        { $match: matchQuery },
        {
            $group: {
                _id: {
                    date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    actionType: "$actionType",
                },
                totalQuantity: { $sum: "$quantity" },
                count: { $sum: 1 },
                totalStock: { $last: "$newStock" },
            },
        },
        { $sort: { "_id.date": 1 } },
    ]);
    // Get top products by stock movement
    const topProducts = await StockHistory_1.default.aggregate([
        { $match: matchQuery },
        {
            $group: {
                _id: "$productId",
                totalMovements: { $sum: { $abs: "$quantity" } },
                addCount: {
                    $sum: { $cond: [{ $gt: ["$quantity", 0] }, 1, 0] },
                },
                subtractCount: {
                    $sum: { $cond: [{ $lt: ["$quantity", 0] }, 1, 0] },
                },
            },
        },
        { $sort: { totalMovements: -1 } },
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
    // Get recent large movements
    const largeMovements = await StockHistory_1.default.find({
        ...matchQuery,
        $or: [{ quantity: { $gte: 100 } }, { quantity: { $lte: -100 } }],
    })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("productId", "customFields")
        .populate("performedBy", "name");
    res.json({
        success: true,
        movements,
        topProducts,
        largeMovements,
        period: days,
    });
});
// Add product-specific stock trends
exports.getProductStockTrends = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { productId } = req.params;
    const { period = "month", variantId } = req.query;
    const product = await Product_1.default.findById(productId);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    // Determine date range
    const endDate = new Date();
    const startDate = new Date();
    switch (period) {
        case "week":
            startDate.setDate(endDate.getDate() - 7);
            break;
        case "month":
            startDate.setMonth(endDate.getMonth() - 1);
            break;
        case "quarter":
            startDate.setMonth(endDate.getMonth() - 3);
            break;
        case "year":
            startDate.setFullYear(endDate.getFullYear() - 1);
            break;
    }
    const query = {
        productId: new mongoose_1.default.Types.ObjectId(productId),
        createdAt: { $gte: startDate, $lte: endDate },
    };
    if (variantId) {
        query.variantId = variantId;
    }
    // Get daily stock levels
    const history = await StockHistory_1.default.find(query)
        .sort({ createdAt: 1 })
        .select("createdAt newStock");
    // Group by day and get closing stock for each day
    const dailyData = {};
    history.forEach((entry) => {
        const date = entry.createdAt.toISOString().split("T")[0];
        dailyData[date] = entry.newStock;
    });
    // Fill in missing days
    const trends = [];
    const currentDate = new Date(startDate);
    let lastKnownStock = 0;
    // Get initial stock before period
    const initialStock = await StockHistory_1.default.findOne({
        productId: new mongoose_1.default.Types.ObjectId(productId),
        createdAt: { $lt: startDate },
        ...(variantId ? { variantId } : {}),
    })
        .sort({ createdAt: -1 })
        .select("newStock");
    if (initialStock) {
        lastKnownStock = initialStock.newStock;
    }
    while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split("T")[0];
        const stock = dailyData[dateStr] !== undefined ? dailyData[dateStr] : lastKnownStock;
        trends.push({
            date: dateStr,
            stock,
            formattedDate: currentDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
            }),
        });
        if (dailyData[dateStr] !== undefined) {
            lastKnownStock = dailyData[dateStr];
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }
    res.json({
        success: true,
        trends,
        product: {
            id: product._id,
            name: getFieldValue(product, "name"),
            hasVariants: product.hasVariants,
        },
    });
});
exports.default = {
    getProductAnalytics: exports.getProductAnalytics,
    getStockReport: exports.getStockReport,
    getStockTrends: exports.getStockTrends,
    getVariantAnalytics: exports.getVariantAnalytics,
};
