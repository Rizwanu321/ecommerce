// frontend/app/admin/settings/components/variant-attributes-dialog.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useProductFields } from "@/hooks/use-product-fields";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  Palette,
  Ruler,
  Package,
  AlertCircle,
} from "lucide-react";

interface VariantAttributesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const fieldIcons = {
  size: <Ruler className="h-4 w-4" />,
  color: <Palette className="h-4 w-4" />,
  varient: <Package className="h-4 w-4" />,
  weight: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
    </svg>
  ),
  volume: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  ),
};

const fieldNames = {
  size: "Size",
  color: "Color",
  varient: "Variant",
  weight: "Weight",
  volume: "Volume",
};

export function VariantAttributesDialog({
  open,
  onOpenChange,
}: VariantAttributesDialogProps) {
  const queryClient = useQueryClient();
  const { data: fieldsData, isLoading } = useProductFields();
  const [editingOption, setEditingOption] = useState<any>(null);
  const [addingOption, setAddingOption] = useState<string | null>(null);
  const [newOption, setNewOption] = useState({
    value: "",
    label: "",
    colorValue: "",
  });
  const [loading, setLoading] = useState(false);

  // Filter only variant fields that are enabled
  const variantFields =
    fieldsData?.fields?.filter(
      (field: any) =>
        ["size", "color", "varient", "weight", "volume"].includes(field.fieldKey) && field.isEnabled
    ) || [];

  const handleAddOption = async (fieldId: string, fieldType: string) => {
    if (!newOption.value || !newOption.label) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const optionData: any = {
        value: newOption.value.toLowerCase().replace(/\s+/g, "_"),
        label: newOption.label,
        order: 0,
      };

      if (fieldType === "color" && newOption.colorValue) {
        optionData.colorValue = newOption.colorValue;
      }

      await api.post(`/settings/product-fields/${fieldId}/options`, optionData);

      toast.success("Option added successfully");
      setNewOption({ value: "", label: "", colorValue: "" });
      setAddingOption(null);

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add option");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOption = async (
    fieldId: string,
    optionId: string,
    updates: any
  ) => {
    setLoading(true);
    try {
      await api.put(
        `/settings/product-fields/${fieldId}/options/${optionId}`,
        updates
      );

      toast.success("Option updated successfully");
      setEditingOption(null);
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    } catch (error) {
      toast.error("Failed to update option");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOption = async (fieldId: string, optionId: string) => {
    if (!confirm("Are you sure you want to delete this option?")) return;

    setLoading(true);
    try {
      await api.delete(
        `/settings/product-fields/${fieldId}/options/${optionId}`
      );

      toast.success("Option deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
    } catch (error) {
      toast.error("Failed to delete option");
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (variantFields.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Variant Attributes</DialogTitle>
            <DialogDescription>
              Manage options for size, color, and variant fields
            </DialogDescription>
          </DialogHeader>
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">
              No variant fields are enabled.
            </p>
            <p className="text-sm text-muted-foreground">
              Please enable Size, Color, Variant, Weight, or Volume fields in the Product Fields
              tab first.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b shrink-0">
          <DialogTitle className="text-2xl">Manage Variant Attributes</DialogTitle>
          <DialogDescription>
            Manage options for size, color, variant, weight, and volume fields used in product
            variations
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue={variantFields[0]?.fieldKey} className="flex-1 flex flex-col min-h-0">
          <div className="px-6 pt-4 shrink-0">
            <TabsList className="w-full justify-start">
              {variantFields.map((field: any) => (
                <TabsTrigger
                  key={field._id}
                  value={field.fieldKey}
                  className="gap-2"
                >
                  {fieldIcons[field.fieldKey as keyof typeof fieldIcons]}
                  {fieldNames[field.fieldKey as keyof typeof fieldNames]}
                  <Badge variant="secondary" className="ml-2">
                    {field.options?.filter((opt: any) => opt.isActive).length ||
                      0}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {variantFields.map((field: any) => (
            <TabsContent
              key={field._id}
              value={field.fieldKey}
              className="flex-1 overflow-hidden m-0 p-0"
            >
              <ScrollArea className="h-full">
                <div className="px-6 py-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>{field.fieldName}</CardTitle>
                        <CardDescription>
                          Manage {field.fieldName.toLowerCase()} options for
                          product variants
                        </CardDescription>
                      </div>
                      <Badge
                        variant={field.isEnabled ? "default" : "secondary"}
                      >
                        {field.isEnabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Add new option form */}
                    {addingOption === field._id ? (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">
                            Add New Option
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                              <Label htmlFor="value">Value</Label>
                              <Input
                                id="value"
                                placeholder={
                                  field.fieldKey === "size"
                                    ? "e.g., small, medium, large"
                                    : field.fieldKey === "color"
                                    ? "e.g., red, blue, green"
                                    : field.fieldKey === "weight"
                                    ? "e.g., 100g, 500g, 1kg"
                                    : field.fieldKey === "volume"
                                    ? "e.g., 250ml, 500ml, 1l"
                                    : "e.g., 128gb, cotton, standard"
                                }
                                value={newOption.value}
                                onChange={(e) =>
                                  setNewOption({
                                    ...newOption,
                                    value: e.target.value,
                                  })
                                }
                                onKeyPress={(e) => {
                                  if (e.key === "Enter" && !loading) {
                                    e.preventDefault();
                                    handleAddOption(field._id, field.fieldType);
                                  }
                                }}
                                disabled={loading}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="label">Display Label</Label>
                              <Input
                                id="label"
                                placeholder={
                                  field.fieldKey === "size"
                                    ? "e.g., Small, Medium, Large"
                                    : field.fieldKey === "color"
                                    ? "e.g., Red, Blue, Green"
                                    : field.fieldKey === "weight"
                                    ? "e.g., 100 grams, 500 grams, 1 Kilogram"
                                    : field.fieldKey === "volume"
                                    ? "e.g., 250 ml, 500 ml, 1 Liter"
                                    : "e.g., 128 GB, Cotton, Standard"
                                }
                                value={newOption.label}
                                onChange={(e) =>
                                  setNewOption({
                                    ...newOption,
                                    label: e.target.value,
                                  })
                                }
                                onKeyPress={(e) => {
                                  if (e.key === "Enter" && !loading) {
                                    e.preventDefault();
                                    handleAddOption(field._id, field.fieldType);
                                  }
                                }}
                                disabled={loading}
                              />
                            </div>
                          </div>
                          {field.fieldType === "color" && (
                            <div className="space-y-2">
                              <Label htmlFor="color">Color</Label>
                              <div className="flex gap-2">
                                <div
                                  className="w-10 h-10 rounded border-2 relative overflow-hidden cursor-pointer"
                                  style={{
                                    backgroundColor:
                                      newOption.colorValue || "#000000",
                                    borderColor:
                                      newOption.colorValue === "#FFFFFF"
                                        ? "#e5e5e5"
                                        : newOption.colorValue || "#000000",
                                  }}
                                >
                                  <input
                                    type="color"
                                    value={newOption.colorValue || "#000000"}
                                    onChange={(e) =>
                                      setNewOption({
                                        ...newOption,
                                        colorValue: e.target.value,
                                      })
                                    }
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                    disabled={loading}
                                  />
                                </div>
                                <Input
                                  value={newOption.colorValue}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    if (value.match(/^#[0-9A-Fa-f]{0,6}$/)) {
                                      setNewOption({
                                        ...newOption,
                                        colorValue: value,
                                      });
                                    }
                                  }}
                                  placeholder="#000000"
                                  className="flex-1"
                                  disabled={loading}
                                />
                              </div>
                            </div>
                          )}
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              onClick={() => {
                                setAddingOption(null);
                                setNewOption({
                                  value: "",
                                  label: "",
                                  colorValue: "",
                                });
                              }}
                              disabled={loading}
                            >
                              Cancel
                            </Button>
                            <Button
                              onClick={() =>
                                handleAddOption(field._id, field.fieldType)
                              }
                              disabled={
                                !newOption.value || !newOption.label || loading
                              }
                            >
                              {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <Plus className="h-4 w-4 mr-2" />
                                  Add Option
                                </>
                              )}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      <Button
                        onClick={() => setAddingOption(field._id)}
                        className="w-full"
                        variant="outline"
                        disabled={loading}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add New Option
                      </Button>
                    )}

                    {/* Options list */}
                    {field.options && field.options.length > 0 ? (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">
                            Current Options
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                {field.fieldType === "color" && (
                                  <TableHead className="w-[50px]">
                                    Preview
                                  </TableHead>
                                )}
                                <TableHead>Value</TableHead>
                                <TableHead>Label</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                  Actions
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {field.options
                                .sort((a: any, b: any) => a.order - b.order)
                                .map((option: any) => (
                                  <TableRow key={option._id}>
                                    {field.fieldType === "color" && (
                                      <TableCell>
                                        <div
                                          className="w-8 h-8 rounded border-2"
                                          style={{
                                            backgroundColor:
                                              option.colorValue || "#000000",
                                            borderColor:
                                              option.colorValue === "#FFFFFF"
                                                ? "#e5e5e5"
                                                : option.colorValue ||
                                                  "#000000",
                                          }}
                                          title={option.colorValue}
                                        />
                                      </TableCell>
                                    )}
                                    <TableCell>
                                      {editingOption?._id === option._id ? (
                                        <Input
                                          value={editingOption.value}
                                          onChange={(e) =>
                                            setEditingOption({
                                              ...editingOption,
                                              value: e.target.value,
                                            })
                                          }
                                          disabled={loading}
                                          className="h-8"
                                        />
                                      ) : (
                                        <code className="text-sm">
                                          {option.value}
                                        </code>
                                      )}
                                    </TableCell>
                                    <TableCell>
                                      {editingOption?._id === option._id ? (
                                        <Input
                                          value={editingOption.label}
                                          onChange={(e) =>
                                            setEditingOption({
                                              ...editingOption,
                                              label: e.target.value,
                                            })
                                          }
                                          disabled={loading}
                                          className="h-8"
                                        />
                                      ) : (
                                        <span className="font-medium">
                                          {option.label}
                                        </span>
                                      )}
                                    </TableCell>
                                    <TableCell>
                                      {editingOption?._id === option._id ? (
                                        <Switch
                                          checked={editingOption.isActive}
                                          onCheckedChange={(checked) =>
                                            setEditingOption({
                                              ...editingOption,
                                              isActive: checked,
                                            })
                                          }
                                          disabled={loading}
                                        />
                                      ) : (
                                        <Badge
                                          variant={
                                            option.isActive
                                              ? "default"
                                              : "secondary"
                                          }
                                        >
                                          {option.isActive
                                            ? "Active"
                                            : "Inactive"}
                                        </Badge>
                                      )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      {editingOption?._id === option._id ? (
                                        <div className="flex justify-end gap-2">
                                          <Button
                                            size="sm"
                                            variant="default"
                                            onClick={() =>
                                              handleUpdateOption(
                                                field._id,
                                                option._id,
                                                {
                                                  value: editingOption.value,
                                                  label: editingOption.label,
                                                  isActive:
                                                    editingOption.isActive,
                                                  colorValue:
                                                    editingOption.colorValue,
                                                }
                                              )
                                            }
                                            disabled={loading}
                                          >
                                            {loading ? (
                                              <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                              "Save"
                                            )}
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              setEditingOption(null)
                                            }
                                            disabled={loading}
                                          >
                                            Cancel
                                          </Button>
                                        </div>
                                      ) : (
                                        <div className="flex justify-end gap-1">
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() =>
                                              setEditingOption({
                                                ...option,
                                                _id: option._id,
                                              })
                                            }
                                            disabled={loading}
                                          >
                                            <Edit className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() =>
                                              handleDeleteOption(
                                                field._id,
                                                option._id
                                              )
                                            }
                                            disabled={loading}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    ) : (
                      <Card>
                        <CardContent className="py-8">
                          <div className="text-center text-muted-foreground">
                            <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                            <p>No options configured for this field yet.</p>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </CardContent>
                </Card>
                </div>
              </ScrollArea>
            </TabsContent>
          ))}
        </Tabs>

        <div className="p-6 pt-4 border-t bg-gray-50 dark:bg-gray-900/50 shrink-0">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              These options are used for product variants and are managed
              through product fields.
            </p>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
