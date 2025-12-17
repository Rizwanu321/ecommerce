// frontend/hooks/use-category-highlights.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface HighlightOption {
  _id: string;
  value: string;
  label: string;
  order: number;
  isActive: boolean;
}

export interface HighlightKey {
  _id: string;
  key: string;
  label: string;
  fieldType: "select" | "multiselect" | "text";
  options: HighlightOption[];
  allowCustomValue: boolean;
  isRequired: boolean;
  order: number;
  isActive: boolean;
}

export interface CategoryHighlights {
  _id: string;
  category: string;
  categoryName: string;
  highlightKeys: HighlightKey[];
  isActive: boolean;
}

// Get highlights for a specific category
export function useCategoryHighlights(categoryId?: string) {
  return useQuery<{ success: boolean; highlights: CategoryHighlights | null }>({
    queryKey: ["category-highlights", categoryId],
    queryFn: async () => {
      if (!categoryId) return { success: true, highlights: null };
      const { data } = await api.get(`/highlights/category/${categoryId}`);
      return data;
    },
    enabled: !!categoryId,
  });
}

// Get all category highlights (admin)
export function useAllCategoryHighlights() {
  return useQuery<{ success: boolean; highlights: CategoryHighlights[] }>({
    queryKey: ["all-category-highlights"],
    queryFn: async () => {
      const { data } = await api.get("/highlights");
      return data;
    },
  });
}

// Create or update category highlights
export function useUpsertCategoryHighlights() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      categoryId: string;
      categoryName: string;
      highlightKeys: Partial<HighlightKey>[];
    }) => {
      const { data } = await api.post("/highlights", payload);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["category-highlights", variables.categoryId],
      });
      queryClient.invalidateQueries({ queryKey: ["all-category-highlights"] });
    },
  });
}

// Add highlight key to category
export function useAddHighlightKey() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      categoryId: string;
      key: string;
      label: string;
      fieldType: string;
      options?: Partial<HighlightOption>[];
      allowCustomValue?: boolean;
      isRequired?: boolean;
    }) => {
      const { categoryId, ...keyData } = payload;
      const { data } = await api.post(`/highlights/${categoryId}/keys`, keyData);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["category-highlights", variables.categoryId],
      });
      queryClient.invalidateQueries({ queryKey: ["all-category-highlights"] });
    },
  });
}

// Update highlight key
export function useUpdateHighlightKey() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      categoryId: string;
      keyId: string;
      updateData: Partial<HighlightKey>;
    }) => {
      const { categoryId, keyId, updateData } = payload;
      const { data } = await api.put(
        `/highlights/${categoryId}/keys/${keyId}`,
        updateData
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["category-highlights", variables.categoryId],
      });
      queryClient.invalidateQueries({ queryKey: ["all-category-highlights"] });
    },
  });
}

// Delete highlight key
export function useDeleteHighlightKey() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { categoryId: string; keyId: string }) => {
      const { categoryId, keyId } = payload;
      const { data } = await api.delete(`/highlights/${categoryId}/keys/${keyId}`);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["category-highlights", variables.categoryId],
      });
      queryClient.invalidateQueries({ queryKey: ["all-category-highlights"] });
    },
  });
}

// Add option to highlight key
export function useAddHighlightOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      categoryId: string;
      keyId: string;
      value: string;
      label: string;
    }) => {
      const { categoryId, keyId, value, label } = payload;
      const { data } = await api.post(
        `/highlights/${categoryId}/keys/${keyId}/options`,
        { value, label }
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["category-highlights", variables.categoryId],
      });
    },
  });
}

// Update option
export function useUpdateHighlightOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      categoryId: string;
      keyId: string;
      optionId: string;
      updateData: Partial<HighlightOption>;
    }) => {
      const { categoryId, keyId, optionId, updateData } = payload;
      const { data } = await api.put(
        `/highlights/${categoryId}/keys/${keyId}/options/${optionId}`,
        updateData
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["category-highlights", variables.categoryId],
      });
    },
  });
}

// Delete option
export function useDeleteHighlightOption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      categoryId: string;
      keyId: string;
      optionId: string;
    }) => {
      const { categoryId, keyId, optionId } = payload;
      const { data } = await api.delete(
        `/highlights/${categoryId}/keys/${keyId}/options/${optionId}`
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["category-highlights", variables.categoryId],
      });
    },
  });
}

