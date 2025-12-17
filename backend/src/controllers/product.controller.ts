// backend/controllers/product.controller.ts
import { Request, Response } from "express";
import Category from "../models/Category";
import Review from "../models/Review";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { AuthRequest } from "../middleware/auth";
import StoreSettings from "../models/StoreSettings";
import ProductFieldSettings from "../models/ProductFieldSettings";
import { v2 as cloudinary } from "cloudinary";
import { StockService } from "../services/stock.service";
import { VariantStockService } from "../services/variantStock.service";
import { StockConfigurationService } from "../services/stockConfiguration.service";
import Product, { IProductVariant } from "../models/Product";
import { VariantAttributeValidationService } from "../services/variantAttributeValidation.service";
import { StockStrategyService } from "../services/stockStrategy.service";
import { StockHistoryService } from "../services/stockHistory.service";

// Define types for enhanced product responses
interface CategoryInfo {
  _id: string;
  name: string;
  path: string;
}

interface EnhancedProduct {
  _id: string;
  category: any;
  customFields: any[];
  isActive: boolean;
  ratings: number;
  numOfReviews: number;
  reviews: any[];
  createdBy: any;
  createdAt: Date;
  updatedAt: Date;
  __v?: number;
  categoryInfo?: CategoryInfo;
}

// Add new endpoint to get stock configuration
export const getStockConfiguration = asyncHandler(
  async (req: Request, res: Response) => {
    const config = await StockConfigurationService.getStockConfiguration();

    res.json({
      success: true,
      configuration: config,
    });
  }
);

