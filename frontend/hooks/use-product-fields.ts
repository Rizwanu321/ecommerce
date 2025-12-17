// frontend/hooks/use-product-fields.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ProductFieldSettings } from "@/types/product.types";

interface ProductFieldsResponse {
  success: boolean;
  fields: ProductFieldSettings[];
}

export function useProductFields() {
  return useQuery<ProductFieldsResponse>({
    queryKey: ["product-fields"],
    queryFn: async () => {
      const { data } = await api.get("/settings/product-fields");
      return data;
    },
  });
}

export function useUpdateFieldStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fieldId,
      isEnabled,
    }: {
      fieldId: string;
      isEnabled: boolean;
    }) => {
      const { data } = await api.put(
        `/settings/product-fields/${fieldId}/status`,
        {
          isEnabled,
        }
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    },
  });
}

export function useFieldOptions(fieldId: string) {
  return useQuery({
    queryKey: ["field-options", fieldId],
    queryFn: async () => {
      const { data } = await api.get(
        `/settings/product-fields/${fieldId}/options`
      );
      return data;
    },
    enabled: !!fieldId,
  });
}

export function useAddFieldOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fieldId,
      value,
      label,
      order = 0,
    }: {
      fieldId: string;
      value: string;
      label: string;
      order?: number;
    }) => {
      const { data } = await api.post(
        `/settings/product-fields/${fieldId}/options`,
        {
          value,
          label,
          order,
        }
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["field-options", variables.fieldId],
      });
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    },
  });
}

export function useUpdateFieldOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fieldId,
      optionId,
      value,
      label,
      isActive,
      order,
    }: {
      fieldId: string;
      optionId: string;
      value?: string;
      label?: string;
      isActive?: boolean;
      order?: number;
    }) => {
      const { data } = await api.put(
        `/settings/product-fields/${fieldId}/options/${optionId}`,
        { value, label, isActive, order }
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["field-options", variables.fieldId],
      });
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    },
  });
}

export function useDeleteFieldOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fieldId,
      optionId,
    }: {
      fieldId: string;
      optionId: string;
    }) => {
      const { data } = await api.delete(
        `/settings/product-fields/${fieldId}/options/${optionId}`
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["field-options", variables.fieldId],
      });
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    },
  });
}

export function useInitializeDefaultFields() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/settings/product-fields/initialize");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    },
  });
}
