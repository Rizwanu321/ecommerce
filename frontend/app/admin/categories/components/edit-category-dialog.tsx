"use client";

import { useState, useEffect } from "react";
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
import { Category } from "@/types/category.types";
import { NestedSubcategory } from "./nested-subcategory";

interface EditCategoryDialogProps {
  category: Category | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditCategoryDialog({
  category,
  open,
  onOpenChange,
}: EditCategoryDialogProps) {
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

  useEffect(() => {
    if (category && open) {
      form.reset({
        name: category.name || "",
        description: category.description || "",
        subcategories: category.subcategories || [],
      });
      setImagePreview(category.image || null);
      setImageFile(null);
      setSubcategoryImages({});
      setSubcategoryImagePreviews(
        loadExistingSubcategoryImages(category.subcategories || [])
      );
    }
  }, [category, open, form]);

  // Load existing subcategory images recursively
  const loadExistingSubcategoryImages = (
    subcategories: any[],
    basePath = "subcategories"
  ) => {
    const images: { [key: string]: string } = {};

    subcategories.forEach((sub, index) => {
      const path = `${basePath}.${index}`;
      if (sub.image) {
        images[path] = sub.image;
      }
      if (sub.children && sub.children.length > 0) {
        const childImages = loadExistingSubcategoryImages(
          sub.children,
          `${path}.children`
        );
        Object.assign(images, childImages);
      }
    });

    return images;
  };

  const updateMutation = useMutation({
    mutationFn: async (data: CategoryFormSchema) => {
      if (!category) throw new Error("No category selected");

      const formData = new FormData();
      formData.append("name", data.name);
      if (data.description !== undefined) {
        formData.append("description", data.description);
      }
      if (imageFile) {
        formData.append("image", imageFile);
      }

      // Process subcategories with images
      if (data.subcategories) {
        formData.append("subcategories", JSON.stringify(data.subcategories));
      }

      // Add new subcategory images
      Object.entries(subcategoryImages).forEach(([path, { file }]) => {
        formData.append(`subcategory_images[${path}]`, file);
      });

      const response = await api.put(`/categories/${category._id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    },
    onMutate: () => {
      toast.loading("Updating category...");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success("Category updated successfully");
      handleClose();
    },
    onError: (error: any) => {
      toast.dismiss();
      toast.error(error.response?.data?.message || "Failed to update category");
    },
  });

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
    setImagePreview(category?.image || null);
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
    console.log("Form submitted with data:", data);
    updateMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Category</DialogTitle>
          <DialogDescription>
            Update the category details and manage its nested subcategories.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit, (errors) => {
              console.error("Form validation errors:", errors);
              console.log("Current form values:", form.getValues());
            })}
            className="space-y-6"
          >
            {/* Category Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter category name"
                      {...field}
                      disabled={updateMutation.isPending}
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
                      disabled={updateMutation.isPending}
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
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
                      disabled={updateMutation.isPending}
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
                      disabled={updateMutation.isPending}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Current Category Status */}
            {category && (
              <div className="bg-muted/50 rounded-lg p-4">
                <h3 className="text-sm font-medium mb-2">Current Status</h3>
                <div className="flex gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      category.isActive && !category.isDeleted
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                    }`}
                  >
                    {category.isDeleted
                      ? "Deleted"
                      : category.isActive
                      ? "Active"
                      : "Inactive"}
                  </span>
                  {category.subcategories &&
                    category.subcategories.length > 0 && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        {category.subcategories.length} Subcategories
                      </span>
                    )}
                </div>
              </div>
            )}

            {/* Nested Subcategories */}
            <div className="space-y-4">
              <NestedSubcategory
                control={form.control as any} // Type assertion
                watch={form.watch}
                basePath="subcategories"
                level={1}
                disabled={updateMutation.isPending}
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
                disabled={updateMutation.isPending}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="w-full sm:w-auto"
              >
                {updateMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Update Category
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