const getAllDescendantCategoryIds = (
  categories: any[],
  targetId: string
): string[] => {
  const descendants: string[] = [targetId]; // Include the target category itself

  // Find the target category in main categories
  const targetCategory = categories.find(
    (cat) => cat._id.toString() === targetId
  );
  if (targetCategory) {
    const subcategoryIds = collectSubcategoryIds(
      targetCategory.subcategories || []
    );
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

const decodeVariantId = (variantId: string): { [key: string]: string } => {
  try {
    const decoded = Buffer.from(variantId, "base64").toString("utf-8");
    const attributes: { [key: string]: string } = {};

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
  } catch (error) {
    console.error("Error decoding variantId:", error);
    return {};
  }
};

// Helper to convert Map to Object
const convertAttributesToObject = (
  attributes: any
): { [key: string]: string } => {
  if (attributes instanceof Map) {
    return Object.fromEntries(attributes);
  }
  if (typeof attributes === "object" && attributes !== null) {
    return attributes;
  }
  return {};
};

// Helper to fix variant attributes
const fixVariantAttributes = (variant: any): any => {
  const attributesObj = convertAttributesToObject(variant.attributes);

  // If attributes are empty but variantId exists, decode them
  if (
    (!attributesObj || Object.keys(attributesObj).length === 0) &&
    variant.variantId
  ) {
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
const findAndCollectDescendants = (
  item: any,
  targetId: string,
  descendants: string[]
): boolean => {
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
const collectSubcategoryIds = (subcategories: any[]): string[] => {
  const ids: string[] = [];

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
const findCategoryById = (categories: any[], targetId: string): any => {
  for (const category of categories) {
    // Check if this is the category we're looking for
    if (category._id.toString() === targetId) {
      return category;
    }

    // Recursively search in subcategories
    if (category.subcategories && category.subcategories.length > 0) {
      const found = findCategoryById(category.subcategories, targetId);
      if (found) return found;
    }

    // Also check in children array (for nested subcategories)
    if (category.children && category.children.length > 0) {
      const found = findCategoryById(category.children, targetId);
      if (found) return found;
    }
  }
  return null;
};

// FIXED: More robust recursive search function
const findCategoryByIdDeep = (item: any, targetId: string): any => {
  // Check if current item matches
  if (item._id && item._id.toString() === targetId) {
    return item;
  }

  // Search in subcategories
  if (item.subcategories && Array.isArray(item.subcategories)) {
    for (const sub of item.subcategories) {
      const result = findCategoryByIdDeep(sub, targetId);
      if (result) return result;
    }
  }

  // Search in children (for nested subcategories)
  if (item.children && Array.isArray(item.children)) {
    for (const child of item.children) {
      const result = findCategoryByIdDeep(child, targetId);
      if (result) return result;
    }
  }

  return null;
};

// FIXED: Updated validateCategoryExists function
const validateCategoryExists = async (categoryId: string) => {
  try {
    // First try direct lookup for main categories
    let categoryExists = await Category.findOne({
      _id: categoryId,
      isDeleted: false, // Only check if not hard-deleted
    });

    if (categoryExists) {
      return categoryExists;
    }

    // If not found as main category, search in all nested subcategories
    const allCategories = await Category.find({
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
  } catch (error) {
    console.error("Error validating category:", error);
    return null;
  }
};

// FIXED: Updated getCategoryInfo function to handle deep nesting
const getCategoryInfo = async (categoryId: string): Promise<CategoryInfo> => {
  try {
    // Get all categories (including inactive ones for lookup)
    const allCategories = await Category.find({
      isDeleted: false, // Only exclude hard-deleted categories
    });

    // First try to find as main category
    const mainCategory = allCategories.find(
      (cat) => cat._id.toString() === categoryId
    );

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
        const path = buildCategoryPathForNested(
          subcategory,
          allCategories,
          categoryId
        );

        return {
          _id: categoryId,
          name: subcategory.name,
          path: path,
        };
      }
    }

    // If category not found, try direct database lookup as fallback
    const categoryFromDb = await Category.findById(categoryId);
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
  } catch (error) {
    console.error("Error getting category info:", error);
    return {
      _id: categoryId,
      name: "Unknown Category",
      path: "Unknown Category",
    };
  }
};

// FIXED: Helper function to build path for deeply nested categories
const buildCategoryPathForNested = (
  subcategory: any,
  allCategories: any[],
  targetId: string
): string => {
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
const findCategoryPathRecursive = (
  item: any,
  targetId: string,
  currentPath: string[]
): string[] => {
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
        if (
          result.length > 0 &&
          result[result.length - 1] !== currentPath[currentPath.length - 1]
        ) {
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
        if (
          result.length > 0 &&
          result[result.length - 1] !== currentPath[currentPath.length - 1]
        ) {
          return result;
        }
      }
    }
  }

  return [];
};

// Helper function to build category path
const buildCategoryPath = (category: any, allCategories: any[]): string => {
  // If it's a main category, return its name
  if (
    allCategories.some((cat) => cat._id.toString() === category._id.toString())
  ) {
    return category.name;
  }

  // If it's a subcategory, find its parent and build path
  for (const mainCat of allCategories) {
    const path = findCategoryPath(
      mainCat,
      category._id.toString(),
      mainCat.name
    );
    if (path) return path;
  }

  return category.name;
};

// Recursive function to find category path
const findCategoryPath = (
  category: any,
  targetId: string,
  currentPath: string
): string | null => {
  // Check direct subcategories
  if (category.subcategories) {
    for (const sub of category.subcategories) {
      if (sub._id.toString() === targetId && sub.isActive && !sub.isDeleted) {
        return `${currentPath} → ${sub.name}`;
      }

      // Check nested subcategories
      if (sub.children && sub.children.length > 0) {
        const deepPath = findCategoryPath(
          sub,
          targetId,
          `${currentPath} → ${sub.name}`
        );
        if (deepPath) return deepPath;
      }
    }
  }
  return null;
};

// Helper function to get field value
const getFieldValue = (product: any, fieldKey: string) => {
  const field = product.customFields?.find((f: any) => f.fieldKey === fieldKey);
  return field?.value;
};

// Add this helper function near other helper functions in product.controller.ts
const getFieldOptionsWithLabels = async (
  fieldKey: string,
  values: string[]
) => {
  const field = await ProductFieldSettings.findOne({
    fieldKey: fieldKey,
    isEnabled: true,
  });

  if (!field || !field.options) return values;

  return values.map((value) => {
    const option = field.options.find(
      (opt: any) => opt.value === value && opt.isActive
    );
    return {
      value,
      label: option?.label || value,
    };
  });
};

// Helper function to determine stock status
const getStockStatus = (
  stockValue: number | null,
  threshold: number,
  stockFieldEnabled: boolean
): string => {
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

const getCanPurchase = (
  stockValue: number | null,
  stockManagementEnabled: boolean,
  stockFieldEnabled: boolean,
  settings: any
): boolean => {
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
const getColorValues = (product: any): string[] | null => {
  const colorField = product.customFields?.find(
    (field: any) => field.fieldKey === "color"
  );
  return colorField ? colorField.value : null;
};

// Helper function to get color options with their color values
const getColorOptionsWithValues = async (colorValues: string[]) => {
  const colorField = await ProductFieldSettings.findOne({
    fieldKey: "color",
    isEnabled: true,
  });

  if (!colorField || !colorField.options) return [];

  return colorValues.map((value) => {
    const option = colorField.options.find(
      (opt: any) => opt.value === value && opt.isActive
    );
    return {
      value,
      label: option?.label || value,
      colorValue: option?.colorValue || "#000000",
    };
  });
};

export const checkProductStock = asyncHandler(
  async (req: Request, res: Response) => {
    const { productId, quantity } = req.body;

    if (!productId || !quantity) {
      throw new AppError("Product ID and quantity are required", 400);
    }

    try {
      const validation = await StockService.validateStockAvailability(
        productId,
        quantity
      );

      res.json({
        success: true,
        isValid: validation.isValid,
        message: validation.message,
        availableStock: validation.availableStock,
        stockManagementEnabled: validation.stockManagementEnabled,
        productHasStock: validation.productHasStock,
      });
    } catch (error: any) {
      throw new AppError(error.message || "Failed to check stock", 500);
    }
  }
);

// Add this endpoint to get stock information for a product
export const getProductStockInfo = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
      const stockInfo = await StockService.getAvailableStock(id);
      const { isEnabled, settings } =
        await StockService.isStockManagementActive();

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
    } catch (error: any) {
      throw new AppError(error.message || "Failed to get stock info", 500);
    }
  }
);

// backend/src/controllers/product.controller.ts - New endpoint
export const toggleVariantStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { variantId, isActive } = req.body;

    const product = await Product.findById(id);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    if (!product.hasVariants) {
      throw new AppError("Product does not have variants", 400);
    }

    const variantIndex = product.variants.findIndex(
      (v) => v.variantId === variantId
    );

    if (variantIndex === -1) {
      throw new AppError("Variant not found", 404);
    }

    // Update variant status
    product.variants[variantIndex].isActive = isActive;
    await product.save();

    // Get updated stock info
    const stockInfo = await StockStrategyService.getProductStockInfo(id);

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
  }
);

// Helper method for variant stock status
const getVariantStockStatus = (stockInfo: any, settings: any): string => {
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

export const bulkUpdateVariantStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { updates } = req.body; // Array of { variantId, isActive }

    const product = await Product.findById(id);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    if (!product.hasVariants) {
      throw new AppError("Product does not have variants", 400);
    }

    // Apply all updates
    for (const update of updates) {
      const variantIndex = product.variants.findIndex(
        (v) => v.variantId === update.variantId
      );

      if (variantIndex !== -1) {
        product.variants[variantIndex].isActive = update.isActive;
      }
    }

    await product.save();

    // Get updated stock info
    const stockInfo = await StockStrategyService.getProductStockInfo(id);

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
  }
);

// getProducts function
export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const resultsPerPage = parseInt(req.query.limit as string) || 12;
  const page = parseInt(req.query.page as string) || 1;
  const includeDeleted = req.query.includeDeleted === "true";

  // Get store settings AND check variant fields
  const storeSettings = await StoreSettings.getSettings();
  const stockField = await ProductFieldSettings.findOne({
    fieldKey: "stock",
    isEnabled: true,
  });

  const variantFields = await ProductFieldSettings.find({
    fieldKey: { $in: ["size", "color", "varient", "weight", "volume"] },
    isEnabled: true,
  });

  const stockManagementEnabled =
    storeSettings?.stockManagement?.isEnabled || false;
  const stockFieldEnabled = !!stockField;
  const hasVariantFields = variantFields.length > 0;

  // Initialize base filter
  const filter: any = {};
  const andConditions: any[] = [];
  const orConditions: any[] = [];

  // Handle soft delete filter
  if (!includeDeleted) {
    filter.isDeleted = { $ne: true };
  }

  // Handle base status filter
  const status = req.query.status as string;
  if (status && status !== "all") {
    switch (status) {
      case "active":
        filter.isActive = true;
        if (!includeDeleted) filter.isDeleted = { $ne: true };
        break;
      case "inactive":
        filter.isActive = false;
        if (!includeDeleted) filter.isDeleted = { $ne: true };
        break;
      case "deleted":
        if (includeDeleted) {
          filter.isDeleted = true;
        }
        break;
      case "outOfStock":
        if (stockFieldEnabled) {
          filter.isActive = true;
          if (!includeDeleted) filter.isDeleted = { $ne: true };
          andConditions.push({
            customFields: {
              $elemMatch: {
                fieldKey: "stock",
                value: 0,
              },
            },
          });
        } else {
          filter._id = { $exists: false };
        }
        break;
      case "lowStock":
        if (stockFieldEnabled) {
          filter.isActive = true;
          if (!includeDeleted) filter.isDeleted = { $ne: true };
          const lowStockThreshold =
            storeSettings?.stockManagement?.lowStockThreshold || 10;
          andConditions.push({
            customFields: {
              $elemMatch: {
                fieldKey: "stock",
                value: { $gt: 0, $lte: lowStockThreshold },
              },
            },
          });
        } else {
          filter._id = { $exists: false };
        }
        break;
      case "noStock":
        filter.isActive = true;
        if (!includeDeleted) filter.isDeleted = { $ne: true };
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
        if (!includeDeleted) filter.isDeleted = { $ne: true };
    }
  } else if (!includeDeleted) {
    filter.isActive = true;
    filter.isDeleted = { $ne: true };
  }

  // Apply out-of-stock behavior
  if (
    stockManagementEnabled &&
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
  if (
    req.query.category &&
    req.query.category !== "" &&
    req.query.category !== "all"
  ) {
    const selectedCategoryId = req.query.category as string;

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

    const allCategories = await Category.find({ isDeleted: false });
    const descendantIds = getAllDescendantCategoryIds(
      allCategories,
      selectedCategoryId
    );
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
  if (req.query.rating && parseInt(req.query.rating as string) > 0) {
    filter.ratings = { $gte: parseInt(req.query.rating as string) };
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
    const priceCondition: any = {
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
    const searchTerm = req.query.search as string;
    const searchRegex = { $regex: searchTerm, $options: "i" };

    orConditions.push(
      { "customFields.value": searchRegex },
      {
        customFields: {
          $elemMatch: {
            fieldKey: "name",
            value: searchRegex,
          },
        },
      },
      {
        customFields: {
          $elemMatch: {
            fieldKey: "brand",
            value: searchRegex,
          },
        },
      },
      {
        customFields: {
          $elemMatch: {
            fieldKey: "shortdescription",
            value: searchRegex,
          },
        },
      }
    );
  }

  // Combine all conditions
  if (andConditions.length > 0) {
    if (filter.$and) {
      filter.$and = [...filter.$and, ...andConditions];
    } else {
      filter.$and = andConditions;
    }
  }

  if (orConditions.length > 0) {
    // If we have both AND and OR conditions, we need to structure it properly
    if (filter.$and) {
      filter.$and.push({ $or: orConditions });
    } else {
      filter.$or = orConditions;
    }
  }

  // Handle sorting
  let sortObj: any = { createdAt: -1 }; // default sort
  const sortBy = req.query.sortBy as string;
  const sortOrder = req.query.sortOrder as string;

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
    const totalProducts = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort(sortObj)
      .limit(resultsPerPage)
      .skip(resultsPerPage * (page - 1))
      .populate("createdBy", "name");

    const processedProducts = await Promise.all(
      products.map(async (product) => {
        const productObj = product.toObject() as any;

        // Fix variant attributes FIRST
        if (productObj.hasVariants && productObj.variants) {
          productObj.variants = productObj.variants.map(fixVariantAttributes);
        }

        // Get comprehensive stock info using StockStrategyService
        const stockInfo = await StockStrategyService.getProductStockInfo(
          product._id.toString()
        );

        const { isEnabled: stockManagementEnabled, settings } =
          await StockService.isStockManagementActive();

        const enhancedProduct = { ...productObj };

        // Check which fields are enabled for THIS product
        const productHasStockField =
          productObj.availableFieldsAtCreation?.some(
            (f: any) => f.fieldKey === "stock"
          ) || false;
        const productHasSkuField =
          productObj.availableFieldsAtCreation?.some(
            (f: any) => f.fieldKey === "sku"
          ) || false;
        const productHasHighlights =
          productObj.availableFieldsAtCreation?.some(
            (f: any) => f.fieldKey === "keyhighlights"
          ) || false;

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
          const activeVariantCount = productObj.variants.filter(
            (v: any) => v.isActive
          ).length;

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
        } else if (stockInfo.isVariantProduct && !productHasStockField) {
          // Variant product WITHOUT stock field - minimal stock info
          enhancedProduct.stockInfo = {
            stockManagementEnabled: false,
            stockFieldEnabled: false,
            hasStock: false,
            isVariantBased: true,
            message: "Stock management not enabled for this product",
            canPurchase: true, // Allow purchase when stock not tracked
          };
        } else if (!stockInfo.isVariantProduct && productHasStockField) {
          // Regular product WITH stock field enabled
          enhancedProduct.stockInfo = {
            stockManagementEnabled,
            stockFieldEnabled: productHasStockField, // Product-specific
            hasStock: stockInfo.totalStock !== null,
            isVariantBased: false,
            value: stockInfo.totalStock,
            availableStock: stockInfo.totalStock,
            status: getStockStatus(
              stockInfo.totalStock,
              settings.lowStockThreshold || 10,
              productHasStockField
            ),
            showStockCount: settings.showStockCount,
            canPurchase: getCanPurchase(
              stockInfo.totalStock,
              stockManagementEnabled,
              productHasStockField,
              settings
            ),
            allowBackorders: settings.allowBackorders,
          };
        } else {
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
        if (
          enhancedProduct.productFieldConfig?.hasKeyHighlights &&
          productObj.keyHighlights &&
          productObj.keyHighlights.length > 0
        ) {
          // Key highlights are already in the product, just ensure they're formatted
          enhancedProduct.keyHighlights = productObj.keyHighlights;
        }

        // Process custom fields to add labels for multiselect/select fields
        if (
          enhancedProduct.customFields &&
          Array.isArray(enhancedProduct.customFields)
        ) {
          enhancedProduct.customFields = await Promise.all(
            enhancedProduct.customFields.map(async (field: any) => {
              const fieldSettings = await ProductFieldSettings.findOne({
                fieldKey: field.fieldKey,
              });

              if (!fieldSettings) return field;

              // Handle color fields specially
              if (
                field.fieldKey === "color" &&
                field.value &&
                field.value.length > 0
              ) {
                const colorOptions = await getColorOptionsWithValues(
                  field.value
                );
                return {
                  ...field,
                  options: colorOptions,
                };
              }

              // Handle other multiselect/select fields
              if (
                (fieldSettings.fieldType === "multiselect" ||
                  fieldSettings.fieldType === "select") &&
                field.value &&
                fieldSettings.options &&
                fieldSettings.options.length > 0
              ) {
                const values = Array.isArray(field.value)
                  ? field.value
                  : [field.value];
                const optionsWithLabels = await getFieldOptionsWithLabels(
                  field.fieldKey,
                  values
                );

                return {
                  ...field,
                  options: optionsWithLabels,
                };
              }

              return field;
            })
          );
        }

        return enhancedProduct;
      })
    );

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
  } catch (error) {
    console.error("Error in getProducts:", error);
    throw new AppError("Failed to fetch products", 500);
  }
});

// Get product by ID with proper category resolution
// Enhanced getProductById function with all features from getProducts
export const getProductById = asyncHandler(
  async (req: Request, res: Response) => {
    const includeDeleted = req.query.includeDeleted === "true";

    const filter: any = { _id: req.params.id };
    if (!includeDeleted) {
      filter.isDeleted = { $ne: true };
    }

    const product = await Product.findOne(filter)
      .populate({
        path: "reviews",
        populate: {
          path: "user",
          select: "name avatar",
        },
      })
      .populate("createdBy", "name");

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    const productObj = product.toObject() as any;

    // FIX VARIANT ATTRIBUTES BEFORE CREATING enhancedProduct
    if (productObj.hasVariants && productObj.variants) {
      productObj.variants = productObj.variants.map(fixVariantAttributes);
    }

    const enhancedProduct = { ...productObj };

    // Check which fields are enabled for THIS product
    const productHasStockField =
      productObj.availableFieldsAtCreation?.some(
        (f: any) => f.fieldKey === "stock"
      ) || false;
    const productHasSkuField =
      productObj.availableFieldsAtCreation?.some(
        (f: any) => f.fieldKey === "sku"
      ) || false;
    const productHasHighlights =
      productObj.availableFieldsAtCreation?.some(
        (f: any) => f.fieldKey === "keyhighlights"
      ) || false;

    // Add product field configuration metadata
    enhancedProduct.productFieldConfig = {
      hasStockField: productHasStockField,
      hasSkuField: productHasSkuField,
      hasKeyHighlights: productHasHighlights,
      fieldsCount: productObj.availableFieldsAtCreation?.length || 0,
      availableFields:
        productObj.availableFieldsAtCreation?.map((f: any) => f.fieldKey) || [],
    };

    // Get comprehensive stock info
    const stockInfo = await StockStrategyService.getProductStockInfo(
      product._id.toString()
    );
    const { isEnabled, settings } =
      await StockService.isStockManagementActive();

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
        variantStockDetails: productObj.variants.map((variant: any) => ({
          variantId: variant.variantId,
          attributes: variant.attributes,
          stock: variant.stock,
          isActive: variant.isActive,
          canPurchase:
            variant.isActive && (variant.stock > 0 || settings.allowBackorders),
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
    } else if (stockInfo.isVariantProduct && !productHasStockField) {
      // Variant product WITHOUT stock field
      enhancedProduct.stockInfo = {
        stockManagementEnabled: false,
        stockFieldEnabled: false,
        hasStock: false,
        isVariantBased: true,
        message: "Stock management not enabled for this product",
        canPurchase: true,
      };
    } else if (!stockInfo.isVariantProduct && productHasStockField) {
      // Regular product WITH stock field enabled
      enhancedProduct.stockInfo = {
        stockManagementEnabled: isEnabled,
        stockFieldEnabled: productHasStockField, // Product-specific
        isVariantBased: false,
        hasStock: stockInfo.totalStock !== null,
        value: stockInfo.totalStock,
        availableStock: stockInfo.totalStock,
        status: getStockStatus(
          stockInfo.totalStock,
          settings.lowStockThreshold || 10,
          productHasStockField
        ),
        showStockCount: settings.showStockCount,
        canPurchase:
          stockInfo.totalStock === null ||
          stockInfo.totalStock > 0 ||
          settings.allowBackorders,
        allowBackorders: settings.allowBackorders,
        lowStockThreshold: settings.lowStockThreshold,
      };
    } else {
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
    if (
      enhancedProduct.productFieldConfig?.hasKeyHighlights &&
      productObj.keyHighlights &&
      productObj.keyHighlights.length > 0
    ) {
      // Key highlights are already in the product, just ensure they're formatted
      enhancedProduct.keyHighlights = productObj.keyHighlights;
    }

    // Process custom fields to add labels for multiselect/select fields (same as getProducts)
    if (
      enhancedProduct.customFields &&
      Array.isArray(enhancedProduct.customFields)
    ) {
      enhancedProduct.customFields = await Promise.all(
        enhancedProduct.customFields.map(async (field: any) => {
          const fieldSettings = await ProductFieldSettings.findOne({
            fieldKey: field.fieldKey,
          });

          if (!fieldSettings) return field;

          // Handle color fields specially
          if (
            field.fieldKey === "color" &&
            field.value &&
            field.value.length > 0
          ) {
            const colorOptions = await getColorOptionsWithValues(field.value);
            return {
              ...field,
              options: colorOptions,
            };
          }

          // Handle other multiselect/select fields
          if (
            (fieldSettings.fieldType === "multiselect" ||
              fieldSettings.fieldType === "select") &&
            field.value &&
            fieldSettings.options &&
            fieldSettings.options.length > 0
          ) {
            const values = Array.isArray(field.value)
              ? field.value
              : [field.value];
            const optionsWithLabels = await getFieldOptionsWithLabels(
              field.fieldKey,
              values
            );

            return {
              ...field,
              options: optionsWithLabels,
            };
          }

          return field;
        })
      );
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
        hasStockTracking:
          stockInfo.isVariantProduct || stockInfo.totalStock !== null,
        stockConfigured: true,
        purchaseAllowed: enhancedProduct.stockInfo.canPurchase,
        isVariantProduct: stockInfo.isVariantProduct,
        hasDisabledVariants:
          stockInfo.isVariantProduct && stockInfo.inactiveVariants
            ? stockInfo.inactiveVariants > 0
            : false,
        lastUpdated: enhancedProduct.updatedAt,
      },
    });
  }
);

// Add this endpoint for checking multiple products at once
export const checkBatchStock = asyncHandler(
  async (req: Request, res: Response) => {
    const { items } = req.body;

    if (!items || !Array.isArray(items)) {
      throw new AppError("Items array is required", 400);
    }

    try {
      const validations = await StockService.validateCartStock(items);

      res.json({
        success: true,
        validations,
      });
    } catch (error: any) {
      throw new AppError(error.message || "Failed to check stock", 500);
    }
  }
);

// Get product statistics
// Helper function to check if a product has stock field
const hasStockField = (product: any): boolean => {
  return product.customFields?.some((field: any) => field.fieldKey === "stock");
};

// Helper function to get stock value from product
const getStockValue = (product: any): number | null => {
  const stockField = product.customFields?.find(
    (field: any) => field.fieldKey === "stock"
  );
  return stockField ? stockField.value ?? 0 : null;
};

const stockUtils = {
  hasStock: (product: any): boolean => {
    return product.customFields?.some((f: any) => f.fieldKey === "stock");
  },

  getStockValue: (product: any): number | null => {
    const stockField = product.customFields?.find(
      (f: any) => f.fieldKey === "stock"
    );
    return stockField
      ? stockField.value !== null && stockField.value !== undefined
        ? Number(stockField.value)
        : 0
      : null;
  },

  getStockStatus: (
    product: any
  ): "no-tracking" | "out-of-stock" | "low-stock" | "in-stock" => {
    const stockValue = stockUtils.getStockValue(product);

    if (stockValue === null) return "no-tracking";
    if (stockValue === 0) return "out-of-stock";
    if (stockValue <= 10) return "low-stock";
    return "in-stock";
  },
};

// Updated getProductStats function
export const getProductStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const includeDeleted = req.query.includeDeleted === "true";

    try {
      // Use StockService to get stock management status
      const { isEnabled, settings } =
        await StockService.isStockManagementActive();

      // Build filter for products
      const filter: any = {};
      if (!includeDeleted) {
        filter.isDeleted = { $ne: true };
      }

      // Get all products matching filter
      const allProducts = await Product.find(filter);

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
          const hasProductStockField =
            StockService.productHasStockField(product);

          if (hasProductStockField) {
            const stockValue = StockService.getProductStock(product);

            if (stockValue !== null) {
              stats.productsWithStock++;

              if (stockValue === 0) {
                stats.outOfStock++;
              } else if (stockValue <= settings.lowStockThreshold) {
                stats.lowStock++;
              }
            } else {
              stats.productsWithoutStock++;
            }
          } else {
            stats.productsWithoutStock++;
            stats.stockNotApplicable++;
          }
        }
      } else {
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
          productsWithStockTracking:
            stats.active + stats.inactive - stats.stockNotApplicable,
          productsNeedingAttention: stats.outOfStock + stats.lowStock,
          stockConfigurationNeeded: stats.stockNotApplicable,
        },
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error in getProductStats:", error);
      throw new AppError("Failed to get product statistics", 500);
    }
  }
);
// NEW: Get product details with only enabled fields
export const getProductDetails = asyncHandler(
  async (req: Request, res: Response) => {
    const includeDeleted = req.query.includeDeleted === "true";

    const filter: any = { _id: req.params.id };
    if (!includeDeleted) {
      filter.isDeleted = { $ne: true };
    }

    const product = await Product.findOne(filter)
      .populate("createdBy", "name email")
      .populate("deletedBy", "name email");

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    // Get enabled fields
    const enabledFields = await ProductFieldSettings.find({
      isEnabled: true,
    }).sort("order fieldName");

    // Filter product fields to only include enabled ones
    const enabledCustomFields = product.customFields.filter((field) =>
      enabledFields.some(
        (enabledField) => enabledField.fieldKey === field.fieldKey
      )
    );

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
  }
);

