"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteHighlightOption = exports.updateHighlightOption = exports.addHighlightOption = exports.deleteHighlightKey = exports.updateHighlightKey = exports.addHighlightKey = exports.upsertCategoryHighlights = exports.getAllCategoryHighlights = exports.getCategoryHighlights = void 0;
const errorHandler_1 = require("../middleware/errorHandler");
const CategoryHighlights_1 = __importDefault(require("../models/CategoryHighlights"));
const Category_1 = __importDefault(require("../models/Category"));
// Get highlight configuration for a category
exports.getCategoryHighlights = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId } = req.params;
    const highlights = await CategoryHighlights_1.default.findOne({
        category: categoryId,
        isActive: true,
    });
    res.json({
        success: true,
        highlights: highlights || null,
    });
});
// Get all category highlights (for settings page)
exports.getAllCategoryHighlights = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const highlights = await CategoryHighlights_1.default.find({})
        .populate("category", "name")
        .sort({ categoryName: 1 });
    res.json({
        success: true,
        highlights,
    });
});
// Create or update category highlights
exports.upsertCategoryHighlights = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId, categoryName, highlightKeys } = req.body;
    // Validate category exists (including subcategories)
    const category = await findCategoryById(categoryId);
    if (!category) {
        throw new errorHandler_1.AppError("Category not found", 404);
    }
    // Check if highlights config already exists
    let highlights = await CategoryHighlights_1.default.findOne({ category: categoryId });
    if (highlights) {
        // Update existing
        highlights.categoryName = categoryName || category.name;
        highlights.highlightKeys = highlightKeys;
        highlights.isActive = true;
        await highlights.save();
    }
    else {
        // Create new
        highlights = await CategoryHighlights_1.default.create({
            category: categoryId,
            categoryName: categoryName || category.name,
            highlightKeys,
            isActive: true,
        });
    }
    res.json({
        success: true,
        message: "Category highlights updated successfully",
        highlights,
    });
});
// Helper function to find category (including subcategories)
const findCategoryById = async (categoryId) => {
    // First, try to find as main category
    let category = await Category_1.default.findById(categoryId);
    if (category) {
        return category;
    }
    // If not found, search in subcategories
    const allCategories = await Category_1.default.find({ isDeleted: false });
    for (const mainCat of allCategories) {
        // Check subcategories
        if (mainCat.subcategories && mainCat.subcategories.length > 0) {
            const found = mainCat.subcategories.find((sub) => sub._id && sub._id.toString() === categoryId);
            if (found) {
                return found;
            }
            // Check nested subcategories (children)
            for (const sub of mainCat.subcategories) {
                if (sub.children && sub.children.length > 0) {
                    const nestedFound = sub.children.find((child) => child._id && child._id.toString() === categoryId);
                    if (nestedFound) {
                        return nestedFound;
                    }
                }
            }
        }
    }
    return null;
};
// Add highlight key to category
exports.addHighlightKey = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId } = req.params;
    const { key, label, fieldType, options, allowCustomValue, isRequired } = req.body;
    let highlights = await CategoryHighlights_1.default.findOne({ category: categoryId });
    if (!highlights) {
        // Create new highlights config for category
        const category = await findCategoryById(categoryId);
        if (!category) {
            throw new errorHandler_1.AppError("Category not found", 404);
        }
        highlights = await CategoryHighlights_1.default.create({
            category: categoryId,
            categoryName: category.name,
            highlightKeys: [],
            isActive: true,
        });
    }
    // Check if key already exists
    const existingKey = highlights.highlightKeys.find((hk) => hk.key === key);
    if (existingKey) {
        throw new errorHandler_1.AppError("Highlight key already exists for this category", 400);
    }
    // Add new key
    highlights.highlightKeys.push({
        key,
        label,
        fieldType: fieldType || "select",
        options: options || [],
        allowCustomValue: allowCustomValue || false,
        isRequired: isRequired || false,
        order: highlights.highlightKeys.length,
        isActive: true,
    });
    await highlights.save();
    res.json({
        success: true,
        message: "Highlight key added successfully",
        highlights,
    });
});
// Update highlight key
exports.updateHighlightKey = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId, keyId } = req.params;
    const updateData = req.body;
    const highlights = await CategoryHighlights_1.default.findOne({ category: categoryId });
    if (!highlights) {
        throw new errorHandler_1.AppError("Category highlights not found", 404);
    }
    const keyIndex = highlights.highlightKeys.findIndex((hk) => hk._id.toString() === keyId);
    if (keyIndex === -1) {
        throw new errorHandler_1.AppError("Highlight key not found", 404);
    }
    // Update the key
    Object.assign(highlights.highlightKeys[keyIndex], updateData);
    await highlights.save();
    res.json({
        success: true,
        message: "Highlight key updated successfully",
        highlights,
    });
});
// Delete highlight key
exports.deleteHighlightKey = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId, keyId } = req.params;
    const highlights = await CategoryHighlights_1.default.findOne({ category: categoryId });
    if (!highlights) {
        throw new errorHandler_1.AppError("Category highlights not found", 404);
    }
    highlights.highlightKeys = highlights.highlightKeys.filter((hk) => hk._id.toString() !== keyId);
    await highlights.save();
    res.json({
        success: true,
        message: "Highlight key deleted successfully",
        highlights,
    });
});
// Add option to highlight key
exports.addHighlightOption = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId, keyId } = req.params;
    const { value, label } = req.body;
    const highlights = await CategoryHighlights_1.default.findOne({ category: categoryId });
    if (!highlights) {
        throw new errorHandler_1.AppError("Category highlights not found", 404);
    }
    const key = highlights.highlightKeys.find((hk) => hk._id.toString() === keyId);
    if (!key) {
        throw new errorHandler_1.AppError("Highlight key not found", 404);
    }
    // Check if option already exists
    const existingOption = key.options.find((opt) => opt.value === value);
    if (existingOption) {
        throw new errorHandler_1.AppError("Option already exists", 400);
    }
    key.options.push({
        value,
        label,
        order: key.options.length,
        isActive: true,
    });
    await highlights.save();
    res.json({
        success: true,
        message: "Option added successfully",
        highlights,
    });
});
// Update option
exports.updateHighlightOption = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId, keyId, optionId } = req.params;
    const updateData = req.body;
    const highlights = await CategoryHighlights_1.default.findOne({ category: categoryId });
    if (!highlights) {
        throw new errorHandler_1.AppError("Category highlights not found", 404);
    }
    const key = highlights.highlightKeys.find((hk) => hk._id.toString() === keyId);
    if (!key) {
        throw new errorHandler_1.AppError("Highlight key not found", 404);
    }
    const optionIndex = key.options.findIndex((opt) => opt._id.toString() === optionId);
    if (optionIndex === -1) {
        throw new errorHandler_1.AppError("Option not found", 404);
    }
    Object.assign(key.options[optionIndex], updateData);
    await highlights.save();
    res.json({
        success: true,
        message: "Option updated successfully",
        highlights,
    });
});
// Delete option
exports.deleteHighlightOption = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { categoryId, keyId, optionId } = req.params;
    const highlights = await CategoryHighlights_1.default.findOne({ category: categoryId });
    if (!highlights) {
        throw new errorHandler_1.AppError("Category highlights not found", 404);
    }
    const key = highlights.highlightKeys.find((hk) => hk._id.toString() === keyId);
    if (!key) {
        throw new errorHandler_1.AppError("Highlight key not found", 404);
    }
    key.options = key.options.filter((opt) => opt._id.toString() !== optionId);
    await highlights.save();
    res.json({
        success: true,
        message: "Option deleted successfully",
        highlights,
    });
});
