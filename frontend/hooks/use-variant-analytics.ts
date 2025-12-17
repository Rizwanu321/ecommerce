// frontend/hooks/use-variant-analytics.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useVariantAnalytics() {
  return useQuery({
    queryKey: ["variant-analytics"],
    queryFn: async () => {
      const { data } = await api.get("/admin/analytics/variants");
      return data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });
}