// Create product
export const createProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      category,
      fields,
      hasVariants,
      variantAttributes,
      variants,
      availableFieldsAtCreation: customFieldsAtCreation,
    } = req.body;

    // Validate category
    const categoryExists = await validateCategoryExists(category);
    if (!categoryExists) {
      throw new AppError("Invalid category selected", 400);
    }

    // Get all fields from settings (not just enabled ones)
    // This is needed because product-specific customization can enable globally disabled fields
    const allFields = await ProductFieldSettings.find({});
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
    const parsedFields =
      typeof fields === "string" ? JSON.parse(fields) : fields || {};

    // IMPORTANT: Use customized field selection from frontend if provided
    // Otherwise fall back to all enabled fields
    let availableFieldsAtCreation;

    if (customFieldsAtCreation) {
      // User customized fields in "Customize Fields" dialog
      const parsedCustomFields =
        typeof customFieldsAtCreation === "string"
          ? JSON.parse(customFieldsAtCreation)
          : customFieldsAtCreation;

      console.log("Using customized field selection:", parsedCustomFields);
      availableFieldsAtCreation = parsedCustomFields;
    } else {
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
    const fieldsToProcess = availableFieldsAtCreation.map((afac: any) => {
      // Find the full field definition from ALL fields (not just enabled)
      // This allows using globally disabled fields for specific products
      const fullField = allFields.find((ef) => ef.fieldKey === afac.fieldKey);
      return (
        fullField || {
          fieldKey: afac.fieldKey,
          fieldName: afac.fieldName,
          fieldType: afac.fieldType,
          isRequired: afac.isRequired,
          isEnabled: false, // May be globally disabled but product-specifically enabled
          options: [],
          validation: {},
        }
      );
    });

    console.log(
      "Fields to process for product:",
      fieldsToProcess.map((f: any) => f.fieldKey)
    );

    const validatedCustomFields = [];

    for (const field of fieldsToProcess) {
      let fieldValue = parsedFields[field.fieldKey];

      // Handle image uploads
      if (field.fieldKey === "images") {
        let images: string[] = [];
        if (req.files && Array.isArray(req.files) && req.files.length > 0) {
          images = req.files.map((file: any) => file.path || file.secure_url);
        }
        if (field.isRequired && images.length === 0) {
          throw new AppError("At least one image is required", 400);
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
        if (field.fieldKey === "stock" && stockEnabled) continue;
        if (field.fieldKey === "sku" && skuEnabled) continue;
        if (field.fieldKey === "price") continue;
        if (field.fieldKey === "compareprice") continue;
      }

      // Check if required field is missing
      if (
        field.isRequired &&
        !fieldValue &&
        fieldValue !== 0 &&
        fieldValue !== false
      ) {
        throw new AppError(`${field.fieldName} is required`, 400);
      }

      // Handle array fields
      if (Array.isArray(fieldValue)) {
        fieldValue = fieldValue.filter(
          (item: any) =>
            item !== null && item !== undefined && String(item).trim() !== ""
        );
      }

      // Determine the default value based on field type
      let finalValue = fieldValue;

      if (
        fieldValue === undefined ||
        fieldValue === null ||
        fieldValue === "" ||
        (Array.isArray(fieldValue) && fieldValue.length === 0)
      ) {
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
    let parsedVariants: IProductVariant[] = [];
    let fixedVariantAttributes: any = [];

    if (hasVariants && hasVariantFields) {
      // Validate variant configuration
      const variantValidation =
        await VariantAttributeValidationService.canUseVariants();
      if (!variantValidation.canUse) {
        throw new AppError(
          `Cannot use variants: ${variantValidation.reason}`,
          400
        );
      }

      // Parse variantAttributes
      fixedVariantAttributes = variantAttributes;
      if (typeof fixedVariantAttributes === "string") {
        try {
          fixedVariantAttributes = JSON.parse(fixedVariantAttributes);
        } catch (e) {
          console.error("Error parsing variantAttributes:", e);
          fixedVariantAttributes = [];
        }
      }

      // Parse and validate variants
      if (variants) {
        parsedVariants =
          typeof variants === "string" ? JSON.parse(variants) : variants;

        if (parsedVariants.length === 0) {
          throw new AppError(
            "At least one variant is required when using variants",
            400
          );
        }

        // Validate and process each variant
        for (const variant of parsedVariants) {
          // Validate SKU ONLY if SKU field is enabled in product's selected fields
          const skuFieldInProduct = availableFieldsAtCreation.some(
            (f: any) => f.fieldKey === "sku"
          );

          if (
            skuFieldInProduct &&
            skuEnabled &&
            (!variant.sku || variant.sku.trim() === "")
          ) {
            throw new AppError(
              "SKU is required for all variants when SKU field is enabled",
              400
            );
          }

          // If SKU not required/enabled, generate a default one
          if (!variant.sku || variant.sku.trim() === "") {
            // Generate default SKU from variant attributes
            const attrValues = Object.values(variant.attributes || {}).join(
              "-"
            );
            variant.sku = `VAR-${attrValues.substring(0, 20)}`.toUpperCase();
          }

          // Ensure stock is set (default to 0 if not provided)
          if (variant.stock === undefined || variant.stock === null) {
            variant.stock = 0;
          }

          // Ensure price exists
          if (variant.price === undefined || variant.price === null) {
            throw new AppError("Price is required for all variants", 400);
          }

          // Ensure comparePrice exists (default to 0)
          if (variant.comparePrice === undefined) {
            variant.comparePrice = 0;
          }

          // Generate variant ID using StockStrategyService
          if (!variant.variantId) {
            variant.variantId = StockStrategyService.generateVariantId(
              variant.attributes
            );
          }

          // Ensure variant is active
          if (variant.isActive === undefined) {
            variant.isActive = true;
          }
        }
      } else {
        throw new AppError(
          "Variants data is required when hasVariants is true",
          400
        );
      }
    }

    // Get stock configuration
    const stockConfig = await StockConfigurationService.getStockConfiguration();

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
    const stockEnabledForProduct = availableFieldsAtCreation.some(
      (f: any) => f.fieldKey === "stock"
    );
    const skuEnabledForProduct = availableFieldsAtCreation.some(
      (f: any) => f.fieldKey === "sku"
    );

    // Create the product
    const product = await Product.create({
      category,
      customFields: validatedCustomFields,
      availableFieldsAtCreation,
      keyHighlights: keyHighlights.length > 0 ? keyHighlights : undefined,
      hasVariants: hasVariants && hasVariantFields,
      variantAttributes:
        hasVariants && hasVariantFields ? fixedVariantAttributes : [],
      variants: parsedVariants,
      requiresStock: stockEnabledForProduct, // Based on product-specific field selection
      requiresSKU: skuEnabledForProduct, // Based on product-specific field selection
      createdBy: req.user!._id,
    });

    // Record initial stock for regular products
    if (!product.hasVariants) {
      const stockField = product.customFields.find(
        (f: any) => f.fieldKey === "stock"
      );

      if (stockField && stockField.value > 0) {
        await StockHistoryService.recordStockChange({
          productId: product._id.toString(),
          actionType: "import",
          previousStock: 0,
          newStock: stockField.value,
          quantity: stockField.value,
          reason: "Initial stock on product creation",
          performedBy: req.user!._id.toString(),
          performedByName: req.user!.name,
          metadata: {
            source: "system",
          },
        });
      }
    } else {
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
        await StockHistoryService.recordBulkVariantStockChange(
          product._id.toString(),
          historyEntries,
          req.user!._id.toString(),
          req.user!.name,
          "Initial stock on product creation"
        );
      }
    }

    // Get the created product with stock info for response
    const stockInfo = await StockStrategyService.getProductStockInfo(
      product._id.toString()
    );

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
  }
);

// Update product
export const updateProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    const {
      category,
      fields,
      hasVariants,
      variantAttributes,
      variants,
      availableFieldsAtCreation: customFieldsAtCreation,
    } = req.body;

    const parsedFields =
      typeof fields === "string" ? JSON.parse(fields) : fields || {};

    // Validate category if provided
    if (category) {
      const categoryExists = await validateCategoryExists(category);
      if (!categoryExists) {
        throw new AppError("Invalid category selected", 400);
      }
    }

    // Get all fields (enabled and disabled) to support product-specific customization
    const allFields = await ProductFieldSettings.find({});
    const enabledFieldsGlobally = allFields.filter((f) => f.isEnabled);

    // IMPORTANT: Use NEW availableFieldsAtCreation from request if provided
    // This allows adding new fields via Customize Fields dialog in edit page
    let availableFieldsForUpdate: any[] = [];

    if (customFieldsAtCreation) {
      // User customized fields in edit page - use the NEW selection
      const parsedCustomFields =
        typeof customFieldsAtCreation === "string"
          ? JSON.parse(customFieldsAtCreation)
          : customFieldsAtCreation;

      console.log(
        "Using NEW customized field selection from edit page:",
        parsedCustomFields.map((f: any) => f.fieldKey)
      );

      // Map to full field definitions
      availableFieldsForUpdate = parsedCustomFields.map((afac: any) => {
        const fullField = allFields.find((f) => f.fieldKey === afac.fieldKey);
        return (
          fullField || {
            fieldKey: afac.fieldKey,
            fieldName: afac.fieldName,
            fieldType: afac.fieldType,
            isRequired: afac.isRequired,
            isEnabled: false,
            options: [],
            validation: {},
          }
        );
      });
    } else if (
      product.availableFieldsAtCreation &&
      product.availableFieldsAtCreation.length > 0
    ) {
      // No new customization - use existing availableFieldsAtCreation
      console.log("Using existing availableFieldsAtCreation");

      availableFieldsForUpdate = product.availableFieldsAtCreation.map(
        (availableField: any) => {
          const fullField = allFields.find(
            (f) => f.fieldKey === availableField.fieldKey
          );
          return (
            fullField || {
              fieldKey: availableField.fieldKey,
              fieldName: availableField.fieldName,
              fieldType: availableField.fieldType,
              isRequired: availableField.isRequired,
              isEnabled: false,
              options: [],
              validation: {},
            }
          );
        }
      );
    } else {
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
      enabledFieldKeys: enabledFields.map((f: any) => f.fieldKey),
    });
    const stockEnabled = enabledFields.some((f) => f.fieldKey === "stock");
    const skuEnabled = enabledFields.some((f) => f.fieldKey === "sku");

    console.log(
      "Fields that will be processed for update:",
      enabledFields.map((f: any) => f.fieldKey)
    );
    console.log(
      "Field values received from frontend:",
      Object.keys(parsedFields)
    );

    const updatedCustomFields = [];

    for (const field of enabledFields) {
      const fieldValue = parsedFields[field.fieldKey];

      console.log(
        `Processing update for field: ${field.fieldKey}, hasValue: ${
          fieldValue !== undefined
        }, value:`,
        fieldValue
      );

      // Handle image uploads
      if (field.fieldKey === "images") {
        let images =
          product.customFields.find((f) => f.fieldKey === "images")?.value ||
          [];

        // Add new uploaded images
        if (req.files && Array.isArray(req.files) && req.files.length > 0) {
          const newImages = req.files.map((file: any) => {
            return file.path || file.secure_url;
          });
          images = [...images, ...newImages];
        }

        // Handle existing images from frontend
        if (fieldValue !== undefined) {
          if (Array.isArray(fieldValue)) {
            images = fieldValue.filter((url: string) => url.trim() !== "");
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
        if (field.fieldKey === "stock" && stockEnabled) continue;
        if (field.fieldKey === "sku" && skuEnabled) continue;
        if (field.fieldKey === "price") continue;
        if (field.fieldKey === "compareprice") continue;
      }

      if (fieldValue !== undefined) {
        let processedValue = fieldValue;

        // Handle text fields with multiple values (arrays)
        if (field.fieldType === "text" && field.allowMultiple) {
          processedValue = Array.isArray(fieldValue)
            ? fieldValue
            : [fieldValue];
          processedValue = processedValue.filter(
            (item: string) => item && item.trim() !== ""
          );
        }

        // Handle multiselect fields
        if (field.fieldType === "multiselect") {
          processedValue = Array.isArray(fieldValue)
            ? fieldValue
            : [fieldValue];
          processedValue = processedValue.filter(
            (item: string) => item && item.trim() !== ""
          );
        }

        // Handle color fields
        if (field.fieldType === "color") {
          processedValue = Array.isArray(fieldValue)
            ? fieldValue
            : [fieldValue];
          processedValue = processedValue.filter(
            (item: string) => item && item.trim() !== ""
          );
        }

        console.log(
          `Adding to updatedCustomFields: ${field.fieldKey} =`,
          processedValue
        );

        updatedCustomFields.push({
          fieldKey: field.fieldKey,
          fieldName: field.fieldName,
          value: processedValue,
          fieldType: field.fieldType,
        });
      } else {
        // Keep existing field value if not provided in update
        const existingField = product.customFields.find(
          (f) => f.fieldKey === field.fieldKey
        );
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

    console.log(
      "Final updatedCustomFields:",
      updatedCustomFields.map((f: any) => ({
        key: f.fieldKey,
        hasValue: !!f.value,
      }))
    );

    // Parse key highlights if provided
    const keyHighlights = req.body.keyHighlights
      ? typeof req.body.keyHighlights === "string"
        ? JSON.parse(req.body.keyHighlights)
        : req.body.keyHighlights
      : undefined;

    let updateData: any = {
      category: category || product.category,
      customFields: updatedCustomFields,
    };

    // Update availableFieldsAtCreation if user provided new customization
    if (customFieldsAtCreation) {
      const parsedCustomFields =
        typeof customFieldsAtCreation === "string"
          ? JSON.parse(customFieldsAtCreation)
          : customFieldsAtCreation;

      console.log(
        "Updating availableFieldsAtCreation in database:",
        parsedCustomFields.map((f: any) => f.fieldKey)
      );
      updateData.availableFieldsAtCreation = parsedCustomFields;
    }
    // Otherwise preserve existing availableFieldsAtCreation (don't overwrite)

    // Update key highlights if provided
    if (keyHighlights !== undefined) {
      updateData.keyHighlights = keyHighlights.length > 0 ? keyHighlights : [];
      console.log(
        "Updating keyHighlights:",
        keyHighlights.length > 0
          ? keyHighlights.map((h: any) => h.key)
          : "cleared"
      );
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
        console.log(
          "✅ Both hasVariants and hasVariantFields are true - processing variants"
        );
        // Parse variants if they're a string
        let parsedVariants =
          typeof variants === "string" ? JSON.parse(variants) : variants || [];

        console.log("Parsed variants count:", parsedVariants.length);

        // Parse variant attributes - handle double-stringified arrays
        let parsedVariantAttributes;
        if (typeof variantAttributes === "string") {
          try {
            parsedVariantAttributes = JSON.parse(variantAttributes);
            // Check if it's double-stringified
            if (
              Array.isArray(parsedVariantAttributes) &&
              parsedVariantAttributes.length > 0 &&
              typeof parsedVariantAttributes[0] === "string"
            ) {
              try {
                parsedVariantAttributes = JSON.parse(
                  parsedVariantAttributes[0]
                );
              } catch (e) {
                // Keep as is
              }
            }
          } catch (e) {
            parsedVariantAttributes = [];
          }
        } else {
          parsedVariantAttributes = variantAttributes || [];
        }

        // Ensure parsedVariantAttributes is an array
        if (!Array.isArray(parsedVariantAttributes)) {
          parsedVariantAttributes = [parsedVariantAttributes];
        }

        // Process each variant to ensure proper structure
        parsedVariants = parsedVariants.map((variant: any) => {
          // Ensure variant has all required fields
          const processedVariant: any = {
            ...variant,
            stock: variant.stock !== undefined ? variant.stock : 0,
            price: variant.price !== undefined ? variant.price : 0,
            comparePrice:
              variant.comparePrice !== undefined ? variant.comparePrice : 0,
            isActive: variant.isActive !== undefined ? variant.isActive : true,
          };

          // Generate variant ID if not present
          if (!processedVariant.variantId && processedVariant.attributes) {
            processedVariant.variantId = StockStrategyService.generateVariantId(
              processedVariant.attributes
            );
          }

          // Check if SKU is enabled for THIS product (not just globally)
          const skuFieldInProduct = customFieldsAtCreation
            ? JSON.parse(
                typeof customFieldsAtCreation === "string"
                  ? customFieldsAtCreation
                  : JSON.stringify(customFieldsAtCreation)
              ).some((f: any) => f.fieldKey === "sku")
            : product.availableFieldsAtCreation?.some(
                (f: any) => f.fieldKey === "sku"
              );

          // Validate SKU ONLY if it's enabled for this product
          if (skuFieldInProduct && skuEnabled && !processedVariant.sku) {
            throw new AppError(
              "SKU is required for all variants when SKU field is enabled",
              400
            );
          }

          // If SKU not required/enabled for this product, generate a default one
          if (!processedVariant.sku || processedVariant.sku.trim() === "") {
            const attrValues = Object.values(
              processedVariant.attributes || {}
            ).join("-");
            processedVariant.sku = `VAR-${attrValues.substring(
              0,
              20
            )}`.toUpperCase();
          }

          return processedVariant;
        });

        // Check if Stock and SKU are enabled for THIS product
        const stockEnabledForProduct = availableFieldsForUpdate.some(
          (f: any) => f.fieldKey === "stock"
        );
        const skuEnabledForProduct = availableFieldsForUpdate.some(
          (f: any) => f.fieldKey === "sku"
        );

        updateData.variantAttributes = parsedVariantAttributes;
        updateData.variants = parsedVariants;
        updateData.requiresStock = stockEnabledForProduct; // Based on product-specific field selection
        updateData.requiresSKU = skuEnabledForProduct; // Based on product-specific field selection

        console.log("✅ Variants being saved to updateData:", {
          variantAttributesCount: parsedVariantAttributes.length,
          variantsCount: parsedVariants.length,
          variantAttributes: parsedVariantAttributes,
        });
      } else {
        // If disabling variants, clear variant data
        console.log(
          "⚠️ Clearing variants - hasVariants:",
          hasVariants,
          "hasVariantFields:",
          hasVariantFields
        );
        // Check product-specific field selection
        const stockEnabledForProduct = availableFieldsForUpdate.some(
          (f: any) => f.fieldKey === "stock"
        );
        const skuEnabledForProduct = availableFieldsForUpdate.some(
          (f: any) => f.fieldKey === "sku"
        );

        updateData.variants = [];
        updateData.variantAttributes = [];
        updateData.requiresStock = stockEnabledForProduct; // Product-specific
        updateData.requiresSKU = skuEnabledForProduct; // Product-specific
      }
    } else {
      console.log("⚠️ hasVariants is undefined - not updating variant data");
    }

    // Update the product
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedProduct) {
      throw new AppError("Failed to update product", 500);
    }

    // Get stock info for response
    const stockInfo = await StockStrategyService.getProductStockInfo(
      updatedProduct._id.toString()
    );

    // Fix variant attributes before returning
    const productResponse = updatedProduct.toObject() as any;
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
  }
);

