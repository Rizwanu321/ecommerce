"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Upload, X } from "lucide-react";
import { api } from "@/lib/api";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { categorySchema, CategoryFormSchema } from "@/schemas/category.schema";
import { NestedSubcategory } from "./nested-subcategory";

interface AddCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddCategoryDialog({
  open,
  onOpenChange,
}: AddCategoryDialogProps) {
  const queryClient = useQueryClient();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [subcategoryImages, setSubcategoryImages] = useState<{
    [key: string]: { file: File; preview: string };
  }>({});
  const [subcategoryImagePreviews, setSubcategoryImagePreviews] = useState<{
    [key: string]: string;
  }>({});

  const form = useForm<CategoryFormSchema>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      description: "",
      subcategories: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CategoryFormSchema) => {
      const formData = new FormData();
      formData.append("name", data.name);
      if (data.description) formData.append("description", data.description);
      if (imageFile) formData.append("image", imageFile);

      // Process subcategories with images
      const processedSubcategories = data.subcategories
        ? await processSubcategoriesWithImages(data.subcategories)
        : [];

      if (processedSubcategories.length > 0) {
        formData.append(
          "subcategories",
          JSON.stringify(processedSubcategories)
        );
      }

      // Add subcategory images
      Object.entries(subcategoryImages).forEach(([path, { file }]) => {
        formData.append(`subcategory_images[${path}]`, file);
      });

      const response = await api.post("/categories", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    },
    onMutate: () => {
      toast.loading("Creating category...");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success("Category created successfully");
      handleClose();
    },
    onError: (error: any) => {
      toast.dismiss();
      toast.error(error.response?.data?.message || "Failed to create category");
    },
  });

  const processSubcategoriesWithImages = async (subcategories: any[]) => {
    // This would process the subcategories and prepare them for backend
    // For now, just return as is - the backend will handle the nested structure
    return subcategories;
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubcategoryImageChange = (
    index: number,
    file: File | null,
    path: string
  ) => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSubcategoryImages((prev) => ({
          ...prev,
          [path]: { file, preview: reader.result as string },
        }));
        setSubcategoryImagePreviews((prev) => ({
          ...prev,
          [path]: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    } else {
      setSubcategoryImages((prev) => {
        const newImages = { ...prev };
        delete newImages[path];
        return newImages;
      });
      setSubcategoryImagePreviews((prev) => {
        const newPreviews = { ...prev };
        delete newPreviews[path];
        return newPreviews;
      });
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleClose = () => {
    form.reset();
    setImageFile(null);
    setImagePreview(null);
    setSubcategoryImages({});
    setSubcategoryImagePreviews({});
    onOpenChange(false);
  };

  const onSubmit = (data: CategoryFormSchema) => {
    createMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Category</DialogTitle>
          <DialogDescription>
            Create a new category with nested subcategories for better
            organization.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Category Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Electronics, Clothing"
                      {...field}
                      disabled={createMutation.isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Category Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Brief description of this category"
                      rows={3}
                      {...field}
                      disabled={createMutation.isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Category Image */}
            <div className="space-y-2">
              <FormLabel>Category Image (Optional)</FormLabel>
              <div className="flex items-center gap-4">
                {imagePreview ? (
                  <div className="relative">
                    <Image
                      src={imagePreview}
                      alt="Category preview"
                      width={100}
                      height={100}
                      className="rounded-lg object-cover"
                      style={{ width: "100px", height: "100px" }} // Add explicit styles
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
                      disabled={createMutation.isPending}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer">
                    <div className="flex items-center justify-center w-[100px] h-[100px] border-2 border-dashed border-muted-foreground/25 rounded-lg hover:border-muted-foreground/50 transition-colors">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleImageChange}
                      disabled={createMutation.isPending}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Nested Subcategories */}
            <div className="space-y-4">
              <NestedSubcategory
                control={form.control as any} // Type assertion
                watch={form.watch}
                basePath="subcategories"
                level={1}
                disabled={createMutation.isPending}
                onImageChange={handleSubcategoryImageChange}
                imagePreview={subcategoryImagePreviews}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={createMutation.isPending}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full sm:w-auto"
              >
                {createMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Create Category
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
