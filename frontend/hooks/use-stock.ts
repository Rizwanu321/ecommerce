// Enhanced hooks for stock management

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function useStockSummary(includeDeleted = false) {
  return useQuery({
    queryKey: ["stock-summary", { includeDeleted }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (includeDeleted) {
        params.append("includeDeleted", "true");
      }

      const { data } = await api.get(
        `/admin/analytics/stock-summary?${params}`
      );
      return data;
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}

export function useProductsByStockStatus(includeDeleted = false) {
  return useQuery({
    queryKey: ["products-by-stock", { includeDeleted }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (includeDeleted) {
        params.append("includeDeleted", "true");
      }

      const { data } = await api.get(
        `/admin/analytics/products-by-stock?${params}`
      );
      return data;
    },
  });
}

export function useStockAlerts() {
  return useQuery({
    queryKey: ["stock-alerts"],
    queryFn: async () => {
      const { data } = await api.get("/admin/analytics/stock-alerts");
      return data;
    },
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes
  });
}

export function useUpdateProductStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      productId,
      stock,
    }: {
      productId: string;
      stock: number;
    }) => {
      const { data } = await api.put(`/admin/products/${productId}/stock`, {
        stock,
      });
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({
        queryKey: ["product", variables.productId],
      });
      queryClient.invalidateQueries({ queryKey: ["stock-summary"] });
      queryClient.invalidateQueries({ queryKey: ["products-by-stock"] });
      queryClient.invalidateQueries({ queryKey: ["stock-alerts"] });
      toast.success("Stock updated successfully");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to update stock");
    },
  });
}

export function useBulkUpdateStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      updates: Array<{ productId: string; stock: number }>
    ) => {
      const { data } = await api.put("/admin/products/bulk-stock", {
        updates,
      });
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["stock-summary"] });
      queryClient.invalidateQueries({ queryKey: ["products-by-stock"] });
      queryClient.invalidateQueries({ queryKey: ["stock-alerts"] });

      const { results } = data;
      toast.success(
        `Bulk update completed: ${results.updated.length} updated, ${results.failed.length} failed`
      );

      if (results.failed.length > 0) {
        console.warn("Failed updates:", results.failed);
      }
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to bulk update stock"
      );
    },
  });
}