// Get products by category
export const getProductsByCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const { categoryId } = req.params;
    const resultsPerPage = parseInt(req.query.limit as string) || 12;
    const page = parseInt(req.query.page as string) || 1;

    const category = await validateCategoryExists(categoryId);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const filter = { category: categoryId, isActive: true };
    const totalProducts = await Product.countDocuments(filter);

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .limit(resultsPerPage)
      .skip(resultsPerPage * (page - 1));

    // Process products with category info
    const processedProducts = await Promise.all(
      products.map(async (product) => {
        const productObj = product.toObject();
        const categoryInfo = await getCategoryInfo(categoryId);
        return {
          ...productObj,
          categoryInfo,
        };
      })
    );

    res.json({
      success: true,
      products: processedProducts,
      category,
      totalProducts,
      resultsPerPage,
      currentPage: page,
      totalPages: Math.ceil(totalProducts / resultsPerPage),
    });
  }
);

// Delete product (soft delete)
export const deleteProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const product = await Product.findById(req.params.id);

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    if (product.isDeleted) {
      throw new AppError("Product is already deleted", 400);
    }

    // Soft delete: mark as deleted and inactive
    product.isDeleted = true;
    product.isActive = false;
    product.deletedAt = new Date();
    product.deletedBy = req.user!._id;

    await product.save();

    res.json({
      success: true,
      message: "Product soft deleted successfully",
    });
  }
);

