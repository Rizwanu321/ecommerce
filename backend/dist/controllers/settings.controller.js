"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeDefaultFields = exports.deleteFieldOption = exports.updateFieldOption = exports.addFieldOption = exports.getFieldOptions = exports.updateFieldStatus = exports.getProductFields = void 0;
const ProductFieldSettings_1 = __importDefault(require("../models/ProductFieldSettings"));
const errorHandler_1 = require("../middleware/errorHandler");
// Get all product fields
exports.getProductFields = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const fields = await ProductFieldSettings_1.default.find().sort("order fieldName");
    res.json({
        success: true,
        fields,
    });
});
// Update field status (enable/disable)
exports.updateFieldStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fieldId } = req.params;
    const { isEnabled } = req.body;
    const field = await ProductFieldSettings_1.default.findByIdAndUpdate(fieldId, { isEnabled }, { new: true, runValidators: true });
    if (!field) {
        throw new errorHandler_1.AppError("Field not found", 404);
    }
    res.json({
        success: true,
        field,
    });
});
// Get field options
exports.getFieldOptions = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fieldId } = req.params;
    const field = await ProductFieldSettings_1.default.findById(fieldId);
    if (!field) {
        throw new errorHandler_1.AppError("Field not found", 404);
    }
    res.json({
        success: true,
        field,
        options: field.options
            .filter((opt) => opt.isActive)
            .sort((a, b) => a.order - b.order),
    });
});
// Add field option
exports.addFieldOption = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fieldId } = req.params;
    const { value, label, order = 0, colorValue } = req.body; // Add colorValue
    const field = await ProductFieldSettings_1.default.findById(fieldId);
    if (!field) {
        throw new errorHandler_1.AppError("Field not found", 404);
    }
    // Check if option already exists
    const existingOption = field.options.find((opt) => opt.value === value);
    if (existingOption) {
        throw new errorHandler_1.AppError("Option value already exists", 400);
    }
    // Create option object with colorValue if it's a color field
    const newOption = {
        value,
        label,
        isActive: true,
        order,
    };
    if (field.fieldType === "color" && colorValue) {
        newOption.colorValue = colorValue;
    }
    field.options.push(newOption);
    await field.save();
    res.json({
        success: true,
        field,
    });
});
// Update the updateFieldOption function
exports.updateFieldOption = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fieldId, optionId } = req.params;
    const { value, label, isActive, order, colorValue } = req.body; // Add colorValue
    const field = await ProductFieldSettings_1.default.findById(fieldId);
    if (!field) {
        throw new errorHandler_1.AppError("Field not found", 404);
    }
    const optionIndex = field.options.findIndex((opt) => opt._id.toString() === optionId);
    if (optionIndex === -1) {
        throw new errorHandler_1.AppError("Option not found", 404);
    }
    // Update option
    if (value !== undefined)
        field.options[optionIndex].value = value;
    if (label !== undefined)
        field.options[optionIndex].label = label;
    if (isActive !== undefined)
        field.options[optionIndex].isActive = isActive;
    if (order !== undefined)
        field.options[optionIndex].order = order;
    // Update colorValue for color fields
    if (field.fieldType === "color" && colorValue !== undefined) {
        field.options[optionIndex].colorValue = colorValue;
    }
    await field.save();
    res.json({
        success: true,
        field,
    });
});
// Delete field option
exports.deleteFieldOption = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { fieldId, optionId } = req.params;
    const field = await ProductFieldSettings_1.default.findById(fieldId);
    if (!field) {
        throw new errorHandler_1.AppError("Field not found", 404);
    }
    // Soft delete by setting isActive to false
    const optionIndex = field.options.findIndex((opt) => opt._id.toString() === optionId);
    if (optionIndex === -1) {
        throw new errorHandler_1.AppError("Option not found", 404);
    }
    field.options[optionIndex].isActive = false;
    await field.save();
    res.json({
        success: true,
        message: "Option deleted successfully",
    });
});
// controllers/settings.controller.ts
exports.initializeDefaultFields = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const defaultFields = [
        // Core fields
        {
            fieldKey: "name",
            fieldName: "Product Name",
            fieldType: "text",
            isRequired: true,
            isEnabled: true,
            allowMultiple: false,
            order: 0,
            validation: {
                maxLength: 200,
            },
            placeholder: "Enter product name",
        },
        {
            fieldKey: "price",
            fieldName: "Price",
            fieldType: "number",
            isRequired: true,
            isEnabled: true,
            allowMultiple: false,
            order: 2,
            validation: {
                min: 0,
            },
            placeholder: "0.00",
        },
        {
            fieldKey: "images",
            fieldName: "Product Images",
            fieldType: "images",
            isRequired: true,
            isEnabled: true,
            allowMultiple: true,
            order: 3,
            validation: {
                min: 1,
                max: 5,
            },
        },
        {
            fieldKey: "stock",
            fieldName: "Stock Quantity",
            fieldType: "number",
            isRequired: false,
            isEnabled: true,
            allowMultiple: false,
            order: 4,
            validation: {
                min: 0,
            },
            placeholder: "0",
        },
        // Description fields
        {
            fieldKey: "shortdescription",
            fieldName: "Short Description",
            fieldType: "textarea",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 5, // Fixed: was 1
            placeholder: "Brief product description",
            validation: {
                maxLength: 500,
            },
        },
        {
            fieldKey: "fulldescription",
            fieldName: "Full Description",
            fieldType: "textarea",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 6, // Fixed: was 2
            placeholder: "Detailed product description",
        },
        // Identification fields
        {
            fieldKey: "brand",
            fieldName: "Brand / Manufacturer",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 7, // Fixed: was 3
            placeholder: "Enter brand name",
        },
        {
            fieldKey: "sku",
            fieldName: "SKU (Stock Keeping Unit)",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 8, // Fixed: was 7
            placeholder: "Enter SKU",
        },
        {
            fieldKey: "barcode",
            fieldName: "Barcode / UPC / EAN / ISBN",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 9, // Fixed: was 8
            placeholder: "Enter barcode",
        },
        {
            fieldKey: "modelnumber",
            fieldName: "Product Model Number",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 10, // Fixed: was 9
            placeholder: "Enter model number",
        },
        // Pricing fields
        {
            fieldKey: "compareprice",
            fieldName: "Sale Price / Discount Price",
            fieldType: "number",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 11, // Fixed: was 10
            validation: {
                min: 0,
            },
            placeholder: "0.00",
        },
        // Attribute fields
        {
            fieldKey: "size",
            fieldName: "Size",
            fieldType: "multiselect",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            options: [],
            order: 12, // Fixed: was 11
        },
        {
            fieldKey: "varient",
            fieldName: "varient",
            fieldType: "multiselect",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            options: [],
            order: 32, // Fixed: was 11
        },
        {
            fieldKey: "color",
            fieldName: "Color",
            fieldType: "color",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            options: [
                // Pre-populate with some common colors
                {
                    value: "red",
                    label: "Red",
                    colorValue: "#FF0000",
                    isActive: true,
                    order: 0,
                },
                {
                    value: "blue",
                    label: "Blue",
                    colorValue: "#0000FF",
                    isActive: true,
                    order: 1,
                },
                {
                    value: "green",
                    label: "Green",
                    colorValue: "#008000",
                    isActive: true,
                    order: 2,
                },
                {
                    value: "black",
                    label: "Black",
                    colorValue: "#000000",
                    isActive: true,
                    order: 3,
                },
                {
                    value: "white",
                    label: "White",
                    colorValue: "#FFFFFF",
                    isActive: true,
                    order: 4,
                },
            ],
            order: 13, // Fixed: was 12
        },
        // Weight variant field (for variant-based weight selection)
        {
            fieldKey: "weight",
            fieldName: "Weight",
            fieldType: "multiselect",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            options: [
                { value: "50g", label: "50 grams", isActive: true, order: 0 },
                { value: "100g", label: "100 grams", isActive: true, order: 1 },
                { value: "250g", label: "250 grams", isActive: true, order: 2 },
                { value: "500g", label: "500 grams", isActive: true, order: 3 },
                { value: "1kg", label: "1 Kilogram", isActive: true, order: 4 },
                { value: "2kg", label: "2 Kilograms", isActive: true, order: 5 },
                { value: "5kg", label: "5 Kilograms", isActive: true, order: 6 },
                { value: "1lb", label: "1 Pound", isActive: true, order: 7 },
                { value: "2lb", label: "2 Pounds", isActive: true, order: 8 },
                { value: "5lb", label: "5 Pounds", isActive: true, order: 9 },
            ],
            order: 13.5, // Between color (13) and material (14)
            placeholder: "Select weight",
            helpText: "Choose the weight variation for this product",
        },
        // Volume variant field (for variant-based volume selection)
        {
            fieldKey: "volume",
            fieldName: "Volume",
            fieldType: "multiselect",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            options: [
                { value: "50ml", label: "50 ml", isActive: true, order: 0 },
                { value: "100ml", label: "100 ml", isActive: true, order: 1 },
                { value: "250ml", label: "250 ml", isActive: true, order: 2 },
                { value: "500ml", label: "500 ml", isActive: true, order: 3 },
                { value: "750ml", label: "750 ml", isActive: true, order: 4 },
                { value: "1l", label: "1 Liter", isActive: true, order: 5 },
                { value: "2l", label: "2 Liters", isActive: true, order: 6 },
                { value: "5l", label: "5 Liters", isActive: true, order: 7 },
                { value: "8oz", label: "8 oz", isActive: true, order: 8 },
                { value: "16oz", label: "16 oz", isActive: true, order: 9 },
                { value: "32oz", label: "32 oz", isActive: true, order: 10 },
            ],
            order: 13.6, // Between weight (13.5) and material (14)
            placeholder: "Select volume",
            helpText: "Choose the volume variation for this product",
        },
        {
            fieldKey: "material",
            fieldName: "Material / Fabric",
            fieldType: "multiselect",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            options: [],
            order: 14, // Fixed: was 13
        },
        {
            fieldKey: "style",
            fieldName: "Style / Model",
            fieldType: "select",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            options: [],
            order: 15, // Fixed: was 14
        },
        {
            fieldKey: "features",
            fieldName: "Product Features",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            order: 16, // Fixed: was 4
            options: [],
        },
        {
            fieldKey: "tags",
            fieldName: "Product Tags",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            order: 17, // Fixed: was 5
            options: [],
        },
        {
            fieldKey: "producttype",
            fieldName: "Product Type",
            fieldType: "select",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 18, // Fixed: was 6
            options: [],
        },
        // Dimension fields
        {
            fieldKey: "productweight",
            fieldName: "Product Weight (for dimensions)",
            fieldType: "number",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 19, // Fixed: was 15
            placeholder: "0",
        },
        {
            fieldKey: "dimensions",
            fieldName: "Dimensions (L × W × H)",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 20, // Fixed: was 16
            placeholder: "0 × 0 × 0",
        },
        {
            fieldKey: "shippingweight",
            fieldName: "Shipping Weight",
            fieldType: "number",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 21, // Fixed: was 17
            placeholder: "0",
        },
        {
            fieldKey: "shippingdimensions",
            fieldName: "Shipping Dimensions",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 22, // Fixed: was 18
            placeholder: "0 × 0 × 0",
        },
        // Shipping fields
        {
            fieldKey: "shippingclass",
            fieldName: "Shipping Class",
            fieldType: "select",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            options: [],
            order: 23, // Fixed: was 19
        },
        {
            fieldKey: "freeShipping",
            fieldName: "Free Shipping Eligible",
            fieldType: "boolean",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 24, // Fixed: was 20
        },
        {
            fieldKey: "deliverytime",
            fieldName: "Delivery Time Estimate",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 25, // Fixed: was 21
            placeholder: "2-5 business days",
        },
        // Policy fields
        {
            fieldKey: "warranty",
            fieldName: "Warranty Period",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 26, // Fixed: was 22
            placeholder: "1 year warranty",
        },
        {
            fieldKey: "guarantee",
            fieldName: "Guarantee Information",
            fieldType: "textarea",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 27, // Fixed: was 23
            placeholder: "Enter guarantee details",
        },
        {
            fieldKey: "returnpolicy",
            fieldName: "Return Policy",
            fieldType: "textarea",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 28, // Fixed: was 24
            placeholder: "Enter return policy",
        },
        // Compliance fields
        {
            fieldKey: "certifications",
            fieldName: "Certifications",
            fieldType: "multiselect",
            isRequired: false,
            isEnabled: false,
            allowMultiple: true,
            options: [],
            order: 29, // Fixed: was 25
        },
        {
            fieldKey: "hscode",
            fieldName: "HS Code",
            fieldType: "text",
            isRequired: false,
            isEnabled: false,
            allowMultiple: false,
            order: 30, // Fixed: was 26
            placeholder: "Enter HS code",
        },
    ];
    // Check and create fields that don't exist
    for (const fieldData of defaultFields) {
        await ProductFieldSettings_1.default.findOneAndUpdate({ fieldKey: fieldData.fieldKey }, fieldData, { upsert: true, new: true });
    }
    const fields = await ProductFieldSettings_1.default.find().sort("order");
    res.json({
        success: true,
        message: "Default fields initialized successfully",
        fields,
        count: fields.length,
    });
});
