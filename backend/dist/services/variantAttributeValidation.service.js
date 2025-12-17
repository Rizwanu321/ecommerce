"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VariantAttributeValidationService = void 0;
// backend/services/variantAttributeValidation.service.ts
const ProductFieldSettings_1 = __importDefault(require("../models/ProductFieldSettings"));
class VariantAttributeValidationService {
    /**
     * Get enabled variant-related fields from Product Field Settings
     */
    static async getEnabledVariantFields() {
        const variantFieldKeys = ["size", "color", "varient", "weight", "volume", "sku", "stock"];
        const fields = await ProductFieldSettings_1.default.find({
            fieldKey: { $in: variantFieldKeys },
            isEnabled: true,
        });
        return {
            size: fields.some((f) => f.fieldKey === "size"),
            color: fields.some((f) => f.fieldKey === "color"),
            varient: fields.some((f) => f.fieldKey === "varient"),
            weight: fields.some((f) => f.fieldKey === "weight"),
            volume: fields.some((f) => f.fieldKey === "volume"),
            sku: fields.some((f) => f.fieldKey === "sku"),
            stock: fields.some((f) => f.fieldKey === "stock"),
        };
    }
    /**
     * Get available variant options from product fields
     */
    static async getAvailableVariantOptions() {
        const enabledFields = await this.getEnabledVariantFields();
        const variantFields = [];
        if (enabledFields.size) {
            const sizeField = await ProductFieldSettings_1.default.findOne({
                fieldKey: "size",
            });
            if (sizeField)
                variantFields.push(sizeField);
        }
        if (enabledFields.color) {
            const colorField = await ProductFieldSettings_1.default.findOne({
                fieldKey: "color",
            });
            if (colorField)
                variantFields.push(colorField);
        }
        if (enabledFields.varient) {
            const varientField = await ProductFieldSettings_1.default.findOne({
                fieldKey: "varient",
            });
            if (varientField)
                variantFields.push(varientField);
        }
        if (enabledFields.weight) {
            const weightField = await ProductFieldSettings_1.default.findOne({
                fieldKey: "weight",
            });
            if (weightField)
                variantFields.push(weightField);
        }
        if (enabledFields.volume) {
            const volumeField = await ProductFieldSettings_1.default.findOne({
                fieldKey: "volume",
            });
            if (volumeField)
                variantFields.push(volumeField);
        }
        return variantFields;
    }
    /**
     * Validate if variant attributes can be used
     */
    static async canUseVariants() {
        const enabledFields = await this.getEnabledVariantFields();
        const missingFields = [];
        const hasVariantFields = enabledFields.size || enabledFields.color || enabledFields.varient ||
            enabledFields.weight || enabledFields.volume;
        if (!hasVariantFields) {
            missingFields.push("size", "color", "varient", "weight", "volume");
            return {
                canUse: false,
                reason: "Enable at least one variant field (Size, Color, Variant, Weight, or Volume) in Product Field Settings to use variants",
                missingFields,
            };
        }
        return {
            canUse: true,
            missingFields: [],
        };
    }
}
exports.VariantAttributeValidationService = VariantAttributeValidationService;
