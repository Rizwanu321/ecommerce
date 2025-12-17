// frontend/hooks/use-stock-configuration.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface StockConfiguration {
  stockManagementEnabled: boolean;
  stockFieldEnabled: boolean;
  skuFieldEnabled: boolean;
  hasVariantFields: boolean;
  requiresStockForVariants: boolean;
  requiresSKUForVariants: boolean;
  variantFieldsEnabled: {
    size: boolean;
    color: boolean;
    variant: boolean;
  };
  storeSettings: {
    lowStockThreshold: number;
    allowBackorders: boolean;
    showStockCount: boolean;
  };
}

export function useStockConfiguration() {
  return useQuery<StockConfiguration>({
    queryKey: ["stock-configuration"],
    queryFn: async () => {
      const { data } = await api.get("/products/configuration/stock");
      return data.configuration;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
