// backend/services/variantAttributeValidation.service.ts
import ProductFieldSettings from "../models/ProductFieldSettings";
import { AppError } from "../middleware/errorHandler";

export class VariantAttributeValidationService {
  /**
   * Get enabled variant-related fields from Product Field Settings
   */
  static async getEnabledVariantFields(): Promise<{
    size: boolean;
    color: boolean;
    varient: boolean;
    weight: boolean;
    volume: boolean;
    sku: boolean;
    stock: boolean;
  }> {
    const variantFieldKeys = ["size", "color", "varient", "weight", "volume", "sku", "stock"];
    const fields = await ProductFieldSettings.find({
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
  static async getAvailableVariantOptions(): Promise<any[]> {
    const enabledFields = await this.getEnabledVariantFields();

    const variantFields = [];

    if (enabledFields.size) {
      const sizeField = await ProductFieldSettings.findOne({
        fieldKey: "size",
      });
      if (sizeField) variantFields.push(sizeField);
    }

    if (enabledFields.color) {
      const colorField = await ProductFieldSettings.findOne({
        fieldKey: "color",
      });
      if (colorField) variantFields.push(colorField);
    }

    if (enabledFields.varient) {
      const varientField = await ProductFieldSettings.findOne({
        fieldKey: "varient",
      });
      if (varientField) variantFields.push(varientField);
    }

    if (enabledFields.weight) {
      const weightField = await ProductFieldSettings.findOne({
        fieldKey: "weight",
      });
      if (weightField) variantFields.push(weightField);
    }

    if (enabledFields.volume) {
      const volumeField = await ProductFieldSettings.findOne({
        fieldKey: "volume",
      });
      if (volumeField) variantFields.push(volumeField);
    }

    return variantFields;
  }

  /**
   * Validate if variant attributes can be used
   */
  static async canUseVariants(): Promise<{
    canUse: boolean;
    reason?: string;
    missingFields: string[];
  }> {
    const enabledFields = await this.getEnabledVariantFields();
    const missingFields: string[] = [];

    const hasVariantFields =
      enabledFields.size || enabledFields.color || enabledFields.varient || 
      enabledFields.weight || enabledFields.volume;

    if (!hasVariantFields) {
      missingFields.push("size", "color", "varient", "weight", "volume");
      return {
        canUse: false,
        reason:
          "Enable at least one variant field (Size, Color, Variant, Weight, or Volume) in Product Field Settings to use variants",
        missingFields,
      };
    }

    return {
      canUse: true,
      missingFields: [],
    };
  }
}
