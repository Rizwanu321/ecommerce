// frontend/hooks/use-store-settings.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

// Get store settings
export function useStoreSettings() {
  return useQuery({
    queryKey: ["store-settings"],
    queryFn: async () => {
      const { data } = await api.get("/settings/store");
      return data.settings;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Get public store settings (for frontend display)
export function usePublicStoreSettings() {
  return useQuery({
    queryKey: ["public-store-settings"],
    queryFn: async () => {
      const { data } = await api.get("/settings/store/public");
      return data.settings;
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
}

// Update general settings
export function useUpdateGeneralSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/general", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-store-settings"] });
      toast.success("General settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to update settings");
    },
  });
}

export function useUpdateCurrencySettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/currency", data);
      return response.data;
    },
    onSuccess: (data) => {
      // Immediately update the cache with the new data
      queryClient.setQueryData(["store-settings"], (oldData: any) => ({
        ...oldData,
        ...data.settings,
      }));

      // Then invalidate to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-store-settings"] });

      toast.success("Currency settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update currency settings"
      );
    },
  });
}

export function useUpdateTaxSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/tax", data);
      return response.data;
    },
    onSuccess: (data) => {
      // Immediately update the cache with the new data
      queryClient.setQueryData(["store-settings"], (oldData: any) => ({
        ...oldData,
        ...data.settings,
      }));

      // Then invalidate to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-store-settings"] });

      toast.success("Tax settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update tax settings"
      );
    },
  });
}
// Update stock settings
export function useUpdateStockSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/stock", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-store-settings"] });
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-stats"] });
      toast.success("Stock management settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update stock settings"
      );
    },
  });
}

// Update order settings
export function useUpdateOrderSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/orders", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Order settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update order settings"
      );
    },
  });
}

// Update shipping settings
export function useUpdateShippingSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/shipping", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Shipping settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update shipping settings"
      );
    },
  });
}

// Update email settings
export function useUpdateEmailSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/email", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Email settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update email settings"
      );
    },
  });
}

// Update security settings
export function useUpdateSecuritySettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/security", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Security settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update security settings"
      );
    },
  });
}

// Update display settings
export function useUpdateDisplaySettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/display", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Display settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update display settings"
      );
    },
  });
}

// Update system settings
export function useUpdateSystemSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put("/settings/store/system", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("System settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to update system settings"
      );
    },
  });
}

// Get currencies
export function useCurrencies() {
  return useQuery({
    queryKey: ["currencies"],
    queryFn: async () => {
      const { data } = await api.get("/settings/store/currencies");
      return data.currencies;
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

// Get timezones
export function useTimezones() {
  return useQuery({
    queryKey: ["timezones"],
    queryFn: async () => {
      const { data } = await api.get("/settings/store/timezones");
      return data.timezones;
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

// Initialize store settings
export function useInitializeStoreSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/settings/store/initialize");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Store settings initialized successfully");
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || "Failed to initialize settings"
      );
    },
  });
}
