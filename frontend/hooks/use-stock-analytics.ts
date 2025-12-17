// frontend/hooks/use-stock-analytics.ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useStockAnalytics(includeDeleted = false) {
  return useQuery({
    queryKey: ["stock-analytics", { includeDeleted }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (includeDeleted) {
        params.append("includeDeleted", "true");
      }

      const { data } = await api.get(`/admin/analytics/products?${params}`);
      return data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
    retry: 2,
  });
}

export function useStockReport(filters: any = {}) {
  return useQuery({
    queryKey: ["stock-report", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (
          value !== undefined &&
          value !== null &&
          value !== "" &&
          value !== "all"
        ) {
          params.append(key, String(value));
        }
      });

      const { data } = await api.get(`/admin/analytics/stock-report?${params}`);
      return data;
    },
    staleTime: 3 * 60 * 1000, // 3 minutes
    enabled: true,
  });
}

export function useStockTrends(filters: any = {}) {
  return useQuery({
    queryKey: ["stock-trends", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      const days = filters.dateRange?.replace("d", "") || "30";
      params.append("days", days);

      const { data } = await api.get(`/admin/analytics/stock-trends?${params}`);
      return data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    enabled: true,
  });
}
