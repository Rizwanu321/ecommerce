// frontend/hooks/use-variant-attributes.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useVariantAttributes() {
  return useQuery({
    queryKey: ["variant-attributes"],
    queryFn: async () => {
      // Get product fields and filter for variant-related fields
      const { data } = await api.get("/settings/product-fields");

      // Filter variant fields - INCLUDE ALL (both enabled and disabled)
      // This allows product-specific customization to use globally disabled fields
      const variantFields =
        data.fields?.filter(
          (field: any) =>
            ["size", "color", "varient", "weight", "volume"].includes(field.fieldKey)
        ) || [];

      // Transform to match expected format
      return variantFields.map((field: any) => ({
        _id: field._id,
        attributeKey: field.fieldKey,
        attributeName: field.fieldName,
        options: field.options || [],
        isEnabled: field.isEnabled, // Keep this for reference
        order: field.order || 0,
      }));
    },
  });
}
