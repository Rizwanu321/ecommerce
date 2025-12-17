// frontend/hooks/use-variant-configuration.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface VariantConfiguration {
  canUseVariants: boolean;
  reason?: string;
  enabledFields: {
    size: boolean;
    color: boolean;
    varient: boolean;
    weight: boolean;
    volume: boolean;
  };
  fieldDetails: Array<{
    fieldKey: string;
    fieldName: string;
    isEnabled: boolean;
    optionsCount: number;
  }>;
}

export function useVariantConfiguration() {
  return useQuery<VariantConfiguration>({
    queryKey: ["variant-configuration"],
    queryFn: async () => {
      const { data } = await api.get("/settings/product-fields");

      const variantFields =
        data.fields?.filter((field: any) =>
          ["size", "color", "varient", "weight", "volume"].includes(field.fieldKey)
        ) || [];

      const enabledFields = {
        size: variantFields.some(
          (f: any) => f.fieldKey === "size" && f.isEnabled
        ),
        color: variantFields.some(
          (f: any) => f.fieldKey === "color" && f.isEnabled
        ),
        varient: variantFields.some(
          (f: any) => f.fieldKey === "varient" && f.isEnabled
        ),
        weight: variantFields.some(
          (f: any) => f.fieldKey === "weight" && f.isEnabled
        ),
        volume: variantFields.some(
          (f: any) => f.fieldKey === "volume" && f.isEnabled
        ),
      };

      const canUseVariants =
        enabledFields.size || enabledFields.color || enabledFields.varient || 
        enabledFields.weight || enabledFields.volume;

      return {
        canUseVariants,
        reason: canUseVariants
          ? undefined
          : "Enable at least one variant field (Size, Color, Variant, Weight, or Volume) in Product Fields",
        enabledFields,
        fieldDetails: variantFields.map((field: any) => ({
          fieldKey: field.fieldKey,
          fieldName: field.fieldName,
          isEnabled: field.isEnabled,
          optionsCount:
            field.options?.filter((opt: any) => opt.isActive).length || 0,
        })),
      };
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}