// NEW: Restore soft deleted product
export const restoreProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const product = await Product.findById(req.params.id);

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    if (!product.isDeleted) {
      throw new AppError("Product is not deleted", 400);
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
  }
);

// NEW: Permanent delete product
export const permanentDeleteProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const product = await Product.findById(req.params.id);

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    // Release any stock reservations for this product
    const { isEnabled } = await StockService.isStockManagementActive();
    if (isEnabled) {
      // Note: In production, you'd want to check all active orders
      // and cart items before deleting to ensure no active reservations
      console.log(
        `Deleting product ${req.params.id} - check for active reservations`
      );
    }

    // Delete associated images from Cloudinary
    const images =
      product.customFields?.find((field) => field.fieldKey === "images")
        ?.value || [];

    if (images && images.length > 0) {
      try {
        for (const imageUrl of images) {
          const publicId = imageUrl.split("/").slice(-1)[0].split(".")[0];
          if (publicId) {
            await cloudinary.uploader.destroy(`ecommerce/products/${publicId}`);
          }
        }
      } catch (error) {
        console.error("Error deleting images from Cloudinary:", error);
      }
    }

    // Delete associated reviews
    await Review.deleteMany({ product: product._id });

    // Hard delete the product
    await Product.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Product permanently deleted successfully",
    });
  }
);

