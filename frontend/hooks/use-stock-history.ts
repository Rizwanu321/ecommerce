// frontend/hooks/use-stock-history.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface StockHistoryEntry {
  _id: string;
  productId: string;
  variantId?: string;
  actionType: string;
  previousStock: number;
  newStock: number;
  quantity: number;
  reason?: string;
  notes?: string;
  performedBy: any;
  performedByName?: string;
  createdAt: string;
  variantAttributes?: Record<string, string>;
}

export interface StockHistoryResponse {
  success: boolean;
  product: {
    id: string;
    name: string;
    hasVariants: boolean;
  };
  history: StockHistoryEntry[];
  pagination: {
    total: number;
    pages: number;
    currentPage: number;
    limit: number;
  };
  summary: Array<{
    _id: string;
    totalQuantity: number;
    count: number;
  }>;
}

export function useStockHistory(productId?: string, options?: any) {
  return useQuery<StockHistoryResponse>({
    queryKey: ["stock-history", productId, options],
    queryFn: async () => {
      if (!productId) return null as any;

      const params = new URLSearchParams();
      if (options?.variantId) params.append("variantId", options.variantId);
      if (options?.startDate) params.append("startDate", options.startDate);
      if (options?.endDate) params.append("endDate", options.endDate);
      if (options?.actionType) params.append("actionType", options.actionType);
      if (options?.page) params.append("page", options.page.toString());
      if (options?.limit) params.append("limit", options.limit.toString());

      const { data } = await api.get(
        `/products/${productId}/stock-history?${params}`
      );
      return data;
    },
    enabled: !!productId,
  });
}

export function useExportStockHistory() {
  return useMutation({
    mutationFn: async ({ productId, filters }: any) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, String(value));
      });

      const { data } = await api.get(
        `/products/${productId}/stock-history/export?${params}`,
        { responseType: "blob" }
      );

      // Create download link
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `stock-history-${productId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    },
    onSuccess: () => {
      toast.success("Stock history exported successfully");
    },
    onError: () => {
      toast.error("Failed to export stock history");
    },
  });
}
