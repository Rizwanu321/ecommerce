// frontend/lib/product-schema.ts
import { z } from "zod";
import { ProductFieldSettings } from "@/types/product.types";

export function createProductSchema(fields: ProductFieldSettings[]) {
  const schemaFields: Record<string, z.ZodTypeAny> = {
    category: z.string().min(1, "Please select a category"),
  };

  fields
    .filter((field) => field.fieldKey !== "images" && field.isEnabled)
    .forEach((field) => {
      const fieldKey = field.fieldKey;

      switch (field.fieldType) {
        case "number":
          if (field.isRequired) {
            schemaFields[fieldKey] = z.coerce
              .number()
              .min(field.validation?.min ?? 0);
          } else {
            schemaFields[fieldKey] = z.coerce
              .number()
              .min(field.validation?.min ?? 0)
              .optional();
          }
          break;

        case "text":
        case "textarea":
          if (field.isRequired) {
            schemaFields[fieldKey] = z
              .string()
              .min(1, `${field.fieldName} is required`)
              .max(
                field.validation?.maxLength ??
                  (field.fieldType === "text" ? 500 : 5000)
              );
          } else {
            schemaFields[fieldKey] = z
              .string()
              .max(
                field.validation?.maxLength ??
                  (field.fieldType === "text" ? 500 : 5000)
              )
              .optional();
          }
          break;

        case "select":
        case "date":
          if (field.isRequired) {
            schemaFields[fieldKey] = z
              .string()
              .min(1, `${field.fieldName} is required`);
          } else {
            schemaFields[fieldKey] = z.string().optional();
          }
          break;

        case "multiselect":
        case "color":
          if (field.isRequired) {
            schemaFields[fieldKey] = z
              .array(z.string())
              .min(
                1,
                `Please select at least one ${field.fieldName.toLowerCase()}`
              );
          } else {
            schemaFields[fieldKey] = z.array(z.string()).optional();
          }
          break;

        case "boolean":
          schemaFields[fieldKey] = z.boolean().optional();
          break;

        default:
          if (field.isRequired) {
            schemaFields[fieldKey] = z.any();
          } else {
            schemaFields[fieldKey] = z.any().optional();
          }
      }
    });

  return z.object(schemaFields);
}

export function createProductDefaultValues(
  fields: ProductFieldSettings[]
): Record<string, any> {
  const defaults: Record<string, any> = {
    category: "",
  };

  fields
    .filter((field) => field.fieldKey !== "images" && field.isEnabled)
    .forEach((field) => {
      switch (field.fieldType) {
        case "number":
          defaults[field.fieldKey] = 0;
          break;
        case "multiselect":
        case "color":
          defaults[field.fieldKey] = [];
          break;
        case "boolean":
          defaults[field.fieldKey] = false;
          break;
        default:
          defaults[field.fieldKey] = "";
      }
    });

  return defaults;
}