// Create product review
export const createProductReview = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { rating, comment } = req.body;
    const productId = req.params.id;

    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    const existingReview = await Review.findOne({
      product: productId,
      user: req.user!._id,
    });

    if (existingReview) {
      throw new AppError("You have already reviewed this product", 400);
    }

    const review = await Review.create({
      product: productId,
      user: req.user!._id,
      name: req.user!.name,
      rating,
      comment,
    });

    const reviews = await Review.find({ product: productId });
    const avgRating =
      reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;

    product.ratings = avgRating;
    product.numOfReviews = reviews.length;
    product.reviews.push(review._id);

    await product.save();

    res.status(201).json({
      success: true,
      review,
    });
  }
);

// Get product reviews
export const getProductReviews = asyncHandler(
  async (req: Request, res: Response) => {
    const reviews = await Review.find({ product: req.params.id })
      .populate("user", "name avatar")
      .sort("-createdAt");

    res.json({
      success: true,
      reviews,
    });
  }
);

// Utility function to get stock display for frontend
export const getProductStockDisplay = (
  product: any,
  isStockFieldEnabled: boolean
) => {
  if (!isStockFieldEnabled) {
    return {
      display: "N/A",
      variant: "outline" as const,
      tooltip: "Stock field is not enabled",
    };
  }

  const stockValue = getStockValue(product);

  if (stockValue === null) {
    return {
      display: "N/A",
      variant: "outline" as const,
      tooltip: "Product doesn't have stock information",
    };
  }

  return {
    display: stockValue.toString(),
    variant:
      stockValue > 10
        ? ("default" as const)
        : stockValue > 0
        ? ("secondary" as const)
        : ("destructive" as const),
    tooltip:
      stockValue === 0
        ? "Out of stock"
        : stockValue <= 10
        ? "Low stock"
        : "In stock",
  };
};

