"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Loader2,
  Plus,
  Trash2,
  RotateCcw,
  Archive,
  AlertTriangle,
} from "lucide-react";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Category, CategoryStats, Subcategory } from "@/types/category.types";
import {
  AddCategoryDialog,
  EditCategoryDialog,
  DeleteCategoryDialog,
  CategoriesTable,
} from ".";
import { Badge } from "@/components/ui/badge";

interface CategoriesManagementProps {
  isAddDialogOpen: boolean;
  setIsAddDialogOpen: (open: boolean) => void;
}

// Enhanced Subcategory Management Dialog with Permanent Delete
function SubcategoryDialog({
  open,
  onOpenChange,
  category,
  parentPath,
  subcategory,
  mode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  parentPath?: string[];
  subcategory?: Subcategory;
  mode: "add" | "edit";
}) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: subcategory?.name || "",
    description: subcategory?.description || "",
  });

  // Reset form data when dialog opens/closes or when subcategory changes
  useEffect(() => {
    if (open) {
      // When dialog opens, set initial values
      setFormData({
        name: subcategory?.name || "",
        description: subcategory?.description || "",
      });
    }
  }, [open, subcategory]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!category) throw new Error("No category selected");

      const endpoint =
        mode === "add"
          ? `/categories/${category._id}/subcategories`
          : `/categories/${category._id}/subcategories/${parentPath?.join(
              ","
            )}`;

      const payload = {
        ...formData,
        parentPath: mode === "add" ? parentPath : undefined,
      };

      const response =
        mode === "add"
          ? await api.post(endpoint, payload)
          : await api.put(endpoint, payload);

      return response.data;
    },
    onMutate: () => {
      toast.loading(`${mode === "add" ? "Adding" : "Updating"} subcategory...`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success(
        `Subcategory ${mode === "add" ? "added" : "updated"} successfully`
      );
      handleClose(); // Use handleClose instead of onOpenChange
    },
    onError: (error: any) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message || `Failed to ${mode} subcategory`
      );
    },
  });

  // Handle closing the dialog and resetting form
  const handleClose = () => {
    setFormData({
      name: "",
      description: "",
    });
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name.trim()) {
      mutation.mutate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "add" ? "Add" : "Edit"} Subcategory
          </DialogTitle>
          <DialogDescription>
            {mode === "add"
              ? `Add a new subcategory to ${category?.name}`
              : "Update the subcategory details"}
            {parentPath && parentPath.length > 0 && (
              <span className="block text-xs mt-1 text-muted-foreground">
                Level: {(parentPath.length || 0) + 1}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Subcategory name"
              disabled={mutation.isPending}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Input
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Description (optional)"
              disabled={mutation.isPending}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose} // Use handleClose instead of onOpenChange
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending || !formData.name.trim()}
            >
              {mutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {mode === "add" ? "Add" : "Update"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// NEW: Enhanced Subcategory Delete Dialog with Soft/Permanent Options
function SubcategoryDeleteDialog({
  open,
  onOpenChange,
  category,
  subcategory,
  path,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  subcategory: Subcategory | null;
  path: string[];
  onConfirm: (type: "soft" | "permanent") => void;
}) {
  const [deleteType, setDeleteType] = useState<"soft" | "permanent" | null>(
    null
  );
  const [confirmText, setConfirmText] = useState("");
  const [confirmUnderstand, setConfirmUnderstand] = useState(false);

  const handleClose = () => {
    setDeleteType(null);
    setConfirmText("");
    setConfirmUnderstand(false);
    onOpenChange(false);
  };

  const handleConfirm = () => {
    if (deleteType === "permanent") {
      if (confirmText !== subcategory?.name) {
        toast.error("Please type the subcategory name exactly to confirm");
        return;
      }
      if (!confirmUnderstand) {
        toast.error(
          "Please confirm you understand this action is irreversible"
        );
        return;
      }
    }
    if (deleteType) {
      onConfirm(deleteType);
      handleClose();
    }
  };

  const countChildren = (sub: Subcategory): number => {
    let count = sub.children ? sub.children.length : 0;
    if (sub.children) {
      sub.children.forEach((child) => {
        count += countChildren(child);
      });
    }
    return count;
  };

  const childrenCount = subcategory ? countChildren(subcategory) : 0;
  // FIXED: Allow permanent delete for all subcategories, but show warning for non-deleted ones
  const canPermanentDelete = true; // Always allow, but show different warnings
  const isAlreadyDeleted = subcategory?.isDeleted || false;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {deleteType === "permanent" ? (
              <Trash2 className="h-5 w-5 text-destructive" />
            ) : (
              <Archive className="h-5 w-5 text-orange-500" />
            )}
            Delete Subcategory
          </DialogTitle>
          <DialogDescription>
            Choose how to handle the deletion of "{subcategory?.name}".
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Subcategory Info */}
          <Card className="p-3 bg-muted">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{subcategory?.name}</p>
                {subcategory?.description && (
                  <p className="text-sm text-muted-foreground">
                    {subcategory.description}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {childrenCount > 0
                    ? `${childrenCount} child categories`
                    : "No child categories"}
                </p>
              </div>
              {isAlreadyDeleted && (
                <Badge variant="destructive">Archived</Badge>
              )}
            </div>
          </Card>

          {/* Delete Options */}
          {!deleteType && (
            <div className="space-y-3">
              {/* Soft Delete Option */}
              <Card
                className={`p-3 cursor-pointer transition-colors hover:bg-muted/50 ${
                  isAlreadyDeleted ? "opacity-50 cursor-not-allowed" : ""
                }`}
                onClick={() => !isAlreadyDeleted && setDeleteType("soft")}
              >
                <div className="flex items-start gap-3">
                  <Archive className="h-4 w-4 text-orange-500 mt-0.5" />
                  <div className="flex-1">
                    <h5 className="font-medium text-sm">Archive</h5>
                    <p className="text-xs text-muted-foreground">
                      Hide but keep data. Can be restored later.
                      {childrenCount > 0 &&
                        ` All ${childrenCount} child categories will also be archived.`}
                    </p>
                    {isAlreadyDeleted && (
                      <Badge variant="secondary" className="mt-1 text-xs">
                        Already archived
                      </Badge>
                    )}
                  </div>
                </div>
              </Card>

              {/* Permanent Delete Option - FIXED: Always allow but show different warnings */}
              <Card
                className="p-3 cursor-pointer transition-colors hover:bg-destructive/5 border-destructive/20"
                onClick={() => setDeleteType("permanent")}
              >
                <div className="flex items-start gap-3">
                  <Trash2 className="h-4 w-4 text-destructive mt-0.5" />
                  <div className="flex-1">
                    <h5 className="font-medium text-sm">Permanent Delete</h5>
                    <p className="text-xs text-muted-foreground">
                      Completely remove from database. Cannot be undone.
                      {childrenCount > 0 &&
                        ` All ${childrenCount} child categories will also be deleted.`}
                    </p>
                    {!isAlreadyDeleted && (
                      <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800">
                        <p className="text-xs text-yellow-800 dark:text-yellow-200 font-medium">
                          ⚠️ This will skip archiving and permanently delete
                          immediately
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Confirmation for Permanent Delete */}
          {deleteType === "permanent" && (
            <div className="space-y-4">
              <Alert className="border-destructive">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <AlertDescription className="text-sm">
                  <strong>WARNING:</strong> This will permanently delete this
                  subcategory
                  {childrenCount > 0 &&
                    ` and all ${childrenCount} child categories`}
                  . This action cannot be undone!
                  {!isAlreadyDeleted && (
                    <>
                      <br />
                      <strong>Note:</strong> This subcategory is not archived
                      yet. It will be permanently deleted without going through
                      the archive step.
                    </>
                  )}
                </AlertDescription>
              </Alert>

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Type{" "}
                    <code className="bg-muted px-1 rounded text-destructive">
                      {subcategory?.name}
                    </code>{" "}
                    to confirm:
                  </Label>
                  <Input
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder={subcategory?.name}
                    className="border-destructive/20"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="confirm-permanent"
                    checked={confirmUnderstand}
                    onCheckedChange={(checked) =>
                      setConfirmUnderstand(checked as boolean)
                    }
                  />
                  <Label htmlFor="confirm-permanent" className="text-sm">
                    I understand this action is irreversible and will
                    permanently delete the data
                  </Label>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          {!deleteType ? (
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setDeleteType(null)}>
                Back
              </Button>

              {deleteType === "soft" && (
                <Button
                  onClick={handleConfirm}
                  className="bg-orange-600 hover:bg-orange-700"
                  disabled={isAlreadyDeleted}
                >
                  <Archive className="mr-2 h-4 w-4" />
                  Archive
                </Button>
              )}

              {deleteType === "permanent" && (
                <Button
                  variant="destructive"
                  onClick={handleConfirm}
                  disabled={
                    confirmText !== subcategory?.name || !confirmUnderstand
                  }
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Forever
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CategoriesManagement({
  isAddDialogOpen,
  setIsAddDialogOpen,
}: CategoriesManagementProps) {
  const [search, setSearch] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );

  // Subcategory states
  const [subcategoryDialog, setSubcategoryDialog] = useState<{
    open: boolean;
    mode: "add" | "edit";
    category: Category | null;
    parentPath?: string[];
    subcategory?: Subcategory;
  }>({
    open: false,
    mode: "add",
    category: null,
  });

  // NEW: Subcategory delete dialog state
  const [subcategoryDeleteDialog, setSubcategoryDeleteDialog] = useState<{
    open: boolean;
    category: Category | null;
    subcategory: Subcategory | null;
    path: string[];
  }>({
    open: false,
    category: null,
    subcategory: null,
    path: [],
  });

  const queryClient = useQueryClient();

  // Fetch categories
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-categories", search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      params.append("includeDeleted", "true");
      params.append("includeSoftDeleted", "true");

      const { data } = await api.get(`/categories/admin/all?${params}`);
      return data;
    },
  });

  // Restore category mutation
  const restoreMutation = useMutation({
    mutationFn: async (categoryId: string) => {
      const { data } = await api.put(`/categories/${categoryId}/restore`);
      return data;
    },
    onMutate: () => {
      toast.loading("Restoring category...");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success("Category restored successfully");
    },
    onError: (error: any) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message || "Failed to restore category"
      );
    },
  });

  // NEW: Enhanced subcategory delete mutations
  const deleteSubcategoryMutation = useMutation({
    mutationFn: async ({
      categoryId,
      path,
      type,
    }: {
      categoryId: string;
      path: string[];
      type: "soft" | "permanent";
    }) => {
      const endpoint =
        type === "permanent"
          ? `/categories/${categoryId}/subcategories/${path.join(
              ","
            )}/permanent`
          : `/categories/${categoryId}/subcategories/${path.join(",")}`;

      const { data } = await api.delete(endpoint);
      return data;
    },
    onMutate: ({ type }) => {
      toast.loading(
        type === "permanent"
          ? "Permanently deleting subcategory..."
          : "Archiving subcategory..."
      );
    },
    onSuccess: (_, { type }) => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success(
        type === "permanent"
          ? "Subcategory permanently deleted"
          : "Subcategory archived successfully"
      );
    },
    onError: (error: any, { type }) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message ||
          `Failed to ${
            type === "permanent" ? "permanently delete" : "archive"
          } subcategory`
      );
    },
  });

  // NEW: Restore subcategory mutation
  const restoreSubcategoryMutation = useMutation({
    mutationFn: async ({
      categoryId,
      path,
    }: {
      categoryId: string;
      path: string[];
    }) => {
      const { data } = await api.put(
        `/categories/${categoryId}/subcategories/${path.join(",")}/restore`
      );
      return data;
    },
    onMutate: () => {
      toast.loading("Restoring subcategory...");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success("Subcategory restored successfully");
    },
    onError: (error: any) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message || "Failed to restore subcategory"
      );
    },
  });

  const categories = data?.categories || [];
  const filteredCategories = categories.filter(
    (category: Category) =>
      category.name.toLowerCase().includes(search.toLowerCase()) ||
      category.description?.toLowerCase().includes(search.toLowerCase()) ||
      searchInSubcategories(category.subcategories || [], search.toLowerCase())
  );

  // Helper function to search in nested subcategories
  function searchInSubcategories(
    subcategories: Subcategory[],
    searchTerm: string
  ): boolean {
    return subcategories.some(
      (sub) =>
        sub.name.toLowerCase().includes(searchTerm) ||
        sub.description?.toLowerCase().includes(searchTerm) ||
        (sub.children && searchInSubcategories(sub.children, searchTerm))
    );
  }

  // Calculate stats including nested subcategories
  const countAllSubcategories = (subcategories: Subcategory[]): number => {
    let count = subcategories.length;
    subcategories.forEach((sub) => {
      if (sub.children && sub.children.length > 0) {
        count += countAllSubcategories(sub.children);
      }
    });
    return count;
  };

  const stats: CategoryStats = {
    active: filteredCategories.filter(
      (c: Category) => c.isActive && !c.isDeleted
    ).length,
    inactive: filteredCategories.filter(
      (c: Category) => !c.isActive || c.isDeleted
    ).length,
    total: filteredCategories.length,
    totalSubcategories: filteredCategories.reduce(
      (acc: number, c: Category) =>
        acc + countAllSubcategories(c.subcategories || []),
      0
    ),
  };

  // Handle subcategory operations
  const handleAddSubcategory = (category: Category, parentPath?: string[]) => {
    setSubcategoryDialog({
      open: true,
      mode: "add",
      category,
      parentPath,
    });
  };

  const handleEditSubcategory = (
    category: Category,
    subcategory: Subcategory,
    path: string[]
  ) => {
    setSubcategoryDialog({
      open: true,
      mode: "edit",
      category,
      parentPath: path,
      subcategory,
    });
  };

  // NEW: Enhanced delete subcategory handler
  const handleDeleteSubcategory = (
    category: Category,
    subcategory: Subcategory,
    path: string[]
  ) => {
    setSubcategoryDeleteDialog({
      open: true,
      category,
      subcategory,
      path,
    });
  };

  // NEW: Handle subcategory delete confirmation
  const handleSubcategoryDeleteConfirm = (type: "soft" | "permanent") => {
    const { category, path } = subcategoryDeleteDialog;
    if (category) {
      deleteSubcategoryMutation.mutate({
        categoryId: category._id,
        path,
        type,
      });
    }
  };

  // NEW: Handle subcategory restore
  const handleRestoreSubcategory = (category: Category, path: string[]) => {
    restoreSubcategoryMutation.mutate({
      categoryId: category._id,
      path,
    });
  };

  const closeSubcategoryDialog = () => {
    setSubcategoryDialog({
      open: false,
      mode: "add",
      category: null,
    });
  };

  const closeSubcategoryDeleteDialog = () => {
    setSubcategoryDeleteDialog({
      open: false,
      category: null,
      subcategory: null,
      path: [],
    });
  };

  if (error) {
    return (
      <Card className="p-8 text-center">
        <p className="text-destructive">Failed to load categories</p>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Search */}
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search categories, subcategories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 w-full"
          />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 sm:p-6">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Active Categories
              </p>
              <p className="text-2xl font-bold">{stats.active}</p>
            </div>
          </Card>
          <Card className="p-4 sm:p-6">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Inactive/Deleted
              </p>
              <p className="text-2xl font-bold">{stats.inactive}</p>
            </div>
          </Card>
          <Card className="p-4 sm:p-6">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Total Categories
              </p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
          </Card>
          <Card className="p-4 sm:p-6">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                All Subcategories
              </p>
              <p className="text-2xl font-bold">{stats.totalSubcategories}</p>
            </div>
          </Card>
        </div>

        {/* Categories Table */}
        <CategoriesTable
          categories={filteredCategories}
          isLoading={isLoading}
          onEdit={setEditingCategory}
          onDelete={setDeletingCategory}
          onRestore={(category) => restoreMutation.mutate(category._id)}
          onAddSubcategory={handleAddSubcategory}
          onEditSubcategory={handleEditSubcategory}
          onDeleteSubcategory={handleDeleteSubcategory}
          onRestoreSubcategory={handleRestoreSubcategory}
          isRestoring={restoreMutation.isPending}
        />
      </div>

      {/* Dialogs */}
      <AddCategoryDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      />

      <EditCategoryDialog
        category={editingCategory}
        open={!!editingCategory}
        onOpenChange={(open) => !open && setEditingCategory(null)}
      />

      <DeleteCategoryDialog
        category={deletingCategory}
        open={!!deletingCategory}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
      />

      <SubcategoryDialog
        open={subcategoryDialog.open}
        onOpenChange={closeSubcategoryDialog}
        category={subcategoryDialog.category}
        parentPath={subcategoryDialog.parentPath}
        subcategory={subcategoryDialog.subcategory}
        mode={subcategoryDialog.mode}
      />

      {/* NEW: Subcategory Delete Dialog */}
      <SubcategoryDeleteDialog
        open={subcategoryDeleteDialog.open}
        onOpenChange={closeSubcategoryDeleteDialog}
        category={subcategoryDeleteDialog.category}
        subcategory={subcategoryDeleteDialog.subcategory}
        path={subcategoryDeleteDialog.path}
        onConfirm={handleSubcategoryDeleteConfirm}
      />
    </>
  );
}
