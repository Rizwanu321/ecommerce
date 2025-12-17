"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, AlertTriangle, Trash2, Archive, Shield } from "lucide-react";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Category } from "@/types/category.types";
import { format } from "date-fns";

interface DeleteCategoryDialogProps {
  category: Category | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteCategoryDialog({
  category,
  open,
  onOpenChange,
}: DeleteCategoryDialogProps) {
  const queryClient = useQueryClient();
  const [deleteType, setDeleteType] = useState<"soft" | "permanent" | null>(
    null
  );
  const [confirmText, setConfirmText] = useState("");
  const [confirmUnderstand, setConfirmUnderstand] = useState(false);

  const softDeleteMutation = useMutation({
    mutationFn: async () => {
      if (!category) throw new Error("No category selected");
      const response = await api.delete(`/categories/${category._id}`);
      return response.data;
    },
    onMutate: () => {
      toast.loading("Archiving category...");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success("Category archived successfully");
      handleClose();
    },
    onError: (error: any) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message || "Failed to archive category"
      );
    },
  });

  const permanentDeleteMutation = useMutation({
    mutationFn: async () => {
      if (!category) throw new Error("No category selected");
      const response = await api.delete(
        `/categories/${category._id}/permanent`
      );
      return response.data;
    },
    onMutate: () => {
      toast.loading("Permanently deleting category...");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.dismiss();
      toast.success("Category permanently deleted");
      handleClose();
    },
    onError: (error: any) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message || "Failed to permanently delete category"
      );
    },
  });

  const handleClose = () => {
    setDeleteType(null);
    setConfirmText("");
    setConfirmUnderstand(false);
    onOpenChange(false);
  };

  const handleSoftDelete = () => {
    softDeleteMutation.mutate();
  };

  const handlePermanentDelete = () => {
    if (confirmText !== category?.name) {
      toast.error("Please type the category name exactly to confirm");
      return;
    }
    if (!confirmUnderstand) {
      toast.error("Please confirm you understand this action is irreversible");
      return;
    }
    permanentDeleteMutation.mutate();
  };

  const isLoading =
    softDeleteMutation.isPending || permanentDeleteMutation.isPending;
  const canPermanentDelete = category?.isDeleted || false;

  // Count total subcategories recursively
  const countSubcategories = (subcategories: any[]): number => {
    let count = subcategories.length;
    subcategories.forEach((sub) => {
      if (sub.children && sub.children.length > 0) {
        count += countSubcategories(sub.children);
      }
    });
    return count;
  };

  const totalSubcategories = category
    ? countSubcategories(category.subcategories || [])
    : 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {deleteType === "permanent" ? (
              <Trash2 className="h-5 w-5 text-destructive" />
            ) : (
              <Archive className="h-5 w-5 text-orange-500" />
            )}
            {deleteType === "permanent"
              ? "Permanently Delete Category"
              : "Delete Category"}
          </DialogTitle>
          <DialogDescription>
            Choose how you want to handle this category deletion.
          </DialogDescription>
        </DialogHeader>

        {category && (
          <div className="space-y-6">
            {/* Category Info */}
            <Card className="p-4 bg-muted">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-medium">{category.name}</h4>
                    <Badge
                      variant={category.isActive ? "default" : "secondary"}
                    >
                      {category.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {category.isDeleted && (
                      <Badge variant="destructive">Archived</Badge>
                    )}
                  </div>
                  {category.description && (
                    <p className="text-sm text-muted-foreground mb-2">
                      {category.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Subcategories: {totalSubcategories}</span>
                    <span>
                      Created:{" "}
                      {format(new Date(category.createdAt), "MMM dd, yyyy")}
                    </span>
                    {category.isDeleted && category.deletedAt && (
                      <span>
                        Archived:{" "}
                        {format(new Date(category.deletedAt), "MMM dd, yyyy")}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* Delete Options */}
            {!deleteType && (
              <div className="space-y-4">
                <h4 className="font-medium text-sm">Choose deletion type:</h4>

                {/* Soft Delete Option */}
                <Card
                  className={`p-4 cursor-pointer transition-colors hover:bg-muted/50 ${
                    category.isDeleted ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  onClick={() => !category.isDeleted && setDeleteType("soft")}
                >
                  <div className="flex items-start gap-3">
                    <Archive className="h-5 w-5 text-orange-500 mt-0.5" />
                    <div className="flex-1">
                      <h5 className="font-medium text-sm">
                        Archive (Soft Delete)
                      </h5>
                      <p className="text-xs text-muted-foreground mt-1">
                        Hide the category but keep data intact. Can be restored
                        later. Products using this category won't be affected.
                        All subcategories will also be archived.
                      </p>
                      {category.isDeleted && (
                        <Badge variant="secondary" className="mt-2 text-xs">
                          Already Archived
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>

                {/* Permanent Delete Option */}
                <Card
                  className={`p-4 cursor-pointer transition-colors hover:bg-destructive/5 border-destructive/20 ${
                    !canPermanentDelete ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  onClick={() =>
                    canPermanentDelete && setDeleteType("permanent")
                  }
                >
                  <div className="flex items-start gap-3">
                    <Trash2 className="h-5 w-5 text-destructive mt-0.5" />
                    <div className="flex-1">
                      <h5 className="font-medium text-sm">Permanent Delete</h5>
                      <p className="text-xs text-muted-foreground mt-1">
                        Completely remove from database. This action cannot be
                        undone. All subcategories will also be permanently
                        deleted. This is irreversible!
                      </p>
                      {!canPermanentDelete && (
                        <Badge variant="secondary" className="mt-2 text-xs">
                          Must be archived first
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* Soft Delete Confirmation */}
            {deleteType === "soft" && (
              <div className="space-y-4">
                <Alert className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
                  <Archive className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-sm">
                    This category and all its subcategories (
                    {totalSubcategories} subcategories) will be archived and
                    marked as inactive. They can be restored later from the
                    admin panel. Products using these categories will remain
                    unaffected but may not be visible in category browsing.
                  </AlertDescription>
                </Alert>

                {totalSubcategories > 0 && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      <strong>Note:</strong> All {totalSubcategories}{" "}
                      subcategories will also be archived automatically.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Permanent Delete Confirmation */}
            {deleteType === "permanent" && (
              <div className="space-y-4">
                <Alert className="border-destructive">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  <AlertDescription className="text-sm">
                    <strong>WARNING:</strong> This action cannot be undone! The
                    category and all its nested subcategories (
                    {totalSubcategories} subcategories) will be permanently
                    removed from the database. This may affect products using
                    these categories.
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Type{" "}
                      <code className="bg-muted px-1 rounded text-destructive">
                        {category.name}
                      </code>{" "}
                      to confirm:
                    </Label>
                    <Input
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      placeholder={category.name}
                      disabled={isLoading}
                      className="border-destructive/20 focus:border-destructive"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="confirm-understand"
                      checked={confirmUnderstand}
                      onCheckedChange={(checked) =>
                        setConfirmUnderstand(checked as boolean)
                      }
                      disabled={isLoading}
                    />
                    <Label htmlFor="confirm-understand" className="text-sm">
                      I understand this action is irreversible and will
                      permanently delete {totalSubcategories + 1} categories
                    </Label>
                  </div>
                </div>

                {totalSubcategories > 0 && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <div className="flex items-start gap-2">
                      <Shield className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-destructive">
                          Impact Assessment
                        </p>
                        <p className="text-xs text-destructive/80 mt-1">
                          • {totalSubcategories} subcategories will be
                          permanently deleted • Products may lose their category
                          associations • Category navigation will be affected •
                          This data cannot be recovered
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
          {!deleteType ? (
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => setDeleteType(null)}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                Back
              </Button>

              {deleteType === "soft" && (
                <Button
                  onClick={handleSoftDelete}
                  disabled={isLoading || category?.isDeleted}
                  className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700"
                >
                  {isLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  <Archive className="mr-2 h-4 w-4" />
                  Archive Category
                </Button>
              )}

              {deleteType === "permanent" && (
                <Button
                  variant="destructive"
                  onClick={handlePermanentDelete}
                  disabled={
                    isLoading ||
                    confirmText !== category?.name ||
                    !confirmUnderstand
                  }
                  className="w-full sm:w-auto"
                >
                  {isLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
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