// Enhanced aggregation query for better stock statistics
export const getAdvancedProductStats = asyncHandler(
  async (req: Request, res: Response) => {
    try {
      const includeDeleted = req.query.includeDeleted === "true";

      // Check if stock field is enabled
      const stockField = await ProductFieldSettings.findOne({
        fieldKey: "stock",
        isEnabled: true,
      });

      const matchStage = includeDeleted ? {} : { isDeleted: { $ne: true } };

      // Use aggregation for more efficient stock calculations
      const stockAggregation = await Product.aggregate([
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
              percentageWithStock:
                stats.total > 0
                  ? Math.round((stats.productsWithStock / stats.total) * 100)
                  : 0,
            }
          : null,
      });
    } catch (error) {
      console.error("Error getting advanced product stats:", error);
      throw new AppError("Failed to get advanced product statistics", 500);
    }
  }
);

export const getBrands = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    try {
      // Get all products to extract unique brands
      const products = await Product.find({
        isActive: true,
        isDeleted: false,
      });

      const brandsSet = new Set<string>();

      products.forEach((product) => {
        const brandField = product.customFields.find(
          (field) => field.fieldKey === "brand"
        );
        if (brandField?.value && brandField.value.trim() !== "") {
          brandsSet.add(brandField.value);
        }
      });

      const brands = Array.from(brandsSet).sort();

      res.json({
        success: true,
        brands,
      });
    } catch (error) {
      console.error("Error fetching brands:", error);
      res.json({
        success: true,
        brands: [],
      });
    }
  }
);

