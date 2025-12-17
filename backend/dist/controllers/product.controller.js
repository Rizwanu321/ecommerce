"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportStockHistory = exports.updateVariantStock = exports.checkVariantStock = exports.updateProductVariants = exports.getProductVariants = exports.getProductStockSummary = exports.bulkUpdateVariantStock = exports.updateProductStock = exports.getProductStockHistory = exports.getProductsWithRealtimeStock = exports.getBrands = exports.getAdvancedProductStats = exports.getProductStockDisplay = exports.getProductReviews = exports.createProductReview = exports.permanentDeleteProduct = exports.restoreProduct = exports.deleteProduct = exports.getProductsByCategory = exports.updateProduct = exports.createProduct = exports.getProductDetails = exports.getProductStats = exports.checkBatchStock = exports.getProductById = exports.getProducts = exports.bulkUpdateVariantStatus = exports.toggleVariantStatus = exports.getProductStockInfo = exports.checkProductStock = exports.getStockConfiguration = void 0;
const Category_1 = __importDefault(require("../models/Category"));
const Review_1 = __importDefault(require("../models/Review"));
const errorHandler_1 = require("../middleware/errorHandler");
const StoreSettings_1 = __importDefault(require("../models/StoreSettings"));
const ProductFieldSettings_1 = __importDefault(require("../models/ProductFieldSettings"));
const cloudinary_1 = require("cloudinary");
const stock_service_1 = require("../services/stock.service");
const variantStock_service_1 = require("../services/variantStock.service");
const stockConfiguration_service_1 = require("../services/stockConfiguration.service");
const Product_1 = __importDefault(require("../models/Product"));
const variantAttributeValidation_service_1 = require("../services/variantAttributeValidation.service");
const stockStrategy_service_1 = require("../services/stockStrategy.service");
const stockHistory_service_1 = require("../services/stockHistory.service");
// Add new endpoint to get stock configuration
exports.getStockConfiguration = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const config = await stockConfiguration_service_1.StockConfigurationService.getStockConfiguration();
    res.json({
        success: true,
        configuration: config,
    });
});
const getAllDescendantCategoryIds = (categories, targetId) => {
    const descendants = [targetId]; // Include the target category itself
    // Find the target category in main categories
    const targetCategory = categories.find((cat) => cat._id.toString() === targetId);
    if (targetCategory) {
        const subcategoryIds = collectSubcategoryIds(targetCategory.subcategories || []);
        descendants.push(...subcategoryIds);
        return descendants;
    }
    // Search in subcategories recursively
    for (const category of categories) {
        const found = findAndCollectDescendants(category, targetId, descendants);
        if (found) {
            return descendants;
        }
    }
    return descendants;
};
const decodeVariantId = (variantId) => {
    try {
        const decoded = Buffer.from(variantId, "base64").toString("utf-8");
        const attributes = {};
        console.log("Raw decoded:", decoded);
        // For format "color:red-size:small", split by finding positions where we have "-key:"
        const regex = /(\w+):([^:]+?)(?=-\w+:|$)/g;
        let match;
        while ((match = regex.exec(decoded)) !== null) {
            const key = match[1];
            const value = match[2].trim();
            // Remove trailing hyphen if present
            const cleanValue = value.replace(/-$/, "");
            if (key && cleanValue) {
                attributes[key] = cleanValue;
            }
        }
        // If regex didn't work, try pipe-separated format
        if (Object.keys(attributes).length === 0 && decoded.includes("|")) {
            decoded.split("|").forEach((pair) => {
                const [key, value] = pair.split(":");
                if (key && value) {
                    attributes[key] = value.trim();
                }
            });
        }
        console.log("Parsed attributes:", attributes);
        return attributes;
    }
    catch (error) {
        console.error("Error decoding variantId:", error);
        return {};
    }
};
// Helper to convert Map to Object
const convertAttributesToObject = (attributes) => {
    if (attributes instanceof Map) {
        return Object.fromEntries(attributes);
    }
    if (typeof attributes === "object" && attributes !== null) {
        return attributes;
    }
    return {};
};
// Helper to fix variant attributes
const fixVariantAttributes = (variant) => {
    const attributesObj = convertAttributesToObject(variant.attributes);
    // If attributes are empty but variantId exists, decode them
    if ((!attributesObj || Object.keys(attributesObj).length === 0) &&
        variant.variantId) {
        return {
            ...variant,
            attributes: decodeVariantId(variant.variantId),
        };
    }
    return {
        ...variant,
        attributes: attributesObj,
    };
};
// Recursively find target category and collect all its descendants
const findAndCollectDescendants = (item, targetId, descendants) => {
    // Check subcategories
    if (item.subcategories && Array.isArray(item.subcategories)) {
        for (const sub of item.subcategories) {
            if (sub._id.toString() === targetId) {
                const subcategoryIds = collectSubcategoryIds(sub.subcategories || []);
                const childrenIds = collectSubcategoryIds(sub.children || []);
                descendants.push(...subcategoryIds, ...childrenIds);
                return true;
            }
            // Recursively search in subcategory's children
            if (findAndCollectDescendants(sub, targetId, descendants)) {
                return true;
            }
        }
    }
    // Check children array
    if (item.children && Array.isArray(item.children)) {
        for (const child of item.children) {
            if (child._id.toString() === targetId) {
                const childrenIds = collectSubcategoryIds(child.children || []);
                descendants.push(...childrenIds);
                return true;
            }
            // Recursively search in child's children
            if (findAndCollectDescendants(child, targetId, descendants)) {
                return true;
            }
        }
    }
    return false;
};
// Recursively collect all subcategory IDs from a subcategory array
const collectSubcategoryIds = (subcategories) => {
    const ids = [];
    if (!subcategories || !Array.isArray(subcategories)) {
        return ids;
    }
    for (const sub of subcategories) {
        ids.push(sub._id.toString());
        // Collect from nested subcategories
        if (sub.subcategories && sub.subcategories.length > 0) {
            const nestedIds = collectSubcategoryIds(sub.subcategories);
            ids.push(...nestedIds);
        }
        // Collect from children
        if (sub.children && sub.children.length > 0) {
            const childrenIds = collectSubcategoryIds(sub.children);
            ids.push(...childrenIds);
        }
    }
    return ids;
};
// Helper function to find category by ID in nested structure - FIXED
const findCategoryById = (categories, targetId) => {
    for (const category of categories) {
        // Check if this is the category we're looking for
        if (category._id.toString() === targetId) {
            return category;
        }
        // Recursively search in subcategories
        if (category.subcategories && category.subcategories.length > 0) {
            const found = findCategoryById(category.subcategories, targetId);
            if (found)
                return found;
        }
        // Also check in children array (for nested subcategories)
        if (category.children && category.children.length > 0) {
            const found = findCategoryById(category.children, targetId);
            if (found)
                return found;
        }
    }
    return null;
};
// FIXED: More robust recursive search function
const findCategoryByIdDeep = (item, targetId) => {
    // Check if current item matches
    if (item._id && item._id.toString() === targetId) {
        return item;
    }
    // Search in subcategories
    if (item.subcategories && Array.isArray(item.subcategories)) {
        for (const sub of item.subcategories) {
            const result = findCategoryByIdDeep(sub, targetId);
            if (result)
                return result;
        }
    }
    // Search in children (for nested subcategories)
    if (item.children && Array.isArray(item.children)) {
        for (const child of item.children) {
            const result = findCategoryByIdDeep(child, targetId);
            if (result)
                return result;
        }
    }
    return null;
};
// FIXED: Updated validateCategoryExists function
const validateCategoryExists = async (categoryId) => {
    try {
        // First try direct lookup for main categories
        let categoryExists = await Category_1.default.findOne({
            _id: categoryId,
            isDeleted: false, // Only check if not hard-deleted
        });
        if (categoryExists) {
            return categoryExists;
        }
        // If not found as main category, search in all nested subcategories
        const allCategories = await Category_1.default.find({
            isDeleted: false,
        });
        for (const category of allCategories) {
            // Use the more robust deep search function
            const found = findCategoryByIdDeep(category, categoryId);
            if (found) {
                return found;
            }
        }
        return null;
    }
    catch (error) {
        console.error("Error validating category:", error);
        return null;
    }
};
// FIXED: Updated getCategoryInfo function to handle deep nesting
const getCategoryInfo = async (categoryId) => {
    try {
        // Get all categories (including inactive ones for lookup)
        const allCategories = await Category_1.default.find({
            isDeleted: false, // Only exclude hard-deleted categories
        });
        // First try to find as main category
        const mainCategory = allCategories.find((cat) => cat._id.toString() === categoryId);
        if (mainCategory) {
            return {
                _id: mainCategory._id.toString(),
                name: mainCategory.name,
                path: mainCategory.name,
            };
        }
        // Search in all nested subcategories using the improved function
        for (const category of allCategories) {
            const subcategory = findCategoryByIdDeep(category, categoryId);
            if (subcategory) {
                // Build the full path for nested categories
                const path = buildCategoryPathForNested(subcategory, allCategories, categoryId);
                return {
                    _id: categoryId,
                    name: subcategory.name,
                    path: path,
                };
            }
        }
        // If category not found, try direct database lookup as fallback
        const categoryFromDb = await Category_1.default.findById(categoryId);
        if (categoryFromDb) {
            return {
                _id: categoryId,
                name: categoryFromDb.name,
                path: categoryFromDb.name,
            };
        }
        console.warn("Category not found anywhere:", categoryId);
        return {
            _id: categoryId,
            name: "Unknown Category",
            path: "Unknown Category",
        };
    }
    catch (error) {
        console.error("Error getting category info:", error);
        return {
            _id: categoryId,
            name: "Unknown Category",
            path: "Unknown Category",
        };
    }
};
// FIXED: Helper function to build path for deeply nested categories
const buildCategoryPathForNested = (subcategory, allCategories, targetId) => {
    // Try to build path by finding the parent chain
    for (const category of allCategories) {
        const path = findCategoryPathRecursive(category, targetId, [category.name]);
        if (path.length > 1) {
            return path.join(" → ");
        }
    }
    // Fallback to just the subcategory name
    return subcategory.name;
};
// FIXED: Recursive function to find the full path
const findCategoryPathRecursive = (item, targetId, currentPath) => {
    // Check if current item matches
    if (item._id && item._id.toString() === targetId) {
        return currentPath;
    }
    // Search in subcategories
    if (item.subcategories && Array.isArray(item.subcategories)) {
        for (const sub of item.subcategories) {
            if (sub.isActive && !sub.isDeleted) {
                const result = findCategoryPathRecursive(sub, targetId, [
                    ...currentPath,
                    sub.name,
                ]);
                if (result.length > 0 &&
                    result[result.length - 1] !== currentPath[currentPath.length - 1]) {
                    return result;
                }
            }
        }
    }
    // Search in children (for nested subcategories)
    if (item.children && Array.isArray(item.children)) {
        for (const child of item.children) {
            if (child.isActive && !child.isDeleted) {
                const result = findCategoryPathRecursive(child, targetId, [
                    ...currentPath,
                    child.name,
                ]);
                if (result.length > 0 &&
                    result[result.length - 1] !== currentPath[currentPath.length - 1]) {
                    return result;
                }
            }
        }
    }
    return [];
};
// Helper function to build category path
const buildCategoryPath = (category, allCategories) => {
    // If it's a main category, return its name
    if (allCategories.some((cat) => cat._id.toString() === category._id.toString())) {
        return category.name;
    }
    // If it's a subcategory, find its parent and build path
    for (const mainCat of allCategories) {
        const path = findCategoryPath(mainCat, category._id.toString(), mainCat.name);
        if (path)
            return path;
    }
    return category.name;
};
// Recursive function to find category path
const findCategoryPath = (category, targetId, currentPath) => {
    // Check direct subcategories
    if (category.subcategories) {
        for (const sub of category.subcategories) {
            if (sub._id.toString() === targetId && sub.isActive && !sub.isDeleted) {
                return `${currentPath} → ${sub.name}`;
            }
            // Check nested subcategories
            if (sub.children && sub.children.length > 0) {
                const deepPath = findCategoryPath(sub, targetId, `${currentPath} → ${sub.name}`);
                if (deepPath)
                    return deepPath;
            }
        }
    }
    return null;
};
// Helper function to get field value
const getFieldValue = (product, fieldKey) => {
    const field = product.customFields?.find((f) => f.fieldKey === fieldKey);
    return field?.value;
};
// Add this helper function near other helper functions in product.controller.ts
const getFieldOptionsWithLabels = async (fieldKey, values) => {
    const field = await ProductFieldSettings_1.default.findOne({
        fieldKey: fieldKey,
        isEnabled: true,
    });
    if (!field || !field.options)
        return values;
    return values.map((value) => {
        const option = field.options.find((opt) => opt.value === value && opt.isActive);
        return {
            value,
            label: option?.label || value,
        };
    });
};
// Helper function to determine stock status
const getStockStatus = (stockValue, threshold, stockFieldEnabled) => {
    if (!stockFieldEnabled) {
        return "Stock Management Disabled";
    }
    if (stockValue === null) {
        return "No Stock Data";
    }
    if (stockValue === 0) {
        return "Out of Stock";
    }
    if (stockValue <= threshold) {
        return "Low Stock";
    }
    return "In Stock";
};
const getCanPurchase = (stockValue, stockManagementEnabled, stockFieldEnabled, settings) => {
    // If stock management is disabled, always allow purchase
    if (!stockManagementEnabled) {
        return true;
    }
    // If stock field is disabled, allow purchase (no stock tracking)
    if (!stockFieldEnabled) {
        return true;
    }
    // If no stock data exists for this product, allow purchase
    if (stockValue === null || stockValue === undefined) {
        return true;
    }
    // If in stock, allow purchase
    if (stockValue > 0) {
        return true;
    }
    // If out of stock (stockValue === 0), only allow if backorders are enabled
    if (stockValue === 0) {
        return settings?.allowBackorders === true;
    }
    // Default: don't allow purchase
    return false;
};
// Add this helper function near other helper functions
const getColorValues = (product) => {
    const colorField = product.customFields?.find((field) => field.fieldKey === "color");
    return colorField ? colorField.value : null;
};
// Helper function to get color options with their color values
const getColorOptionsWithValues = async (colorValues) => {
    const colorField = await ProductFieldSettings_1.default.findOne({
        fieldKey: "color",
        isEnabled: true,
    });
    if (!colorField || !colorField.options)
        return [];
    return colorValues.map((value) => {
        const option = colorField.options.find((opt) => opt.value === value && opt.isActive);
        return {
            value,
            label: option?.label || value,
            colorValue: option?.colorValue || "#000000",
        };
    });
};
exports.checkProductStock = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { productId, quantity } = req.body;
    if (!productId || !quantity) {
        throw new errorHandler_1.AppError("Product ID and quantity are required", 400);
    }
    try {
        const validation = await stock_service_1.StockService.validateStockAvailability(productId, quantity);
        res.json({
            success: true,
            isValid: validation.isValid,
            message: validation.message,
            availableStock: validation.availableStock,
            stockManagementEnabled: validation.stockManagementEnabled,
            productHasStock: validation.productHasStock,
        });
    }
    catch (error) {
        throw new errorHandler_1.AppError(error.message || "Failed to check stock", 500);
    }
});
// Add this endpoint to get stock information for a product
exports.getProductStockInfo = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    try {
        const stockInfo = await stock_service_1.StockService.getAvailableStock(id);
        const { isEnabled, settings } = await stock_service_1.StockService.isStockManagementActive();
        res.json({
            success: true,
            stockInfo: {
                ...stockInfo,
                stockManagementEnabled: isEnabled,
                stockFieldEnabled: settings.stockFieldEnabled,
                showStockCount: settings.showStockCount,
                allowBackorders: settings.allowBackorders,
            },
        });
    }
    catch (error) {
        throw new errorHandler_1.AppError(error.message || "Failed to get stock info", 500);
    }
});
// backend/src/controllers/product.controller.ts - New endpoint
exports.toggleVariantStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { variantId, isActive } = req.body;
    const product = await Product_1.default.findById(id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    if (!product.hasVariants) {
        throw new errorHandler_1.AppError("Product does not have variants", 400);
    }
    const variantIndex = product.variants.findIndex((v) => v.variantId === variantId);
    if (variantIndex === -1) {
        throw new errorHandler_1.AppError("Variant not found", 404);
    }
    // Update variant status
    product.variants[variantIndex].isActive = isActive;
    await product.save();
    // Get updated stock info
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(id);
    res.json({
        success: true,
        message: `Variant ${isActive ? "enabled" : "disabled"} successfully`,
        product,
        stockSummary: {
            totalStock: stockInfo.totalStock,
            activeVariants: stockInfo.activeVariants,
            inactiveVariants: stockInfo.inactiveVariants,
            availableVariants: stockInfo.availableVariants,
        },
    });
});
// Helper method for variant stock status
const getVariantStockStatus = (stockInfo, settings) => {
    const activeVariants = stockInfo.activeVariants || 0;
    const inactiveVariants = stockInfo.inactiveVariants || 0;
    const outOfStockVariants = stockInfo.outOfStockVariants || 0;
    const lowestStock = stockInfo.lowestStock || 0;
    if (activeVariants === 0) {
        return "All variants disabled";
    }
    if (stockInfo.totalStock === 0) {
        return settings?.allowBackorders
            ? "Out of Stock (Backorders Allowed)"
            : "Out of Stock";
    }
    if (inactiveVariants > 0) {
        return `${inactiveVariants} variant(s) disabled`;
    }
    if (outOfStockVariants > 0) {
        return `${outOfStockVariants} variant(s) out of stock`;
    }
    if (lowestStock <= settings?.lowStockThreshold) {
        return "Low Stock";
    }
    return "In Stock";
};
exports.bulkUpdateVariantStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { updates } = req.body; // Array of { variantId, isActive }
    const product = await Product_1.default.findById(id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    if (!product.hasVariants) {
        throw new errorHandler_1.AppError("Product does not have variants", 400);
    }
    // Apply all updates
    for (const update of updates) {
        const variantIndex = product.variants.findIndex((v) => v.variantId === update.variantId);
        if (variantIndex !== -1) {
            product.variants[variantIndex].isActive = update.isActive;
        }
    }
    await product.save();
    // Get updated stock info
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(id);
    res.json({
        success: true,
        message: "Variant statuses updated successfully",
        product,
        stockSummary: {
            totalStock: stockInfo.totalStock,
            activeVariants: stockInfo.activeVariants,
            inactiveVariants: stockInfo.inactiveVariants,
            availableVariants: stockInfo.availableVariants,
        },
    });
});
// getProducts function
exports.getProducts = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const resultsPerPage = parseInt(req.query.limit) || 12;
    const page = parseInt(req.query.page) || 1;
    const includeDeleted = req.query.includeDeleted === "true";
    // Get store settings AND check variant fields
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
    // Initialize base filter
    const filter = {};
    const andConditions = [];
    const orConditions = [];
    // Handle soft delete filter
    if (!includeDeleted) {
        filter.isDeleted = { $ne: true };
    }
    // Handle base status filter
    const status = req.query.status;
    if (status && status !== "all") {
        switch (status) {
            case "active":
                filter.isActive = true;
                if (!includeDeleted)
                    filter.isDeleted = { $ne: true };
                break;
            case "inactive":
                filter.isActive = false;
                if (!includeDeleted)
                    filter.isDeleted = { $ne: true };
                break;
            case "deleted":
                if (includeDeleted) {
                    filter.isDeleted = true;
                }
                break;
            case "outOfStock":
                if (stockFieldEnabled) {
                    filter.isActive = true;
                    if (!includeDeleted)
                        filter.isDeleted = { $ne: true };
                    andConditions.push({
                        customFields: {
                            $elemMatch: {
                                fieldKey: "stock",
                                value: 0,
                            },
                        },
                    });
                }
                else {
                    filter._id = { $exists: false };
                }
                break;
            case "lowStock":
                if (stockFieldEnabled) {
                    filter.isActive = true;
                    if (!includeDeleted)
                        filter.isDeleted = { $ne: true };
                    const lowStockThreshold = storeSettings?.stockManagement?.lowStockThreshold || 10;
                    andConditions.push({
                        customFields: {
                            $elemMatch: {
                                fieldKey: "stock",
                                value: { $gt: 0, $lte: lowStockThreshold },
                            },
                        },
                    });
                }
                else {
                    filter._id = { $exists: false };
                }
                break;
            case "noStock":
                filter.isActive = true;
                if (!includeDeleted)
                    filter.isDeleted = { $ne: true };
                andConditions.push({
                    customFields: {
                        $not: {
                            $elemMatch: {
                                fieldKey: "stock",
                            },
                        },
                    },
                });
                break;
            default:
                filter.isActive = true;
                if (!includeDeleted)
                    filter.isDeleted = { $ne: true };
        }
    }
    else if (!includeDeleted) {
        filter.isActive = true;
        filter.isDeleted = { $ne: true };
    }
    // Apply out-of-stock behavior
    if (stockManagementEnabled &&
        stockFieldEnabled &&
        !includeDeleted &&
        !status // Don't apply this filter if a specific status is requested
    ) {
        andConditions.push({
            $or: [
                {
                    customFields: {
                        $not: {
                            $elemMatch: {
                                fieldKey: "stock",
                                value: 0,
                            },
                        },
                    },
                },
                {
                    customFields: {
                        $not: {
                            $elemMatch: {
                                fieldKey: "stock",
                            },
                        },
                    },
                },
            ],
        });
    }
    // Category filter with hierarchy
    if (req.query.category &&
        req.query.category !== "" &&
        req.query.category !== "all") {
        const selectedCategoryId = req.query.category;
        const categoryExists = await validateCategoryExists(selectedCategoryId);
        if (!categoryExists) {
            return res.json({
                success: true,
                products: [],
                totalProducts: 0,
                resultsPerPage,
                currentPage: page,
                totalPages: 0,
                message: "Invalid category selected",
            });
        }
        const allCategories = await Category_1.default.find({ isDeleted: false });
        const descendantIds = getAllDescendantCategoryIds(allCategories, selectedCategoryId);
        filter.category = { $in: descendantIds };
    }
    // Brand filter
    if (req.query.brand && req.query.brand !== "") {
        andConditions.push({
            customFields: {
                $elemMatch: {
                    fieldKey: "brand",
                    value: req.query.brand,
                },
            },
        });
    }
    // Rating filter
    if (req.query.rating && parseInt(req.query.rating) > 0) {
        filter.ratings = { $gte: parseInt(req.query.rating) };
    }
    // Stock filter (inStock)
    if (req.query.inStock === "true" && stockFieldEnabled) {
        andConditions.push({
            customFields: {
                $elemMatch: {
                    fieldKey: "stock",
                    value: { $gt: 0 },
                },
            },
        });
    }
    // Price range filter
    if (req.query.minPrice || req.query.maxPrice) {
        const priceCondition = {
            fieldKey: "price",
            value: {},
        };
        if (req.query.minPrice) {
            priceCondition.value.$gte = Number(req.query.minPrice);
        }
        if (req.query.maxPrice) {
            priceCondition.value.$lte = Number(req.query.maxPrice);
        }
        andConditions.push({
            customFields: {
                $elemMatch: priceCondition,
            },
        });
    }
    // Search filter - search in multiple fields
    if (req.query.search && req.query.search !== "") {
        const searchTerm = req.query.search;
        const searchRegex = { $regex: searchTerm, $options: "i" };
        orConditions.push({ "customFields.value": searchRegex }, {
            customFields: {
                $elemMatch: {
                    fieldKey: "name",
                    value: searchRegex,
                },
            },
        }, {
            customFields: {
                $elemMatch: {
                    fieldKey: "brand",
                    value: searchRegex,
                },
            },
        }, {
            customFields: {
                $elemMatch: {
                    fieldKey: "shortdescription",
                    value: searchRegex,
                },
            },
        });
    }
    // Combine all conditions
    if (andConditions.length > 0) {
        if (filter.$and) {
            filter.$and = [...filter.$and, ...andConditions];
        }
        else {
            filter.$and = andConditions;
        }
    }
    if (orConditions.length > 0) {
        // If we have both AND and OR conditions, we need to structure it properly
        if (filter.$and) {
            filter.$and.push({ $or: orConditions });
        }
        else {
            filter.$or = orConditions;
        }
    }
    // Handle sorting
    let sortObj = { createdAt: -1 }; // default sort
    const sortBy = req.query.sortBy;
    const sortOrder = req.query.sortOrder;
    if (sortBy) {
        const order = sortOrder === "asc" ? 1 : -1;
        switch (sortBy) {
            case "name":
                // For sorting by custom fields, we'd need to use aggregation pipeline
                // For now, keeping default sort
                sortObj = { createdAt: order };
                break;
            case "price":
                // For sorting by custom fields, we'd need to use aggregation pipeline
                // For now, keeping default sort
                sortObj = { createdAt: order };
                break;
            case "createdAt":
                sortObj = { createdAt: order };
                break;
            case "updatedAt":
                sortObj = { updatedAt: order };
                break;
            default:
                sortObj = { createdAt: -1 };
        }
    }
    try {
        const totalProducts = await Product_1.default.countDocuments(filter);
        const products = await Product_1.default.find(filter)
            .sort(sortObj)
            .limit(resultsPerPage)
            .skip(resultsPerPage * (page - 1))
            .populate("createdBy", "name");
        const processedProducts = await Promise.all(products.map(async (product) => {
            const productObj = product.toObject();
            // Fix variant attributes FIRST
            if (productObj.hasVariants && productObj.variants) {
                productObj.variants = productObj.variants.map(fixVariantAttributes);
            }
            // Get comprehensive stock info using StockStrategyService
            const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(product._id.toString());
            const { isEnabled: stockManagementEnabled, settings } = await stock_service_1.StockService.isStockManagementActive();
            const enhancedProduct = { ...productObj };
            // Check which fields are enabled for THIS product
            const productHasStockField = productObj.availableFieldsAtCreation?.some((f) => f.fieldKey === "stock") || false;
            const productHasSkuField = productObj.availableFieldsAtCreation?.some((f) => f.fieldKey === "sku") || false;
            const productHasHighlights = productObj.availableFieldsAtCreation?.some((f) => f.fieldKey === "keyhighlights") || false;
            // Add product field configuration metadata
            enhancedProduct.productFieldConfig = {
                hasStockField: productHasStockField,
                hasSkuField: productHasSkuField,
                hasKeyHighlights: productHasHighlights,
                fieldsCount: productObj.availableFieldsAtCreation?.length || 0,
            };
            // Set stock info based on product type AND product field configuration
            if (stockInfo.isVariantProduct && productHasStockField) {
                // Variant product WITH stock field enabled
                const activeVariantCount = productObj.variants.filter((v) => v.isActive).length;
                enhancedProduct.stockInfo = {
                    stockManagementEnabled,
                    stockFieldEnabled: productHasStockField, // Product-specific
                    hasStock: true,
                    isVariantBased: true,
                    totalStock: stockInfo.totalStock, // Only includes active variants
                    availableStock: stockInfo.totalStock,
                    lowestVariantStock: stockInfo.lowestStock || 0,
                    availableVariants: stockInfo.availableVariants || 0,
                    outOfStockVariants: stockInfo.outOfStockVariants || 0,
                    totalVariants: stockInfo.totalVariants || 0,
                    activeVariants: stockInfo.activeVariants || 0,
                    inactiveVariants: stockInfo.inactiveVariants || 0,
                    status: getVariantStockStatus(stockInfo, settings),
                    showStockCount: settings.showStockCount,
                    canPurchase: stockInfo.totalStock > 0 || settings.allowBackorders,
                    allowBackorders: settings.allowBackorders,
                    hasInactiveVariants: (stockInfo.inactiveVariants || 0) > 0,
                };
            }
            else if (stockInfo.isVariantProduct && !productHasStockField) {
                // Variant product WITHOUT stock field - minimal stock info
                enhancedProduct.stockInfo = {
                    stockManagementEnabled: false,
                    stockFieldEnabled: false,
                    hasStock: false,
                    isVariantBased: true,
                    message: "Stock management not enabled for this product",
                    canPurchase: true, // Allow purchase when stock not tracked
                };
            }
            else if (!stockInfo.isVariantProduct && productHasStockField) {
                // Regular product WITH stock field enabled
                enhancedProduct.stockInfo = {
                    stockManagementEnabled,
                    stockFieldEnabled: productHasStockField, // Product-specific
                    hasStock: stockInfo.totalStock !== null,
                    isVariantBased: false,
                    value: stockInfo.totalStock,
                    availableStock: stockInfo.totalStock,
                    status: getStockStatus(stockInfo.totalStock, settings.lowStockThreshold || 10, productHasStockField),
                    showStockCount: settings.showStockCount,
                    canPurchase: getCanPurchase(stockInfo.totalStock, stockManagementEnabled, productHasStockField, settings),
                    allowBackorders: settings.allowBackorders,
                };
            }
            else {
                // Regular product WITHOUT stock field - minimal stock info
                enhancedProduct.stockInfo = {
                    stockManagementEnabled: false,
                    stockFieldEnabled: false,
                    hasStock: false,
                    isVariantBased: false,
                    message: "Stock management not enabled for this product",
                    canPurchase: true, // Allow purchase when stock not tracked
                };
            }
            // Category information
            if (productObj.category) {
                const categoryId = productObj.category.toString();
                const categoryInfo = await getCategoryInfo(categoryId);
                enhancedProduct.category = categoryId;
                enhancedProduct.categoryInfo = categoryInfo;
            }
            // Process key highlights if product has them
            if (enhancedProduct.productFieldConfig?.hasKeyHighlights &&
                productObj.keyHighlights &&
                productObj.keyHighlights.length > 0) {
                // Key highlights are already in the product, just ensure they're formatted
                enhancedProduct.keyHighlights = productObj.keyHighlights;
            }
            // Process custom fields to add labels for multiselect/select fields
            if (enhancedProduct.customFields &&
                Array.isArray(enhancedProduct.customFields)) {
                enhancedProduct.customFields = await Promise.all(enhancedProduct.customFields.map(async (field) => {
                    const fieldSettings = await ProductFieldSettings_1.default.findOne({
                        fieldKey: field.fieldKey,
                    });
                    if (!fieldSettings)
                        return field;
                    // Handle color fields specially
                    if (field.fieldKey === "color" &&
                        field.value &&
                        field.value.length > 0) {
                        const colorOptions = await getColorOptionsWithValues(field.value);
                        return {
                            ...field,
                            options: colorOptions,
                        };
                    }
                    // Handle other multiselect/select fields
                    if ((fieldSettings.fieldType === "multiselect" ||
                        fieldSettings.fieldType === "select") &&
                        field.value &&
                        fieldSettings.options &&
                        fieldSettings.options.length > 0) {
                        const values = Array.isArray(field.value)
                            ? field.value
                            : [field.value];
                        const optionsWithLabels = await getFieldOptionsWithLabels(field.fieldKey, values);
                        return {
                            ...field,
                            options: optionsWithLabels,
                        };
                    }
                    return field;
                }));
            }
            return enhancedProduct;
        }));
        res.json({
            success: true,
            products: processedProducts,
            totalProducts,
            resultsPerPage,
            currentPage: page,
            totalPages: Math.ceil(totalProducts / resultsPerPage),
            filters: {
                applied: {
                    category: req.query.category || null,
                    brand: req.query.brand || null,
                    minPrice: req.query.minPrice ? Number(req.query.minPrice) : null,
                    maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : null,
                    rating: req.query.rating ? Number(req.query.rating) : null,
                    inStock: req.query.inStock === "true",
                    search: req.query.search || null,
                },
                stockFieldEnabled,
                stockManagementEnabled,
                hasVariantFields,
            },
            storeSettings: {
                stockManagement: storeSettings?.stockManagement,
                display: storeSettings?.display,
                stockManagementEnabled,
                stockFieldEnabled,
                hasVariantFields,
                variantFields: variantFields.map((f) => f.fieldKey),
            },
        });
    }
    catch (error) {
        console.error("Error in getProducts:", error);
        throw new errorHandler_1.AppError("Failed to fetch products", 500);
    }
});
// Get product by ID with proper category resolution
// Enhanced getProductById function with all features from getProducts
exports.getProductById = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const includeDeleted = req.query.includeDeleted === "true";
    const filter = { _id: req.params.id };
    if (!includeDeleted) {
        filter.isDeleted = { $ne: true };
    }
    const product = await Product_1.default.findOne(filter)
        .populate({
        path: "reviews",
        populate: {
            path: "user",
            select: "name avatar",
        },
    })
        .populate("createdBy", "name");
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    const productObj = product.toObject();
    // FIX VARIANT ATTRIBUTES BEFORE CREATING enhancedProduct
    if (productObj.hasVariants && productObj.variants) {
        productObj.variants = productObj.variants.map(fixVariantAttributes);
    }
    const enhancedProduct = { ...productObj };
    // Check which fields are enabled for THIS product
    const productHasStockField = productObj.availableFieldsAtCreation?.some((f) => f.fieldKey === "stock") || false;
    const productHasSkuField = productObj.availableFieldsAtCreation?.some((f) => f.fieldKey === "sku") || false;
    const productHasHighlights = productObj.availableFieldsAtCreation?.some((f) => f.fieldKey === "keyhighlights") || false;
    // Add product field configuration metadata
    enhancedProduct.productFieldConfig = {
        hasStockField: productHasStockField,
        hasSkuField: productHasSkuField,
        hasKeyHighlights: productHasHighlights,
        fieldsCount: productObj.availableFieldsAtCreation?.length || 0,
        availableFields: productObj.availableFieldsAtCreation?.map((f) => f.fieldKey) || [],
    };
    // Get comprehensive stock info
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(product._id.toString());
    const { isEnabled, settings } = await stock_service_1.StockService.isStockManagementActive();
    // Enhanced stock info based on product type AND product field configuration
    if (stockInfo.isVariantProduct && productHasStockField) {
        // Variant product WITH stock field enabled
        enhancedProduct.stockInfo = {
            stockManagementEnabled: isEnabled,
            stockFieldEnabled: productHasStockField, // Product-specific
            isVariantBased: true,
            hasStock: true,
            totalStock: stockInfo.totalStock, // Only active variants
            availableStock: stockInfo.totalStock,
            variantStockDetails: productObj.variants.map((variant) => ({
                variantId: variant.variantId,
                attributes: variant.attributes,
                stock: variant.stock,
                isActive: variant.isActive,
                canPurchase: variant.isActive && (variant.stock > 0 || settings.allowBackorders),
                status: !variant.isActive
                    ? "Disabled"
                    : variant.stock === 0
                        ? "Out of Stock"
                        : variant.stock <= settings.lowStockThreshold
                            ? "Low Stock"
                            : "In Stock",
            })),
            lowestVariantStock: stockInfo.lowestStock,
            availableVariants: stockInfo.availableVariants,
            totalVariants: stockInfo.totalVariants,
            activeVariants: stockInfo.activeVariants,
            inactiveVariants: stockInfo.inactiveVariants,
            outOfStockVariants: stockInfo.outOfStockVariants,
            status: getVariantStockStatus(stockInfo, settings),
            showStockCount: settings.showStockCount,
            canPurchase: stockInfo.totalStock > 0 || settings.allowBackorders,
            allowBackorders: settings.allowBackorders,
            lowStockThreshold: settings.lowStockThreshold,
        };
    }
    else if (stockInfo.isVariantProduct && !productHasStockField) {
        // Variant product WITHOUT stock field
        enhancedProduct.stockInfo = {
            stockManagementEnabled: false,
            stockFieldEnabled: false,
            hasStock: false,
            isVariantBased: true,
            message: "Stock management not enabled for this product",
            canPurchase: true,
        };
    }
    else if (!stockInfo.isVariantProduct && productHasStockField) {
        // Regular product WITH stock field enabled
        enhancedProduct.stockInfo = {
            stockManagementEnabled: isEnabled,
            stockFieldEnabled: productHasStockField, // Product-specific
            isVariantBased: false,
            hasStock: stockInfo.totalStock !== null,
            value: stockInfo.totalStock,
            availableStock: stockInfo.totalStock,
            status: getStockStatus(stockInfo.totalStock, settings.lowStockThreshold || 10, productHasStockField),
            showStockCount: settings.showStockCount,
            canPurchase: stockInfo.totalStock === null ||
                stockInfo.totalStock > 0 ||
                settings.allowBackorders,
            allowBackorders: settings.allowBackorders,
            lowStockThreshold: settings.lowStockThreshold,
        };
    }
    else {
        // Regular product WITHOUT stock field
        enhancedProduct.stockInfo = {
            stockManagementEnabled: false,
            stockFieldEnabled: false,
            hasStock: false,
            isVariantBased: false,
            message: "Stock management not enabled for this product",
            canPurchase: true,
        };
    }
    // Get proper category information
    if (productObj.category) {
        const categoryId = productObj.category.toString();
        const categoryInfo = await getCategoryInfo(categoryId);
        enhancedProduct.category = categoryId;
        enhancedProduct.categoryInfo = categoryInfo;
    }
    // Process key highlights if product has them
    if (enhancedProduct.productFieldConfig?.hasKeyHighlights &&
        productObj.keyHighlights &&
        productObj.keyHighlights.length > 0) {
        // Key highlights are already in the product, just ensure they're formatted
        enhancedProduct.keyHighlights = productObj.keyHighlights;
    }
    // Process custom fields to add labels for multiselect/select fields (same as getProducts)
    if (enhancedProduct.customFields &&
        Array.isArray(enhancedProduct.customFields)) {
        enhancedProduct.customFields = await Promise.all(enhancedProduct.customFields.map(async (field) => {
            const fieldSettings = await ProductFieldSettings_1.default.findOne({
                fieldKey: field.fieldKey,
            });
            if (!fieldSettings)
                return field;
            // Handle color fields specially
            if (field.fieldKey === "color" &&
                field.value &&
                field.value.length > 0) {
                const colorOptions = await getColorOptionsWithValues(field.value);
                return {
                    ...field,
                    options: colorOptions,
                };
            }
            // Handle other multiselect/select fields
            if ((fieldSettings.fieldType === "multiselect" ||
                fieldSettings.fieldType === "select") &&
                field.value &&
                fieldSettings.options &&
                fieldSettings.options.length > 0) {
                const values = Array.isArray(field.value)
                    ? field.value
                    : [field.value];
                const optionsWithLabels = await getFieldOptionsWithLabels(field.fieldKey, values);
                return {
                    ...field,
                    options: optionsWithLabels,
                };
            }
            return field;
        }));
    }
    // Ensure hasVariants, variants, and variantAttributes are explicitly included
    console.log("getProductById - Returning product with:", {
        hasVariants: enhancedProduct.hasVariants,
        variantCount: enhancedProduct.variants?.length || 0,
        variantAttributesCount: enhancedProduct.variantAttributes?.length || 0,
    });
    // Return enhanced response with same structure as getProducts
    res.json({
        success: true,
        product: {
            ...enhancedProduct,
            // Explicitly include variant fields to ensure they're in response
            hasVariants: enhancedProduct.hasVariants || false,
            variants: enhancedProduct.variants || [],
            variantAttributes: enhancedProduct.variantAttributes || [],
        },
        storeSettings: {
            stockManagement: settings,
            stockManagementEnabled: isEnabled,
            stockFieldEnabled: settings.stockFieldEnabled,
            hasVariantFields: settings.hasVariantFields,
        },
        productMeta: {
            hasStockTracking: stockInfo.isVariantProduct || stockInfo.totalStock !== null,
            stockConfigured: true,
            purchaseAllowed: enhancedProduct.stockInfo.canPurchase,
            isVariantProduct: stockInfo.isVariantProduct,
            hasDisabledVariants: stockInfo.isVariantProduct && stockInfo.inactiveVariants
                ? stockInfo.inactiveVariants > 0
                : false,
            lastUpdated: enhancedProduct.updatedAt,
        },
    });
});
// Add this endpoint for checking multiple products at once
exports.checkBatchStock = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { items } = req.body;
    if (!items || !Array.isArray(items)) {
        throw new errorHandler_1.AppError("Items array is required", 400);
    }
    try {
        const validations = await stock_service_1.StockService.validateCartStock(items);
        res.json({
            success: true,
            validations,
        });
    }
    catch (error) {
        throw new errorHandler_1.AppError(error.message || "Failed to check stock", 500);
    }
});
// Get product statistics
// Helper function to check if a product has stock field
const hasStockField = (product) => {
    return product.customFields?.some((field) => field.fieldKey === "stock");
};
// Helper function to get stock value from product
const getStockValue = (product) => {
    const stockField = product.customFields?.find((field) => field.fieldKey === "stock");
    return stockField ? stockField.value ?? 0 : null;
};
const stockUtils = {
    hasStock: (product) => {
        return product.customFields?.some((f) => f.fieldKey === "stock");
    },
    getStockValue: (product) => {
        const stockField = product.customFields?.find((f) => f.fieldKey === "stock");
        return stockField
            ? stockField.value !== null && stockField.value !== undefined
                ? Number(stockField.value)
                : 0
            : null;
    },
    getStockStatus: (product) => {
        const stockValue = stockUtils.getStockValue(product);
        if (stockValue === null)
            return "no-tracking";
        if (stockValue === 0)
            return "out-of-stock";
        if (stockValue <= 10)
            return "low-stock";
        return "in-stock";
    },
};
// Updated getProductStats function
exports.getProductStats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const includeDeleted = req.query.includeDeleted === "true";
    try {
        // Use StockService to get stock management status
        const { isEnabled, settings } = await stock_service_1.StockService.isStockManagementActive();
        // Build filter for products
        const filter = {};
        if (!includeDeleted) {
            filter.isDeleted = { $ne: true };
        }
        // Get all products matching filter
        const allProducts = await Product_1.default.find(filter);
        // Separate active and deleted products
        const activeProducts = allProducts.filter((p) => !p.isDeleted);
        const deletedProducts = allProducts.filter((p) => p.isDeleted);
        // Calculate basic stats
        const stats = {
            total: allProducts.length,
            active: activeProducts.filter((p) => p.isActive).length,
            inactive: activeProducts.filter((p) => !p.isActive).length,
            deleted: deletedProducts.length,
            lowStock: 0,
            outOfStock: 0,
            productsWithStock: 0,
            productsWithoutStock: 0,
            stockNotApplicable: 0,
            stockManagementEnabled: isEnabled,
            stockFieldEnabled: settings.stockFieldEnabled,
        };
        // Stock calculation using StockService
        if (isEnabled && settings.stockFieldEnabled) {
            for (const product of activeProducts) {
                const hasProductStockField = stock_service_1.StockService.productHasStockField(product);
                if (hasProductStockField) {
                    const stockValue = stock_service_1.StockService.getProductStock(product);
                    if (stockValue !== null) {
                        stats.productsWithStock++;
                        if (stockValue === 0) {
                            stats.outOfStock++;
                        }
                        else if (stockValue <= settings.lowStockThreshold) {
                            stats.lowStock++;
                        }
                    }
                    else {
                        stats.productsWithoutStock++;
                    }
                }
                else {
                    stats.productsWithoutStock++;
                    stats.stockNotApplicable++;
                }
            }
        }
        else {
            // Stock Management is disabled - all products are "not applicable"
            stats.stockNotApplicable = stats.active + stats.inactive;
            stats.productsWithoutStock = stats.active + stats.inactive;
        }
        // Enhanced response
        res.json({
            success: true,
            ...stats,
            lowStockThreshold: settings.lowStockThreshold || 10,
            settings: {
                stockManagement: settings,
                stockFieldEnabled: settings.stockFieldEnabled,
                lowStockThreshold: settings.lowStockThreshold || 10,
                showStockCount: settings.showStockCount,
                showOutOfStock: settings.showOutOfStock,
                allowBackorders: settings.allowBackorders,
                stockReservationTime: settings.stockReservationTime,
            },
            settingsExplanation: {
                stockManagementEnabled: isEnabled
                    ? "Stock management features (analytics, alerts, behavior, reservations) are enabled"
                    : "Stock management features are disabled - stock data not processed",
                stockFieldEnabled: settings.stockFieldEnabled
                    ? "Products can have stock quantities configured"
                    : "Stock field is not available in product forms",
            },
            stockSummary: {
                productsWithStockTracking: stats.active + stats.inactive - stats.stockNotApplicable,
                productsNeedingAttention: stats.outOfStock + stats.lowStock,
                stockConfigurationNeeded: stats.stockNotApplicable,
            },
            lastUpdated: new Date().toISOString(),
        });
    }
    catch (error) {
        console.error("Error in getProductStats:", error);
        throw new errorHandler_1.AppError("Failed to get product statistics", 500);
    }
});
// NEW: Get product details with only enabled fields
exports.getProductDetails = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const includeDeleted = req.query.includeDeleted === "true";
    const filter = { _id: req.params.id };
    if (!includeDeleted) {
        filter.isDeleted = { $ne: true };
    }
    const product = await Product_1.default.findOne(filter)
        .populate("createdBy", "name email")
        .populate("deletedBy", "name email");
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    // Get enabled fields
    const enabledFields = await ProductFieldSettings_1.default.find({
        isEnabled: true,
    }).sort("order fieldName");
    // Filter product fields to only include enabled ones
    const enabledCustomFields = product.customFields.filter((field) => enabledFields.some((enabledField) => enabledField.fieldKey === field.fieldKey));
    // Get category information
    let categoryInfo = null;
    if (product.category) {
        categoryInfo = await getCategoryInfo(product.category.toString());
    }
    const productDetails = {
        _id: product._id,
        category: product.category,
        categoryInfo,
        customFields: enabledCustomFields,
        ratings: product.ratings,
        numOfReviews: product.numOfReviews,
        isActive: product.isActive,
        isDeleted: product.isDeleted,
        createdBy: product.createdBy,
        deletedBy: product.deletedBy,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
        deletedAt: product.deletedAt,
    };
    res.json({
        success: true,
        product: productDetails,
        enabledFields: enabledFields.map((field) => ({
            fieldKey: field.fieldKey,
            fieldName: field.fieldName,
            fieldType: field.fieldType,
            order: field.order,
        })),
    });
});
// Create product
exports.createProduct = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { category, fields, hasVariants, variantAttributes, variants, availableFieldsAtCreation: customFieldsAtCreation, } = req.body;
    // Validate category
    const categoryExists = await validateCategoryExists(category);
    if (!categoryExists) {
        throw new errorHandler_1.AppError("Invalid category selected", 400);
    }
    // Get all fields from settings (not just enabled ones)
    // This is needed because product-specific customization can enable globally disabled fields
    const allFields = await ProductFieldSettings_1.default.find({});
    const enabledFields = allFields.filter((f) => f.isEnabled);
    // Check which variant fields are enabled
    const variantFieldsEnabled = {
        size: enabledFields.some((f) => f.fieldKey === "size"),
        color: enabledFields.some((f) => f.fieldKey === "color"),
        varient: enabledFields.some((f) => f.fieldKey === "varient"),
        weight: enabledFields.some((f) => f.fieldKey === "weight"),
        volume: enabledFields.some((f) => f.fieldKey === "volume"),
    };
    const hasVariantFields = Object.values(variantFieldsEnabled).some((v) => v);
    console.log("Create Product - Variant fields check:", {
        variantFieldsEnabled,
        hasVariantFields,
    });
    const stockEnabled = enabledFields.some((f) => f.fieldKey === "stock");
    const skuEnabled = enabledFields.some((f) => f.fieldKey === "sku");
    // Parse fields
    const parsedFields = typeof fields === "string" ? JSON.parse(fields) : fields || {};
    // IMPORTANT: Use customized field selection from frontend if provided
    // Otherwise fall back to all enabled fields
    let availableFieldsAtCreation;
    if (customFieldsAtCreation) {
        // User customized fields in "Customize Fields" dialog
        const parsedCustomFields = typeof customFieldsAtCreation === "string"
            ? JSON.parse(customFieldsAtCreation)
            : customFieldsAtCreation;
        console.log("Using customized field selection:", parsedCustomFields);
        availableFieldsAtCreation = parsedCustomFields;
    }
    else {
        // No customization, use all enabled fields (default behavior)
        console.log("No customization provided, using all enabled fields");
        availableFieldsAtCreation = enabledFields.map((field) => ({
            fieldKey: field.fieldKey,
            fieldName: field.fieldName,
            fieldType: field.fieldType,
            isRequired: field.isRequired,
        }));
    }
    // Process and validate custom fields
    // Use the fields that were selected by user (availableFieldsAtCreation)
    // to determine which fields to process
    const fieldsToProcess = availableFieldsAtCreation.map((afac) => {
        // Find the full field definition from ALL fields (not just enabled)
        // This allows using globally disabled fields for specific products
        const fullField = allFields.find((ef) => ef.fieldKey === afac.fieldKey);
        return (fullField || {
            fieldKey: afac.fieldKey,
            fieldName: afac.fieldName,
            fieldType: afac.fieldType,
            isRequired: afac.isRequired,
            isEnabled: false, // May be globally disabled but product-specifically enabled
            options: [],
            validation: {},
        });
    });
    console.log("Fields to process for product:", fieldsToProcess.map((f) => f.fieldKey));
    const validatedCustomFields = [];
    for (const field of fieldsToProcess) {
        let fieldValue = parsedFields[field.fieldKey];
        // Handle image uploads
        if (field.fieldKey === "images") {
            let images = [];
            if (req.files && Array.isArray(req.files) && req.files.length > 0) {
                images = req.files.map((file) => file.path || file.secure_url);
            }
            if (field.isRequired && images.length === 0) {
                throw new errorHandler_1.AppError("At least one image is required", 400);
            }
            if (images.length > 0) {
                validatedCustomFields.push({
                    fieldKey: field.fieldKey,
                    fieldName: field.fieldName,
                    value: images,
                    fieldType: field.fieldType,
                });
            }
            continue;
        }
        // IMPORTANT: Skip stock/SKU/price/comparePrice for variant products
        if (hasVariants && hasVariantFields) {
            if (field.fieldKey === "stock" && stockEnabled)
                continue;
            if (field.fieldKey === "sku" && skuEnabled)
                continue;
            if (field.fieldKey === "price")
                continue;
            if (field.fieldKey === "compareprice")
                continue;
        }
        // Check if required field is missing
        if (field.isRequired &&
            !fieldValue &&
            fieldValue !== 0 &&
            fieldValue !== false) {
            throw new errorHandler_1.AppError(`${field.fieldName} is required`, 400);
        }
        // Handle array fields
        if (Array.isArray(fieldValue)) {
            fieldValue = fieldValue.filter((item) => item !== null && item !== undefined && String(item).trim() !== "");
        }
        // Determine the default value based on field type
        let finalValue = fieldValue;
        if (fieldValue === undefined ||
            fieldValue === null ||
            fieldValue === "" ||
            (Array.isArray(fieldValue) && fieldValue.length === 0)) {
            switch (field.fieldType) {
                case "number":
                    finalValue = 0;
                    break;
                case "boolean":
                    finalValue = false;
                    break;
                case "multiselect":
                case "color":
                    finalValue = [];
                    break;
                case "text":
                    finalValue = field.allowMultiple ? [] : "";
                    break;
                case "textarea":
                    finalValue = "";
                    break;
                default:
                    finalValue = "";
            }
        }
        // Always add the field to customFields
        validatedCustomFields.push({
            fieldKey: field.fieldKey,
            fieldName: field.fieldName,
            value: finalValue,
            fieldType: field.fieldType,
        });
    }
    // Handle variants
    let parsedVariants = [];
    let fixedVariantAttributes = [];
    if (hasVariants && hasVariantFields) {
        // Validate variant configuration
        const variantValidation = await variantAttributeValidation_service_1.VariantAttributeValidationService.canUseVariants();
        if (!variantValidation.canUse) {
            throw new errorHandler_1.AppError(`Cannot use variants: ${variantValidation.reason}`, 400);
        }
        // Parse variantAttributes
        fixedVariantAttributes = variantAttributes;
        if (typeof fixedVariantAttributes === "string") {
            try {
                fixedVariantAttributes = JSON.parse(fixedVariantAttributes);
            }
            catch (e) {
                console.error("Error parsing variantAttributes:", e);
                fixedVariantAttributes = [];
            }
        }
        // Parse and validate variants
        if (variants) {
            parsedVariants =
                typeof variants === "string" ? JSON.parse(variants) : variants;
            if (parsedVariants.length === 0) {
                throw new errorHandler_1.AppError("At least one variant is required when using variants", 400);
            }
            // Validate and process each variant
            for (const variant of parsedVariants) {
                // Validate SKU ONLY if SKU field is enabled in product's selected fields
                const skuFieldInProduct = availableFieldsAtCreation.some((f) => f.fieldKey === "sku");
                if (skuFieldInProduct &&
                    skuEnabled &&
                    (!variant.sku || variant.sku.trim() === "")) {
                    throw new errorHandler_1.AppError("SKU is required for all variants when SKU field is enabled", 400);
                }
                // If SKU not required/enabled, generate a default one
                if (!variant.sku || variant.sku.trim() === "") {
                    // Generate default SKU from variant attributes
                    const attrValues = Object.values(variant.attributes || {}).join("-");
                    variant.sku = `VAR-${attrValues.substring(0, 20)}`.toUpperCase();
                }
                // Ensure stock is set (default to 0 if not provided)
                if (variant.stock === undefined || variant.stock === null) {
                    variant.stock = 0;
                }
                // Ensure price exists
                if (variant.price === undefined || variant.price === null) {
                    throw new errorHandler_1.AppError("Price is required for all variants", 400);
                }
                // Ensure comparePrice exists (default to 0)
                if (variant.comparePrice === undefined) {
                    variant.comparePrice = 0;
                }
                // Generate variant ID using StockStrategyService
                if (!variant.variantId) {
                    variant.variantId = stockStrategy_service_1.StockStrategyService.generateVariantId(variant.attributes);
                }
                // Ensure variant is active
                if (variant.isActive === undefined) {
                    variant.isActive = true;
                }
            }
        }
        else {
            throw new errorHandler_1.AppError("Variants data is required when hasVariants is true", 400);
        }
    }
    // Get stock configuration
    const stockConfig = await stockConfiguration_service_1.StockConfigurationService.getStockConfiguration();
    console.log("Creating product with configuration:", {
        hasVariants: hasVariants && hasVariantFields,
        variantFields: variantFieldsEnabled,
        stockEnabled,
        skuEnabled,
        stockType: hasVariants && hasVariantFields ? "variant-based" : "regular",
    });
    // Parse key highlights if provided
    const keyHighlights = req.body.keyHighlights
        ? typeof req.body.keyHighlights === "string"
            ? JSON.parse(req.body.keyHighlights)
            : req.body.keyHighlights
        : [];
    // Check if Stock and SKU are enabled for THIS product (product-specific)
    const stockEnabledForProduct = availableFieldsAtCreation.some((f) => f.fieldKey === "stock");
    const skuEnabledForProduct = availableFieldsAtCreation.some((f) => f.fieldKey === "sku");
    // Create the product
    const product = await Product_1.default.create({
        category,
        customFields: validatedCustomFields,
        availableFieldsAtCreation,
        keyHighlights: keyHighlights.length > 0 ? keyHighlights : undefined,
        hasVariants: hasVariants && hasVariantFields,
        variantAttributes: hasVariants && hasVariantFields ? fixedVariantAttributes : [],
        variants: parsedVariants,
        requiresStock: stockEnabledForProduct, // Based on product-specific field selection
        requiresSKU: skuEnabledForProduct, // Based on product-specific field selection
        createdBy: req.user._id,
    });
    // Record initial stock for regular products
    if (!product.hasVariants) {
        const stockField = product.customFields.find((f) => f.fieldKey === "stock");
        if (stockField && stockField.value > 0) {
            await stockHistory_service_1.StockHistoryService.recordStockChange({
                productId: product._id.toString(),
                actionType: "import",
                previousStock: 0,
                newStock: stockField.value,
                quantity: stockField.value,
                reason: "Initial stock on product creation",
                performedBy: req.user._id.toString(),
                performedByName: req.user.name,
                metadata: {
                    source: "system",
                },
            });
        }
    }
    else {
        // Record initial stock for each variant
        const historyEntries = [];
        for (const variant of product.variants) {
            if (variant.stock > 0) {
                historyEntries.push({
                    variantId: variant.variantId,
                    previousStock: 0,
                    newStock: variant.stock,
                    variantAttributes: convertAttributesToObject(variant.attributes),
                });
            }
        }
        if (historyEntries.length > 0) {
            await stockHistory_service_1.StockHistoryService.recordBulkVariantStockChange(product._id.toString(), historyEntries, req.user._id.toString(), req.user.name, "Initial stock on product creation");
        }
    }
    // Get the created product with stock info for response
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(product._id.toString());
    res.status(201).json({
        success: true,
        product,
        message: "Product created successfully",
        stockType: stockInfo.isVariantProduct ? "variant-based" : "regular",
        stockSummary: {
            totalStock: stockInfo.totalStock,
            isVariantProduct: stockInfo.isVariantProduct,
            variantCount: stockInfo.isVariantProduct ? product.variants.length : 0,
        },
    });
});
// Update product
exports.updateProduct = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const product = await Product_1.default.findById(req.params.id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    const { category, fields, hasVariants, variantAttributes, variants, availableFieldsAtCreation: customFieldsAtCreation, } = req.body;
    const parsedFields = typeof fields === "string" ? JSON.parse(fields) : fields || {};
    // Validate category if provided
    if (category) {
        const categoryExists = await validateCategoryExists(category);
        if (!categoryExists) {
            throw new errorHandler_1.AppError("Invalid category selected", 400);
        }
    }
    // Get all fields (enabled and disabled) to support product-specific customization
    const allFields = await ProductFieldSettings_1.default.find({});
    const enabledFieldsGlobally = allFields.filter((f) => f.isEnabled);
    // IMPORTANT: Use NEW availableFieldsAtCreation from request if provided
    // This allows adding new fields via Customize Fields dialog in edit page
    let availableFieldsForUpdate = [];
    if (customFieldsAtCreation) {
        // User customized fields in edit page - use the NEW selection
        const parsedCustomFields = typeof customFieldsAtCreation === "string"
            ? JSON.parse(customFieldsAtCreation)
            : customFieldsAtCreation;
        console.log("Using NEW customized field selection from edit page:", parsedCustomFields.map((f) => f.fieldKey));
        // Map to full field definitions
        availableFieldsForUpdate = parsedCustomFields.map((afac) => {
            const fullField = allFields.find((f) => f.fieldKey === afac.fieldKey);
            return (fullField || {
                fieldKey: afac.fieldKey,
                fieldName: afac.fieldName,
                fieldType: afac.fieldType,
                isRequired: afac.isRequired,
                isEnabled: false,
                options: [],
                validation: {},
            });
        });
    }
    else if (product.availableFieldsAtCreation &&
        product.availableFieldsAtCreation.length > 0) {
        // No new customization - use existing availableFieldsAtCreation
        console.log("Using existing availableFieldsAtCreation");
        availableFieldsForUpdate = product.availableFieldsAtCreation.map((availableField) => {
            const fullField = allFields.find((f) => f.fieldKey === availableField.fieldKey);
            return (fullField || {
                fieldKey: availableField.fieldKey,
                fieldName: availableField.fieldName,
                fieldType: availableField.fieldType,
                isRequired: availableField.isRequired,
                isEnabled: false,
                options: [],
                validation: {},
            });
        });
    }
    else {
        // Fallback for old products
        console.log("Fallback: using all enabled fields");
        availableFieldsForUpdate = enabledFieldsGlobally;
    }
    const enabledFields = availableFieldsForUpdate;
    // Check which variant fields are enabled - INCLUDE ALL VARIANT FIELD TYPES
    const variantFieldsEnabled = {
        size: enabledFields.some((f) => f.fieldKey === "size"),
        color: enabledFields.some((f) => f.fieldKey === "color"),
        varient: enabledFields.some((f) => f.fieldKey === "varient"),
        weight: enabledFields.some((f) => f.fieldKey === "weight"),
        volume: enabledFields.some((f) => f.fieldKey === "volume"),
    };
    const hasVariantFields = Object.values(variantFieldsEnabled).some((v) => v);
    console.log("Variant fields check:", {
        variantFieldsEnabled,
        hasVariantFields,
        enabledFieldKeys: enabledFields.map((f) => f.fieldKey),
    });
    const stockEnabled = enabledFields.some((f) => f.fieldKey === "stock");
    const skuEnabled = enabledFields.some((f) => f.fieldKey === "sku");
    console.log("Fields that will be processed for update:", enabledFields.map((f) => f.fieldKey));
    console.log("Field values received from frontend:", Object.keys(parsedFields));
    const updatedCustomFields = [];
    for (const field of enabledFields) {
        const fieldValue = parsedFields[field.fieldKey];
        console.log(`Processing update for field: ${field.fieldKey}, hasValue: ${fieldValue !== undefined}, value:`, fieldValue);
        // Handle image uploads
        if (field.fieldKey === "images") {
            let images = product.customFields.find((f) => f.fieldKey === "images")?.value ||
                [];
            // Add new uploaded images
            if (req.files && Array.isArray(req.files) && req.files.length > 0) {
                const newImages = req.files.map((file) => {
                    return file.path || file.secure_url;
                });
                images = [...images, ...newImages];
            }
            // Handle existing images from frontend
            if (fieldValue !== undefined) {
                if (Array.isArray(fieldValue)) {
                    images = fieldValue.filter((url) => url.trim() !== "");
                }
            }
            updatedCustomFields.push({
                fieldKey: field.fieldKey,
                fieldName: field.fieldName,
                value: images,
                fieldType: field.fieldType,
            });
            continue;
        }
        // For products with variants, skip stock/SKU/price/comparePrice fields in main product
        if (hasVariants && hasVariantFields) {
            if (field.fieldKey === "stock" && stockEnabled)
                continue;
            if (field.fieldKey === "sku" && skuEnabled)
                continue;
            if (field.fieldKey === "price")
                continue;
            if (field.fieldKey === "compareprice")
                continue;
        }
        if (fieldValue !== undefined) {
            let processedValue = fieldValue;
            // Handle text fields with multiple values (arrays)
            if (field.fieldType === "text" && field.allowMultiple) {
                processedValue = Array.isArray(fieldValue)
                    ? fieldValue
                    : [fieldValue];
                processedValue = processedValue.filter((item) => item && item.trim() !== "");
            }
            // Handle multiselect fields
            if (field.fieldType === "multiselect") {
                processedValue = Array.isArray(fieldValue)
                    ? fieldValue
                    : [fieldValue];
                processedValue = processedValue.filter((item) => item && item.trim() !== "");
            }
            // Handle color fields
            if (field.fieldType === "color") {
                processedValue = Array.isArray(fieldValue)
                    ? fieldValue
                    : [fieldValue];
                processedValue = processedValue.filter((item) => item && item.trim() !== "");
            }
            console.log(`Adding to updatedCustomFields: ${field.fieldKey} =`, processedValue);
            updatedCustomFields.push({
                fieldKey: field.fieldKey,
                fieldName: field.fieldName,
                value: processedValue,
                fieldType: field.fieldType,
            });
        }
        else {
            // Keep existing field value if not provided in update
            const existingField = product.customFields.find((f) => f.fieldKey === field.fieldKey);
            if (existingField) {
                // Fix: existingField is already a plain object, no need to call toObject()
                updatedCustomFields.push({
                    fieldKey: existingField.fieldKey,
                    fieldName: existingField.fieldName,
                    value: existingField.value,
                    fieldType: existingField.fieldType,
                });
            }
        }
    }
    console.log("Final updatedCustomFields:", updatedCustomFields.map((f) => ({
        key: f.fieldKey,
        hasValue: !!f.value,
    })));
    // Parse key highlights if provided
    const keyHighlights = req.body.keyHighlights
        ? typeof req.body.keyHighlights === "string"
            ? JSON.parse(req.body.keyHighlights)
            : req.body.keyHighlights
        : undefined;
    let updateData = {
        category: category || product.category,
        customFields: updatedCustomFields,
    };
    // Update availableFieldsAtCreation if user provided new customization
    if (customFieldsAtCreation) {
        const parsedCustomFields = typeof customFieldsAtCreation === "string"
            ? JSON.parse(customFieldsAtCreation)
            : customFieldsAtCreation;
        console.log("Updating availableFieldsAtCreation in database:", parsedCustomFields.map((f) => f.fieldKey));
        updateData.availableFieldsAtCreation = parsedCustomFields;
    }
    // Otherwise preserve existing availableFieldsAtCreation (don't overwrite)
    // Update key highlights if provided
    if (keyHighlights !== undefined) {
        updateData.keyHighlights = keyHighlights.length > 0 ? keyHighlights : [];
        console.log("Updating keyHighlights:", keyHighlights.length > 0
            ? keyHighlights.map((h) => h.key)
            : "cleared");
    }
    console.log("Update data being saved:", {
        categoryChanged: !!category,
        customFieldsCount: updatedCustomFields.length,
        availableFieldsUpdated: !!customFieldsAtCreation,
        keyHighlightsUpdated: keyHighlights !== undefined,
    });
    // Handle variants update properly
    console.log("🔍 Checking variant update:", {
        hasVariantsParam: hasVariants,
        hasVariantsType: typeof hasVariants,
        hasVariantsUndefined: hasVariants !== undefined,
        hasVariantFields,
        variantsParam: variants,
        variantAttributesParam: variantAttributes,
    });
    if (hasVariants !== undefined) {
        console.log("✅ Entering variant update block");
        updateData.hasVariants = hasVariants && hasVariantFields;
        if (hasVariants && hasVariantFields) {
            console.log("✅ Both hasVariants and hasVariantFields are true - processing variants");
            // Parse variants if they're a string
            let parsedVariants = typeof variants === "string" ? JSON.parse(variants) : variants || [];
            console.log("Parsed variants count:", parsedVariants.length);
            // Parse variant attributes - handle double-stringified arrays
            let parsedVariantAttributes;
            if (typeof variantAttributes === "string") {
                try {
                    parsedVariantAttributes = JSON.parse(variantAttributes);
                    // Check if it's double-stringified
                    if (Array.isArray(parsedVariantAttributes) &&
                        parsedVariantAttributes.length > 0 &&
                        typeof parsedVariantAttributes[0] === "string") {
                        try {
                            parsedVariantAttributes = JSON.parse(parsedVariantAttributes[0]);
                        }
                        catch (e) {
                            // Keep as is
                        }
                    }
                }
                catch (e) {
                    parsedVariantAttributes = [];
                }
            }
            else {
                parsedVariantAttributes = variantAttributes || [];
            }
            // Ensure parsedVariantAttributes is an array
            if (!Array.isArray(parsedVariantAttributes)) {
                parsedVariantAttributes = [parsedVariantAttributes];
            }
            // Process each variant to ensure proper structure
            parsedVariants = parsedVariants.map((variant) => {
                // Ensure variant has all required fields
                const processedVariant = {
                    ...variant,
                    stock: variant.stock !== undefined ? variant.stock : 0,
                    price: variant.price !== undefined ? variant.price : 0,
                    comparePrice: variant.comparePrice !== undefined ? variant.comparePrice : 0,
                    isActive: variant.isActive !== undefined ? variant.isActive : true,
                };
                // Generate variant ID if not present
                if (!processedVariant.variantId && processedVariant.attributes) {
                    processedVariant.variantId = stockStrategy_service_1.StockStrategyService.generateVariantId(processedVariant.attributes);
                }
                // Check if SKU is enabled for THIS product (not just globally)
                const skuFieldInProduct = customFieldsAtCreation
                    ? JSON.parse(typeof customFieldsAtCreation === "string"
                        ? customFieldsAtCreation
                        : JSON.stringify(customFieldsAtCreation)).some((f) => f.fieldKey === "sku")
                    : product.availableFieldsAtCreation?.some((f) => f.fieldKey === "sku");
                // Validate SKU ONLY if it's enabled for this product
                if (skuFieldInProduct && skuEnabled && !processedVariant.sku) {
                    throw new errorHandler_1.AppError("SKU is required for all variants when SKU field is enabled", 400);
                }
                // If SKU not required/enabled for this product, generate a default one
                if (!processedVariant.sku || processedVariant.sku.trim() === "") {
                    const attrValues = Object.values(processedVariant.attributes || {}).join("-");
                    processedVariant.sku = `VAR-${attrValues.substring(0, 20)}`.toUpperCase();
                }
                return processedVariant;
            });
            // Check if Stock and SKU are enabled for THIS product
            const stockEnabledForProduct = availableFieldsForUpdate.some((f) => f.fieldKey === "stock");
            const skuEnabledForProduct = availableFieldsForUpdate.some((f) => f.fieldKey === "sku");
            updateData.variantAttributes = parsedVariantAttributes;
            updateData.variants = parsedVariants;
            updateData.requiresStock = stockEnabledForProduct; // Based on product-specific field selection
            updateData.requiresSKU = skuEnabledForProduct; // Based on product-specific field selection
            console.log("✅ Variants being saved to updateData:", {
                variantAttributesCount: parsedVariantAttributes.length,
                variantsCount: parsedVariants.length,
                variantAttributes: parsedVariantAttributes,
            });
        }
        else {
            // If disabling variants, clear variant data
            console.log("⚠️ Clearing variants - hasVariants:", hasVariants, "hasVariantFields:", hasVariantFields);
            // Check product-specific field selection
            const stockEnabledForProduct = availableFieldsForUpdate.some((f) => f.fieldKey === "stock");
            const skuEnabledForProduct = availableFieldsForUpdate.some((f) => f.fieldKey === "sku");
            updateData.variants = [];
            updateData.variantAttributes = [];
            updateData.requiresStock = stockEnabledForProduct; // Product-specific
            updateData.requiresSKU = skuEnabledForProduct; // Product-specific
        }
    }
    else {
        console.log("⚠️ hasVariants is undefined - not updating variant data");
    }
    // Update the product
    const updatedProduct = await Product_1.default.findByIdAndUpdate(req.params.id, updateData, {
        new: true,
        runValidators: true,
    });
    if (!updatedProduct) {
        throw new errorHandler_1.AppError("Failed to update product", 500);
    }
    // Get stock info for response
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(updatedProduct._id.toString());
    // Fix variant attributes before returning
    const productResponse = updatedProduct.toObject();
    if (productResponse.hasVariants && productResponse.variants) {
        productResponse.variants =
            productResponse.variants.map(fixVariantAttributes);
    }
    console.log("updateProduct - Returning product with:", {
        hasVariants: productResponse.hasVariants,
        variantCount: productResponse.variants?.length || 0,
        variantAttributesCount: productResponse.variantAttributes?.length || 0,
        variantAttributes: productResponse.variantAttributes,
    });
    res.json({
        success: true,
        product: {
            ...productResponse,
            // Explicitly include variant fields
            hasVariants: productResponse.hasVariants || false,
            variants: productResponse.variants || [],
            variantAttributes: productResponse.variantAttributes || [],
        },
        message: "Product updated successfully",
        stockType: stockInfo.isVariantProduct ? "variant-based" : "regular",
        stockSummary: {
            totalStock: stockInfo.totalStock,
            isVariantProduct: stockInfo.isVariantProduct,
            variantCount: stockInfo.isVariantProduct
                ? productResponse.variants.length
                : 0,
        },
    });
});
// Get products by category
exports.getProductsByCategory = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId } = req.params;
    const resultsPerPage = parseInt(req.query.limit) || 12;
    const page = parseInt(req.query.page) || 1;
    const category = await validateCategoryExists(categoryId);
    if (!category) {
        throw new errorHandler_1.AppError("Category not found", 404);
    }
    const filter = { category: categoryId, isActive: true };
    const totalProducts = await Product_1.default.countDocuments(filter);
    const products = await Product_1.default.find(filter)
        .sort({ createdAt: -1 })
        .limit(resultsPerPage)
        .skip(resultsPerPage * (page - 1));
    // Process products with category info
    const processedProducts = await Promise.all(products.map(async (product) => {
        const productObj = product.toObject();
        const categoryInfo = await getCategoryInfo(categoryId);
        return {
            ...productObj,
            categoryInfo,
        };
    }));
    res.json({
        success: true,
        products: processedProducts,
        category,
        totalProducts,
        resultsPerPage,
        currentPage: page,
        totalPages: Math.ceil(totalProducts / resultsPerPage),
    });
});
// Delete product (soft delete)
exports.deleteProduct = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const product = await Product_1.default.findById(req.params.id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    if (product.isDeleted) {
        throw new errorHandler_1.AppError("Product is already deleted", 400);
    }
    // Soft delete: mark as deleted and inactive
    product.isDeleted = true;
    product.isActive = false;
    product.deletedAt = new Date();
    product.deletedBy = req.user._id;
    await product.save();
    res.json({
        success: true,
        message: "Product soft deleted successfully",
    });
});
// NEW: Restore soft deleted product
exports.restoreProduct = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const product = await Product_1.default.findById(req.params.id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    if (!product.isDeleted) {
        throw new errorHandler_1.AppError("Product is not deleted", 400);
    }
    // Restore product
    product.isDeleted = false;
    product.isActive = true;
    product.deletedAt = undefined;
    product.deletedBy = undefined;
    await product.save();
    res.json({
        success: true,
        message: "Product restored successfully",
    });
});
// NEW: Permanent delete product
exports.permanentDeleteProduct = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const product = await Product_1.default.findById(req.params.id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    // Release any stock reservations for this product
    const { isEnabled } = await stock_service_1.StockService.isStockManagementActive();
    if (isEnabled) {
        // Note: In production, you'd want to check all active orders
        // and cart items before deleting to ensure no active reservations
        console.log(`Deleting product ${req.params.id} - check for active reservations`);
    }
    // Delete associated images from Cloudinary
    const images = product.customFields?.find((field) => field.fieldKey === "images")
        ?.value || [];
    if (images && images.length > 0) {
        try {
            for (const imageUrl of images) {
                const publicId = imageUrl.split("/").slice(-1)[0].split(".")[0];
                if (publicId) {
                    await cloudinary_1.v2.uploader.destroy(`ecommerce/products/${publicId}`);
                }
            }
        }
        catch (error) {
            console.error("Error deleting images from Cloudinary:", error);
        }
    }
    // Delete associated reviews
    await Review_1.default.deleteMany({ product: product._id });
    // Hard delete the product
    await Product_1.default.findByIdAndDelete(req.params.id);
    res.json({
        success: true,
        message: "Product permanently deleted successfully",
    });
});
// Create product review
exports.createProductReview = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { rating, comment } = req.body;
    const productId = req.params.id;
    const product = await Product_1.default.findById(productId);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    const existingReview = await Review_1.default.findOne({
        product: productId,
        user: req.user._id,
    });
    if (existingReview) {
        throw new errorHandler_1.AppError("You have already reviewed this product", 400);
    }
    const review = await Review_1.default.create({
        product: productId,
        user: req.user._id,
        name: req.user.name,
        rating,
        comment,
    });
    const reviews = await Review_1.default.find({ product: productId });
    const avgRating = reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;
    product.ratings = avgRating;
    product.numOfReviews = reviews.length;
    product.reviews.push(review._id);
    await product.save();
    res.status(201).json({
        success: true,
        review,
    });
});
// Get product reviews
exports.getProductReviews = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const reviews = await Review_1.default.find({ product: req.params.id })
        .populate("user", "name avatar")
        .sort("-createdAt");
    res.json({
        success: true,
        reviews,
    });
});
// Utility function to get stock display for frontend
const getProductStockDisplay = (product, isStockFieldEnabled) => {
    if (!isStockFieldEnabled) {
        return {
            display: "N/A",
            variant: "outline",
            tooltip: "Stock field is not enabled",
        };
    }
    const stockValue = getStockValue(product);
    if (stockValue === null) {
        return {
            display: "N/A",
            variant: "outline",
            tooltip: "Product doesn't have stock information",
        };
    }
    return {
        display: stockValue.toString(),
        variant: stockValue > 10
            ? "default"
            : stockValue > 0
                ? "secondary"
                : "destructive",
        tooltip: stockValue === 0
            ? "Out of stock"
            : stockValue <= 10
                ? "Low stock"
                : "In stock",
    };
};
exports.getProductStockDisplay = getProductStockDisplay;
// Enhanced aggregation query for better stock statistics
exports.getAdvancedProductStats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const includeDeleted = req.query.includeDeleted === "true";
        // Check if stock field is enabled
        const stockField = await ProductFieldSettings_1.default.findOne({
            fieldKey: "stock",
            isEnabled: true,
        });
        const matchStage = includeDeleted ? {} : { isDeleted: { $ne: true } };
        // Use aggregation for more efficient stock calculations
        const stockAggregation = await Product_1.default.aggregate([
            { $match: matchStage },
            {
                $addFields: {
                    stockField: {
                        $arrayElemAt: [
                            {
                                $filter: {
                                    input: "$customFields",
                                    cond: { $eq: ["$$this.fieldKey", "stock"] },
                                },
                            },
                            0,
                        ],
                    },
                },
            },
            {
                $addFields: {
                    hasStock: { $ne: ["$stockField", null] },
                    stockValue: { $ifNull: ["$stockField.value", null] },
                },
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: ["$isActive", 1, 0] } },
                    inactive: { $sum: { $cond: [{ $not: "$isActive" }, 1, 0] } },
                    deleted: { $sum: { $cond: ["$isDeleted", 1, 0] } },
                    productsWithStock: { $sum: { $cond: ["$hasStock", 1, 0] } },
                    productsWithoutStock: {
                        $sum: { $cond: [{ $not: "$hasStock" }, 1, 0] },
                    },
                    outOfStock: {
                        $sum: {
                            $cond: [
                                { $and: ["$hasStock", { $eq: ["$stockValue", 0] }] },
                                1,
                                0,
                            ],
                        },
                    },
                    lowStock: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        "$hasStock",
                                        { $gt: ["$stockValue", 0] },
                                        { $lte: ["$stockValue", 10] },
                                    ],
                                },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
        ]);
        const stats = stockAggregation[0] || {
            total: 0,
            active: 0,
            inactive: 0,
            deleted: 0,
            productsWithStock: 0,
            productsWithoutStock: 0,
            outOfStock: 0,
            lowStock: 0,
        };
        res.json({
            success: true,
            total: stats.total,
            active: stats.active,
            inactive: stats.inactive,
            deleted: stats.deleted,
            lowStock: stats.lowStock,
            outOfStock: stats.outOfStock,
            stockNotApplicable: stockField
                ? stats.productsWithoutStock
                : stats.total,
            productsWithStock: stats.productsWithStock,
            productsWithoutStock: stats.productsWithoutStock,
            stockFieldEnabled: !!stockField,
            stockFieldStats: stockField
                ? {
                    withStock: stats.productsWithStock,
                    withoutStock: stats.productsWithoutStock,
                    percentageWithStock: stats.total > 0
                        ? Math.round((stats.productsWithStock / stats.total) * 100)
                        : 0,
                }
                : null,
        });
    }
    catch (error) {
        console.error("Error getting advanced product stats:", error);
        throw new errorHandler_1.AppError("Failed to get advanced product statistics", 500);
    }
});
exports.getBrands = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        // Get all products to extract unique brands
        const products = await Product_1.default.find({
            isActive: true,
            isDeleted: false,
        });
        const brandsSet = new Set();
        products.forEach((product) => {
            const brandField = product.customFields.find((field) => field.fieldKey === "brand");
            if (brandField?.value && brandField.value.trim() !== "") {
                brandsSet.add(brandField.value);
            }
        });
        const brands = Array.from(brandsSet).sort();
        res.json({
            success: true,
            brands,
        });
    }
    catch (error) {
        console.error("Error fetching brands:", error);
        res.json({
            success: true,
            brands: [],
        });
    }
});
// Add endpoint to get products with real-time stock info
exports.getProductsWithRealtimeStock = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const productIds = req.body.productIds;
    if (!productIds || !Array.isArray(productIds)) {
        throw new errorHandler_1.AppError("Product IDs array is required", 400);
    }
    const products = await Product_1.default.find({
        _id: { $in: productIds },
        isActive: true,
        isDeleted: { $ne: true },
    });
    const productsWithStock = await Promise.all(products.map(async (product) => {
        const stockInfo = await stock_service_1.StockService.getAvailableStock(product._id.toString());
        return {
            _id: product._id,
            name: getFieldValue(product, "name"),
            price: getFieldValue(product, "price"),
            images: getFieldValue(product, "images") || [],
            stockInfo: {
                totalStock: stockInfo.totalStock,
                availableStock: stockInfo.totalStock, // In simplified system, available = total
                reservedStock: 0, // No reservations
                hasStockField: stockInfo.hasStockField,
            },
        };
    }));
    res.json({
        success: true,
        products: productsWithStock,
    });
});
{
    /*
   
  // Add endpoint to update product stock manually (admin only)
  export const updateProductStock = asyncHandler(
    async (req: AuthRequest, res: Response) => {
      const { id } = req.params;
      const { stock, adjustmentType, reason } = req.body;
  
      if (stock === undefined || stock === null) {
        throw new AppError("Stock value is required", 400);
      }
  
      const product = await Product.findById(id);
      if (!product) {
        throw new AppError("Product not found", 404);
      }
  
      // Check if stock field exists and is enabled
      const { isEnabled, settings } =
        await StockService.isStockManagementActive();
  
      if (!isEnabled || !settings.stockFieldEnabled) {
        throw new AppError("Stock management is not enabled", 400);
      }
  
      const hasStockField = StockService.productHasStockField(product);
      if (!hasStockField) {
        throw new AppError("Product does not have stock field configured", 400);
      }
  
      // Update stock value
      const customFields = product.customFields.map((field: any) => {
        if (field.fieldKey === "stock") {
          let newValue = stock;
  
          if (adjustmentType === "increment") {
            newValue = (field.value || 0) + stock;
          } else if (adjustmentType === "decrement") {
            newValue = Math.max(0, (field.value || 0) - stock);
          }
  
          return {
            ...field.toObject(),
            value: newValue,
          };
        }
        return field.toObject();
      });
  
      // If stock field doesn't exist, add it
      if (!hasStockField) {
        const stockField = await ProductFieldSettings.findOne({
          fieldKey: "stock",
          isEnabled: true,
        });
  
        if (stockField) {
          customFields.push({
            fieldKey: "stock",
            fieldName: stockField.fieldName,
            value: stock,
            fieldType: "number",
          });
        }
      }
  
      await Product.findByIdAndUpdate(id, { customFields });
  
      // Log stock adjustment (you could create a StockAdjustment model for this)
      console.log(
        `Stock adjusted for product ${id}: ${adjustmentType} ${stock} - Reason: ${reason}`
      );
  
      res.json({
        success: true,
        message: "Stock updated successfully",
        newStock: stock,
      });
    }
  );
  
  export const bulkUpdateVariantStock = asyncHandler(
    async (req: AuthRequest, res: Response) => {
      const { id } = req.params;
      const { updates } = req.body;
  
      if (!Array.isArray(updates) || updates.length === 0) {
        throw new AppError("Updates array is required", 400);
      }
  
      const product = await Product.findById(id);
      if (!product) {
        throw new AppError("Product not found", 404);
      }
  
      if (
        !product.hasVariants ||
        !product.variants ||
        product.variants.length === 0
      ) {
        throw new AppError("Product does not have variants", 400);
      }
  
      // Track successful and failed updates
      const results = {
        updated: [] as string[],
        failed: [] as { variantId: string; reason: string }[],
      };
  
      // Update each variant
      for (const update of updates) {
        const { variantId, stock } = update;
  
        if (typeof stock !== "number" || stock < 0) {
          results.failed.push({
            variantId,
            reason: "Invalid stock value",
          });
          continue;
        }
  
        const variantIndex = product.variants.findIndex(
          (v) => v.variantId === variantId
        );
  
        if (variantIndex === -1) {
          results.failed.push({
            variantId,
            reason: "Variant not found",
          });
          continue;
        }
  
        // Update the variant stock
        product.variants[variantIndex].stock = stock;
        results.updated.push(variantId);
      }
  
      // Save the product
      await product.save();
  
      res.json({
        success: true,
        message: `Updated ${results.updated.length} variant(s)`,
        results,
      });
    }
  );
  
   */
}
// Add this new endpoint to get stock history
exports.getProductStockHistory = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { variantId, startDate, endDate, actionType, page = 1, limit = 50, } = req.query;
    const product = await Product_1.default.findById(id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
    };
    if (variantId)
        options.variantId = variantId;
    if (startDate)
        options.startDate = new Date(startDate);
    if (endDate)
        options.endDate = new Date(endDate);
    if (actionType)
        options.actionType = actionType;
    const history = await stockHistory_service_1.StockHistoryService.getProductHistory(id, options);
    const summary = await stockHistory_service_1.StockHistoryService.getStockMovementSummary(id);
    res.json({
        success: true,
        product: {
            id: product._id,
            name: getFieldValue(product, "name"),
            hasVariants: product.hasVariants,
        },
        history: history.history,
        pagination: {
            total: history.total,
            pages: history.pages,
            currentPage: history.currentPage,
            limit,
        },
        summary,
    });
});
// Update the existing updateProductStock to record history
exports.updateProductStock = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { stock, adjustmentType, reason, notes } = req.body;
    if (stock === undefined || stock === null) {
        throw new errorHandler_1.AppError("Stock value is required", 400);
    }
    const product = await Product_1.default.findById(id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    // Get current stock value
    const currentStockField = product.customFields.find((f) => f.fieldKey === "stock");
    const currentStock = currentStockField?.value || 0;
    // Calculate new stock
    let newStock = stock;
    let quantity = stock;
    if (adjustmentType === "increment") {
        newStock = currentStock + stock;
        quantity = stock;
    }
    else if (adjustmentType === "decrement") {
        newStock = Math.max(0, currentStock - stock);
        quantity = -stock;
    }
    else {
        quantity = newStock - currentStock;
    }
    // Update stock in product
    const customFields = product.customFields.map((field) => {
        if (field.fieldKey === "stock") {
            return {
                ...field.toObject(),
                value: newStock,
            };
        }
        return field.toObject();
    });
    await Product_1.default.findByIdAndUpdate(id, { customFields });
    // Record stock history
    await stockHistory_service_1.StockHistoryService.recordStockChange({
        productId: id,
        actionType: adjustmentType === "set" ? "set" : "adjustment",
        previousStock: currentStock,
        newStock,
        quantity,
        reason,
        notes,
        performedBy: req.user._id.toString(),
        performedByName: req.user.name,
        metadata: {
            source: "manual",
        },
    });
    res.json({
        success: true,
        message: "Stock updated successfully",
        previousStock: currentStock,
        newStock,
        change: quantity,
    });
});
// Update bulkUpdateVariantStock to record history
exports.bulkUpdateVariantStock = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { updates, reason, notes } = req.body;
    if (!Array.isArray(updates) || updates.length === 0) {
        throw new errorHandler_1.AppError("Updates array is required", 400);
    }
    const product = await Product_1.default.findById(id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    if (!product.hasVariants ||
        !product.variants ||
        product.variants.length === 0) {
        throw new errorHandler_1.AppError("Product does not have variants", 400);
    }
    const historyUpdates = [];
    const results = {
        updated: [],
        failed: [],
    };
    // Process each variant update
    for (const update of updates) {
        const { variantId, stock } = update;
        if (typeof stock !== "number" || stock < 0) {
            results.failed.push({
                variantId,
                reason: "Invalid stock value",
            });
            continue;
        }
        const variantIndex = product.variants.findIndex((v) => v.variantId === variantId);
        if (variantIndex === -1) {
            results.failed.push({
                variantId,
                reason: "Variant not found",
            });
            continue;
        }
        const variant = product.variants[variantIndex];
        const previousStock = variant.stock || 0;
        // Update the variant stock
        product.variants[variantIndex].stock = stock;
        results.updated.push(variantId);
        // Prepare history entry
        historyUpdates.push({
            variantId,
            previousStock,
            newStock: stock,
            variantAttributes: convertAttributesToObject(variant.attributes),
        });
    }
    // Save the product
    await product.save();
    // Record history for all successful updates
    if (historyUpdates.length > 0) {
        await stockHistory_service_1.StockHistoryService.recordBulkVariantStockChange(id, historyUpdates, req.user._id.toString(), req.user.name, reason || "Bulk stock update");
    }
    res.json({
        success: true,
        message: `Updated ${results.updated.length} variant(s)`,
        results,
    });
});
exports.getProductStockSummary = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const product = await Product_1.default.findById(id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(id);
    const { isEnabled, settings } = await stock_service_1.StockService.isStockManagementActive();
    let summary = {
        productId: id,
        productName: getFieldValue(product, "name"),
        stockManagementEnabled: isEnabled,
        stockType: stockInfo.isVariantProduct ? "variant" : "regular",
    };
    if (stockInfo.isVariantProduct) {
        // Get detailed variant stock info
        const variantStockInfo = await variantStock_service_1.VariantStockService.getAllVariantStock(id);
        summary = {
            ...summary,
            totalStock: stockInfo.totalStock,
            variantCount: product.variants.length,
            availableVariants: stockInfo.availableVariants,
            outOfStockVariants: stockInfo.outOfStockVariants,
            variants: variantStockInfo.variants.map((v) => ({
                ...v,
                status: getStockStatus(v.stock, settings.lowStockThreshold, true),
                canPurchase: v.stock > 0 || settings.allowBackorders,
            })),
            hasLowStock: variantStockInfo.hasLowStock,
            hasOutOfStock: variantStockInfo.hasOutOfStock,
        };
    }
    else {
        summary = {
            ...summary,
            stock: stockInfo.totalStock,
            status: getStockStatus(stockInfo.totalStock, settings.lowStockThreshold, settings.stockFieldEnabled),
            canPurchase: getCanPurchase(stockInfo.totalStock, isEnabled, settings.stockFieldEnabled, settings),
        };
    }
    res.json({
        success: true,
        summary,
        settings: {
            lowStockThreshold: settings.lowStockThreshold,
            allowBackorders: settings.allowBackorders,
            showStockCount: settings.showStockCount,
        },
    });
});
exports.getProductVariants = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const product = await Product_1.default.findById(id);
    if (!product)
        throw new errorHandler_1.AppError("Product not found", 404);
    res.json({
        success: true,
        hasVariants: product.hasVariants,
        variantAttributes: product.variantAttributes,
        variants: product.variants,
    });
});
exports.updateProductVariants = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { variants, variantAttributes } = req.body;
    const product = await Product_1.default.findById(id);
    if (!product)
        throw new errorHandler_1.AppError("Product not found", 404);
    // Enable variants if not already enabled
    product.hasVariants = true;
    product.variantAttributes = variantAttributes;
    // Update or create variants
    for (const variantData of variants) {
        await variantStock_service_1.VariantStockService.upsertVariant(id, variantData);
    }
    const updatedProduct = await Product_1.default.findById(id);
    res.json({
        success: true,
        product: updatedProduct,
    });
});
exports.checkVariantStock = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { productId, variantAttributes, quantity } = req.body;
    console.log("Check Variant Stock Request:", {
        productId,
        variantAttributes,
        quantity,
        hasAttributes: !!variantAttributes && Object.keys(variantAttributes || {}).length > 0,
    });
    if (!productId) {
        throw new errorHandler_1.AppError("Product ID is required", 400);
    }
    const product = await Product_1.default.findById(productId);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    // ✅ FIX: If product doesn't have variants, return regular stock
    if (!product.hasVariants) {
        const validation = await stock_service_1.StockService.validateStockAvailability(productId, quantity || 1);
        return res.json({
            success: true,
            ...validation,
        });
    }
    // ✅ FIX: If product has variants but no attributes provided, return error gracefully
    if (!variantAttributes || Object.keys(variantAttributes).length === 0) {
        return res.status(200).json({
            // Changed from 400 to 200
            success: false,
            isValid: false,
            message: "Please select all product options",
            availableStock: 0,
            canPurchase: false,
        });
    }
    // Find variant by attributes
    const variant = stockStrategy_service_1.StockStrategyService.findVariantByAttributes(product, variantAttributes);
    console.log("Variant Search in checkVariantStock:", {
        found: !!variant,
        searchedFor: variantAttributes,
        variant: variant
            ? {
                variantId: variant.variantId,
                stock: variant.stock,
                isActive: variant.isActive,
                attributes: variant.attributes,
            }
            : null,
    });
    if (!variant) {
        return res.json({
            success: true,
            isValid: false,
            message: "Selected combination not available",
            availableStock: 0,
            canPurchase: false,
        });
    }
    if (!variant.isActive) {
        return res.json({
            success: true,
            isValid: false,
            message: "This variant is currently unavailable",
            availableStock: 0,
            canPurchase: false,
        });
    }
    const validation = await variantStock_service_1.VariantStockService.validateVariantStock(productId, variantAttributes, quantity || 1);
    console.log("Stock Validation Result:", validation);
    res.json({
        success: true,
        ...validation,
        stockInfo: {
            stock: variant.stock,
            sku: variant.sku,
            price: variant.price,
            isActive: variant.isActive,
            attributes: variant.attributes,
        },
    });
});
exports.updateVariantStock = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { variants } = req.body;
    const product = await Product_1.default.findById(id);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    if (!product.hasVariants) {
        throw new errorHandler_1.AppError("Product does not have variants", 400);
    }
    // Update stock for each variant
    for (const variantUpdate of variants) {
        const variantIndex = product.variants.findIndex((v) => v.variantId === variantUpdate.variantId);
        if (variantIndex !== -1) {
            product.variants[variantIndex].stock = variantUpdate.stock;
        }
    }
    await product.save();
    res.json({
        success: true,
        message: "Variant stock updated successfully",
        product,
    });
});
// backend/controllers/product.controller.ts - Add export endpoint
exports.exportStockHistory = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { format = "csv", ...filters } = req.query;
    const history = await stockHistory_service_1.StockHistoryService.getProductHistory(id, filters);
    if (format === "csv") {
        const csv = [
            [
                "Date",
                "Time",
                "Action",
                "Previous Stock",
                "Change",
                "New Stock",
                "Reason",
                "Performed By",
            ],
            ...history.history.map((entry) => [
                new Date(entry.createdAt).toLocaleDateString(),
                new Date(entry.createdAt).toLocaleTimeString(),
                entry.actionType,
                entry.previousStock,
                entry.quantity,
                entry.newStock,
                entry.reason || "-",
                entry.performedByName || "System",
            ]),
        ]
            .map((row) => row.join(","))
            .join("\n");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename=stock-history-${id}.csv`);
        res.send(csv);
    }
    else {
        res.json(history);
    }
});
