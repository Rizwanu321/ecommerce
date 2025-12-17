// frontend/app/admin/settings/components/key-highlights-settings.tsx
"use client";

import { useState } from "react";
import { useCategories } from "@/hooks/use-categories";
import {
  useCategoryHighlights,
  useAddHighlightKey,
  useDeleteHighlightKey,
  type HighlightKey,
} from "@/hooks/use-category-highlights";
import { useProductFields, useUpdateFieldStatus } from "@/hooks/use-product-fields";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Loader2, Plus, Edit, Trash2, ListChecks, Info, GripVertical, Power } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Helper function to auto-generate key from label
const generateKeyFromLabel = (label: string): string => {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, "_");
};

export function KeyHighlightsSettings() {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isAddKeyDialogOpen, setIsAddKeyDialogOpen] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);
  
  const { data: categoriesData, isLoading: categoriesLoading } = useCategories();
  const { data: highlightsData, isLoading: highlightsLoading } = useCategoryHighlights(selectedCategory);
  const { data: fieldsData, isLoading: fieldsLoading } = useProductFields();
  
  const addKeyMutation = useAddHighlightKey();
  const deleteKeyMutation = useDeleteHighlightKey();
  const updateFieldStatus = useUpdateFieldStatus();

  const categories = categoriesData?.categories || [];
  const highlights = highlightsData?.highlights;
  
  // Get the Key Highlights field status
  const keyHighlightsField = fieldsData?.fields?.find(
    (f: any) => f.fieldKey === "keyhighlights"
  );
  const isGloballyEnabled = keyHighlightsField?.isEnabled || false;
  
  const handleGlobalToggle = async (enabled: boolean) => {
    if (!keyHighlightsField) {
      toast.error("Key Highlights field not found. Please run initialization script.");
      return;
    }
    
    try {
      await updateFieldStatus.mutateAsync({
        fieldId: keyHighlightsField._id,
        isEnabled: enabled,
      });
      toast.success(
        enabled
          ? "Key Highlights feature enabled globally!"
          : "Key Highlights feature disabled globally"
      );
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update status");
    }
  };
  
  // Flatten categories to include subcategories
  const flattenCategories = (cats: any[]): any[] => {
    const flattened: any[] = [];
    
    cats.forEach((cat) => {
      flattened.push({
        _id: cat._id,
        name: cat.name,
        fullPath: cat.name,
        level: 0,
      });
      
      if (cat.subcategories && cat.subcategories.length > 0) {
        cat.subcategories.forEach((sub: any) => {
          flattened.push({
            _id: sub._id,
            name: sub.name,
            fullPath: `${cat.name} → ${sub.name}`,
            level: 1,
          });
          
          if (sub.children && sub.children.length > 0) {
            sub.children.forEach((child: any) => {
              flattened.push({
                _id: child._id,
                name: child.name,
                fullPath: `${cat.name} → ${sub.name} → ${child.name}`,
                level: 2,
              });
            });
          }
        });
      }
    });
    
    return flattened;
  };
  
  const allCategories = flattenCategories(categories);

  const handleAddKey = async (keyData: any) => {
    try {
      await addKeyMutation.mutateAsync({
        categoryId: selectedCategory,
        ...keyData,
      });
      toast.success("Highlight key added successfully!");
      setIsAddKeyDialogOpen(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add highlight key");
    }
  };

  const handleDeleteKey = async (keyId: string) => {
    try {
      await deleteKeyMutation.mutateAsync({
        categoryId: selectedCategory,
        keyId,
      });
      toast.success("Highlight key deleted successfully!");
      setDeletingKeyId(null);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete highlight key");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-5 w-5" />
            Key Highlights Management
          </CardTitle>
          <CardDescription>
            Configure category-specific product highlights (like Amazon's product specifications)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Global Enable/Disable Toggle */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Power className="h-4 w-4 text-primary" />
                <p className="font-semibold">Global Feature Control</p>
                <Badge variant={isGloballyEnabled ? "default" : "secondary"}>
                  {isGloballyEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {isGloballyEnabled
                  ? "Key Highlights are enabled and will appear in product forms when category has configured highlights"
                  : "Key Highlights are disabled globally. Enable to show highlights in product forms"}
              </p>
            </div>
            <Switch
              checked={isGloballyEnabled}
              onCheckedChange={handleGlobalToggle}
              disabled={fieldsLoading || updateFieldStatus.isPending}
            />
          </div>

          <Separator />

          {/* Show configuration only if globally enabled */}
          {!isGloballyEnabled ? (
            <Alert className="border-amber-200 bg-amber-50">
              <Info className="h-4 w-4 text-amber-600" />
              <AlertDescription>
                <p className="font-semibold text-amber-900 mb-1">
                  Feature Currently Disabled
                </p>
                <p className="text-sm text-amber-800">
                  Key Highlights feature is currently disabled globally. Enable the toggle above to
                  start configuring category-specific highlights and use them in product forms.
                </p>
              </AlertDescription>
            </Alert>
          ) : (
            <>
              {/* Info Alert */}
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <p className="font-medium mb-1">What are Key Highlights?</p>
                  <p className="text-sm">
                    Key Highlights are category-specific attributes that help customers understand product
                    features at a glance (e.g., for Clothing: Fit, Fabric, Pattern).
                  </p>
                </AlertDescription>
              </Alert>

              {/* Category Selector */}
              <div className="space-y-2">
                <Label>Select Category</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a category to configure highlights" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[400px]">
                    {categoriesLoading ? (
                      <SelectItem value="loading" disabled>
                        Loading categories...
                      </SelectItem>
                    ) : (
                      allCategories.map((category: any) => (
                        <SelectItem key={category._id} value={category._id}>
                          <span className={category.level > 0 ? "pl-4" : ""}>
                            {category.level === 1 && "└─ "}
                            {category.level === 2 && "   └─ "}
                            {category.fullPath}
                          </span>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {allCategories.length} categories available (including subcategories)
                </p>
              </div>

              {/* Configuration UI */}
              {selectedCategory && (
                <>
                  {highlightsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : highlights && highlights.highlightKeys.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">
                          Highlight Keys for {highlights.categoryName}
                        </h3>
                        <Button onClick={() => setIsAddKeyDialogOpen(true)} size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Key
                        </Button>
                      </div>

                      <Accordion type="single" collapsible className="w-full">
                        {highlights.highlightKeys
                          .filter((key) => key.isActive)
                          .sort((a, b) => a.order - b.order)
                          .map((key) => (
                            <AccordionItem key={key._id} value={key._id} className="border rounded-lg mb-2">
                              <AccordionTrigger className="px-4 hover:no-underline">
                                <div className="flex items-center justify-between w-full pr-4">
                                  <div className="flex items-center gap-3">
                                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                                    <div className="text-left">
                                      <p className="font-semibold">{key.label}</p>
                                      <p className="text-xs text-muted-foreground">
                                        Key: {key.key} • Type: {key.fieldType}
                                      </p>
                                    </div>
                                  </div>
                                  <Badge variant="outline" className="text-xs">
                                    {key.options.filter((opt) => opt.isActive).length} options
                                  </Badge>
                                </div>
                              </AccordionTrigger>
                              <AccordionContent className="px-4 pb-4">
                                <div className="space-y-3 mt-2">
                                  <div className="space-y-2">
                                    <p className="text-sm font-medium">Options:</p>
                                    <div className="grid gap-2">
                                      {key.options
                                        .filter((opt) => opt.isActive)
                                        .map((option) => (
                                          <div
                                            key={option._id}
                                            className="flex items-center justify-between p-2 bg-muted rounded-md"
                                          >
                                            <span className="text-sm">{option.label}</span>
                                            <code className="text-xs bg-background px-2 py-1 rounded">
                                              {option.value}
                                            </code>
                                          </div>
                                        ))}
                                    </div>
                                  </div>

                                  <div className="flex gap-2 pt-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="text-destructive hover:text-destructive"
                                      onClick={() => setDeletingKeyId(key._id)}
                                    >
                                      <Trash2 className="h-3 w-3 mr-1" />
                                      Delete
                                    </Button>
                                  </div>
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                      </Accordion>
                    </div>
                  ) : (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                      <ListChecks className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="font-semibold text-lg mb-2">No Highlights Configured</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Get started by adding highlight keys for{" "}
                        {categories.find((c: any) => c._id === selectedCategory)?.name}
                      </p>
                      <Button onClick={() => setIsAddKeyDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Highlight Key
                      </Button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Add Key Dialog */}
      <Dialog open={isAddKeyDialogOpen} onOpenChange={setIsAddKeyDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Add Highlight Key</DialogTitle>
            <DialogDescription>
              Create a new highlight attribute for this category
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 pr-2">
            <AddKeyForm onSubmit={handleAddKey} onCancel={() => setIsAddKeyDialogOpen(false)} />
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingKeyId} onOpenChange={() => setDeletingKeyId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Highlight Key?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove this highlight key from the category.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingKeyId && handleDeleteKey(deletingKeyId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Add Key Form Component
function AddKeyForm({ onSubmit, onCancel }: { onSubmit: (data: any) => void; onCancel: () => void }) {
  const [label, setLabel] = useState("");
  const [fieldType, setFieldType] = useState<"select" | "multiselect" | "text">("select");
  const [options, setOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [newOptionLabel, setNewOptionLabel] = useState("");

  const key = generateKeyFromLabel(label);

  const handleAddOption = () => {
    if (newOptionLabel.trim()) {
      const value = generateKeyFromLabel(newOptionLabel);
      setOptions([...options, { value, label: newOptionLabel.trim() }]);
      setNewOptionLabel("");
    }
  };

  const handleSubmit = () => {
    if (!label.trim()) {
      toast.error("Please enter a label for the highlight key");
      return;
    }

    if ((fieldType === "select" || fieldType === "multiselect") && options.length === 0) {
      toast.error("Please add at least one option");
      return;
    }

    onSubmit({
      key,
      label: label.trim(),
      fieldType,
      options,
      isRequired: false,
      allowCustomValue: false,
    });
  };

  return (
    <div className="space-y-4 pb-4">
      <div className="space-y-2">
        <Label>Label (Display Name) *</Label>
        <Input
          placeholder="e.g., Fit, Fabric, Pattern"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          autoFocus
        />
        {label && (
          <p className="text-xs text-muted-foreground">
            Key will be: <code className="bg-muted px-1 py-0.5 rounded">{key}</code>
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label>Field Type</Label>
        <Select value={fieldType} onValueChange={(val: any) => setFieldType(val)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="select">Select (Single Choice)</SelectItem>
            <SelectItem value="multiselect">Multiselect (Multiple Choices)</SelectItem>
            <SelectItem value="text">Text Input</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {(fieldType === "select" || fieldType === "multiselect") && (
        <div className="space-y-3 border rounded-lg p-4 bg-muted/50">
          <div className="flex items-center justify-between">
            <Label>Options</Label>
            <Badge variant="outline" className="text-xs">
              {options.length} added
            </Badge>
          </div>
          
          {options.length > 0 && (
            <div className="space-y-2 mb-3 max-h-[200px] overflow-y-auto pr-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center justify-between bg-background p-3 rounded-md border">
                  <div className="flex-1">
                    <span className="text-sm font-medium">{opt.label}</span>
                    <p className="text-xs text-muted-foreground">
                      Value: {opt.value}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setOptions(options.filter((_, i) => i !== idx))}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Label (e.g., Straight Fit)"
                  value={newOptionLabel}
                  onChange={(e) => setNewOptionLabel(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddOption();
                    }
                  }}
                />
                {newOptionLabel && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Value: <code className="bg-muted px-1 py-0.5 rounded">
                      {generateKeyFromLabel(newOptionLabel)}
                    </code>
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleAddOption}
                disabled={!newOptionLabel.trim()}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            💡 Press Enter after typing to quickly add options
          </p>
        </div>
      )}

      <div className="flex gap-2 pt-4 border-t sticky bottom-0 bg-background">
        <Button variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={!label.trim()} className="flex-1">
          Add Highlight Key
        </Button>
      </div>
    </div>
  );
}