// Add endpoint to get products with real-time stock info
export const getProductsWithRealtimeStock = asyncHandler(
  async (req: Request, res: Response) => {
    const productIds = req.body.productIds;

    if (!productIds || !Array.isArray(productIds)) {
      throw new AppError("Product IDs array is required", 400);
    }

    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true,
      isDeleted: { $ne: true },
    });

    const productsWithStock = await Promise.all(
      products.map(async (product) => {
        const stockInfo = await StockService.getAvailableStock(
          product._id.toString()
        );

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
      })
    );

    res.json({
      success: true,
      products: productsWithStock,
    });
  }
);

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
export const getProductStockHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const {
      variantId,
      startDate,
      endDate,
      actionType,
      page = 1,
      limit = 50,
    } = req.query;

    const product = await Product.findById(id);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    const options: any = {
      page: parseInt(page as string),
      limit: parseInt(limit as string),
    };

    if (variantId) options.variantId = variantId as string;
    if (startDate) options.startDate = new Date(startDate as string);
    if (endDate) options.endDate = new Date(endDate as string);
    if (actionType) options.actionType = actionType as string;

    const history = await StockHistoryService.getProductHistory(id, options);
    const summary = await StockHistoryService.getStockMovementSummary(id);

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
  }
);

// Update the existing updateProductStock to record history
export const updateProductStock = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { stock, adjustmentType, reason, notes } = req.body;

    if (stock === undefined || stock === null) {
      throw new AppError("Stock value is required", 400);
    }

    const product = await Product.findById(id);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    // Get current stock value
    const currentStockField = product.customFields.find(
      (f: any) => f.fieldKey === "stock"
    );
    const currentStock = currentStockField?.value || 0;

    // Calculate new stock
    let newStock = stock;
    let quantity = stock;

    if (adjustmentType === "increment") {
      newStock = currentStock + stock;
      quantity = stock;
    } else if (adjustmentType === "decrement") {
      newStock = Math.max(0, currentStock - stock);
      quantity = -stock;
    } else {
      quantity = newStock - currentStock;
    }

    // Update stock in product
    const customFields = product.customFields.map((field: any) => {
      if (field.fieldKey === "stock") {
        return {
          ...field.toObject(),
          value: newStock,
        };
      }
      return field.toObject();
    });

    await Product.findByIdAndUpdate(id, { customFields });

    // Record stock history
    await StockHistoryService.recordStockChange({
      productId: id,
      actionType: adjustmentType === "set" ? "set" : "adjustment",
      previousStock: currentStock,
      newStock,
      quantity,
      reason,
      notes,
      performedBy: req.user!._id.toString(),
      performedByName: req.user!.name,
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
  }
);

// Update bulkUpdateVariantStock to record history
export const bulkUpdateVariantStock = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { updates, reason, notes } = req.body;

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

    const historyUpdates = [];
    const results = {
      updated: [] as string[],
      failed: [] as { variantId: string; reason: string }[],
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
      await StockHistoryService.recordBulkVariantStockChange(
        id,
        historyUpdates,
        req.user!._id.toString(),
        req.user!.name,
        reason || "Bulk stock update"
      );
    }

    res.json({
      success: true,
      message: `Updated ${results.updated.length} variant(s)`,
      results,
    });
  }
);

export const getProductStockSummary = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    const stockInfo = await StockStrategyService.getProductStockInfo(id);
    const { isEnabled, settings } =
      await StockService.isStockManagementActive();

    let summary: any = {
      productId: id,
      productName: getFieldValue(product, "name"),
      stockManagementEnabled: isEnabled,
      stockType: stockInfo.isVariantProduct ? "variant" : "regular",
    };

    if (stockInfo.isVariantProduct) {
      // Get detailed variant stock info
      const variantStockInfo = await VariantStockService.getAllVariantStock(id);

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
    } else {
      summary = {
        ...summary,
        stock: stockInfo.totalStock,
        status: getStockStatus(
          stockInfo.totalStock,
          settings.lowStockThreshold,
          settings.stockFieldEnabled
        ),
        canPurchase: getCanPurchase(
          stockInfo.totalStock,
          isEnabled,
          settings.stockFieldEnabled,
          settings
        ),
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
  }
);

export const getProductVariants = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) throw new AppError("Product not found", 404);

    res.json({
      success: true,
      hasVariants: product.hasVariants,
      variantAttributes: product.variantAttributes,
      variants: product.variants,
    });
  }
);

export const updateProductVariants = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { variants, variantAttributes } = req.body;

    const product = await Product.findById(id);
    if (!product) throw new AppError("Product not found", 404);

    // Enable variants if not already enabled
    product.hasVariants = true;
    product.variantAttributes = variantAttributes;

    // Update or create variants
    for (const variantData of variants) {
      await VariantStockService.upsertVariant(id, variantData);
    }

    const updatedProduct = await Product.findById(id);
    res.json({
      success: true,
      product: updatedProduct,
    });
  }
);

export const checkVariantStock = asyncHandler(
  async (req: Request, res: Response) => {
    const { productId, variantAttributes, quantity } = req.body;

    console.log("Check Variant Stock Request:", {
      productId,
      variantAttributes,
      quantity,
      hasAttributes:
        !!variantAttributes && Object.keys(variantAttributes || {}).length > 0,
    });

    if (!productId) {
      throw new AppError("Product ID is required", 400);
    }

    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    // ✅ FIX: If product doesn't have variants, return regular stock
    if (!product.hasVariants) {
      const validation = await StockService.validateStockAvailability(
        productId,
        quantity || 1
      );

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
    const variant = StockStrategyService.findVariantByAttributes(
      product,
      variantAttributes
    );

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

    const validation = await VariantStockService.validateVariantStock(
      productId,
      variantAttributes,
      quantity || 1
    );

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
  }
);

export const updateVariantStock = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { variants } = req.body;

    const product = await Product.findById(id);
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    if (!product.hasVariants) {
      throw new AppError("Product does not have variants", 400);
    }

    // Update stock for each variant
    for (const variantUpdate of variants) {
      const variantIndex = product.variants.findIndex(
        (v) => v.variantId === variantUpdate.variantId
      );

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
  }
);

// backend/controllers/product.controller.ts - Add export endpoint
export const exportStockHistory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { format = "csv", ...filters } = req.query;

    const history = await StockHistoryService.getProductHistory(id, filters);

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
        ...history.history.map((entry: any) => [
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
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=stock-history-${id}.csv`
      );
      res.send(csv);
    } else {
      res.json(history);
    }
  }
);
