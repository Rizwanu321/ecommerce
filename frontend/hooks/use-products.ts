// frontend/hooks/use-products.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface ProductFilters {
  search?: string;
  category?: string;
  status?: string;
  includeDeleted?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export function useProducts(filters: ProductFilters = {}) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: async () => {
      const params = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          params.append(key, String(value));
        }
      });

      const { data } = await api.get(`/products?${params}`);
      return data;
    },
  });
}

export function useProduct(id: string, includeDeleted = false) {
  return useQuery({
    queryKey: ["product", id, { includeDeleted }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (includeDeleted) {
        params.append("includeDeleted", "true");
      }

      const { data } = await api.get(`/products/${id}?${params}`);
      return data.product;
    },
    enabled: !!id,
  });
}

export function useProductStats(includeDeleted = false) {
  return useQuery({
    queryKey: ["product-stats", { includeDeleted }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (includeDeleted) {
        params.append("includeDeleted", "true");
      }

      // Use the new analytics endpoint
      const { data } = await api.get(`/admin/analytics/products?${params}`);
      return data;
    },
    retry: 2,
    retryDelay: 1000,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      const { data } = await api.post("/products", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 60000, // 60 seconds
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-stats"] });
      toast.success("Product created successfully");
    },
    onError: (error: any) => {
      console.error("Product creation failed:", error);
      toast.error(error.response?.data?.message || "Failed to create product");
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: FormData }) => {
      const response = await api.put(`/products/${id}`, data, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 60000, // 60 seconds
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["product-stats"] });
      toast.success("Product updated successfully");
    },
    onError: (error: any) => {
      console.error("Product update failed:", error);
      toast.error(error.response?.data?.message || "Failed to update product");
    },
  });
}

// Soft delete product
export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete(`/products/${id}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-stats"] });
      toast.success("Product moved to trash");
    },
    onError: (error: any) => {
      console.error("Failed to delete product:", error);
      toast.error(error.response?.data?.message || "Failed to delete product");
    },
  });
}

// Restore soft deleted product
export function useRestoreProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.put(`/products/${id}/restore`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-stats"] });
      toast.success("Product restored successfully");
    },
    onError: (error: any) => {
      console.error("Failed to restore product:", error);
      toast.error(error.response?.data?.message || "Failed to restore product");
    },
  });
}

// Permanent delete product
export function usePermanentDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete(`/products/${id}/permanent`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-stats"] });
      toast.success("Product permanently deleted");
    },
    onError: (error: any) => {
      console.error("Failed to permanently delete product:", error);
      toast.error(
        error.response?.data?.message || "Failed to permanently delete product"
      );
    },
  });
}

export function useProductFields() {
  return useQuery({
    queryKey: ["product-fields"],
    queryFn: async () => {
      const { data } = await api.get("/settings/product-fields");
      return data;
    },
  });
}
