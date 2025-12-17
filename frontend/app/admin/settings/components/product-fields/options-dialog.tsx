// app/admin/settings/components/product-fields/options-dialog.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { Plus, Edit, Trash2, Palette, Loader2 } from "lucide-react";
import { ProductField, FieldOption } from "./types";

interface OptionsDialogProps {
  field: ProductField;
  onClose: () => void;
  onUpdate: (field: ProductField) => void;
}

export function OptionsDialog({
  field,
  onClose,
  onUpdate,
}: OptionsDialogProps) {
  const [options, setOptions] = useState(field.options || []);
  const [newOption, setNewOption] = useState({
    value: "",
    label: "",
    colorValue: field.fieldType === "color" ? "#000000" : undefined,
  });
  const [loading, setLoading] = useState(false);
  const [editingOption, setEditingOption] = useState<FieldOption | null>(null);
  const { toast } = useToast();

  const isColorField = field.fieldType === "color";

  const addOption = async () => {
    if (!newOption.value || !newOption.label) {
      toast({
        title: "Error",
        description: "Both value and label are required",
        variant: "destructive",
      });
      return;
    }

    // Check for duplicate values
    if (options.some((opt) => opt.value === newOption.value)) {
      toast({
        title: "Error",
        description: "An option with this value already exists",
        variant: "destructive",
      });
      return;
    }

    // Additional validation for color fields
    if (isColorField && !newOption.colorValue) {
      toast({
        title: "Error",
        description: "Color value is required",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const optionData = {
        value: newOption.value.toLowerCase().replace(/\s+/g, "_"),
        label: newOption.label,
        order: options.length,
        ...(isColorField && { colorValue: newOption.colorValue }),
      };

      const response = await api.post(
        `/settings/product-fields/${field._id}/options`,
        optionData
      );

      // Update local state with new options
      setOptions(response.data.field.options);

      // Reset form for next option
      setNewOption({
        value: "",
        label: "",
        colorValue: isColorField ? "#000000" : undefined,
      });

      // Notify parent component without causing dialog to close
      // Create a new field object to avoid reference issues
      const updatedField = {
        ...field,
        options: response.data.field.options,
      };
      onUpdate(updatedField);

      toast({
        title: "Success",
        description: "Option added successfully",
      });

      // Focus back on the value input for quick entry of multiple options
      setTimeout(() => {
        const valueInput = document.querySelector(
          'input[placeholder*="name"]'
        ) as HTMLInputElement;
        valueInput?.focus();
      }, 100);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add option",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateOption = async (
    optionId: string,
    updates: Partial<FieldOption>
  ) => {
    setLoading(true);
    try {
      const response = await api.put(
        `/settings/product-fields/${field._id}/options/${optionId}`,
        updates
      );

      setOptions(response.data.field.options);
      setEditingOption(null);

      // Update parent with new field data
      const updatedField = {
        ...field,
        options: response.data.field.options,
      };
      onUpdate(updatedField);

      toast({
        title: "Success",
        description: "Option updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update option",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteOption = async (optionId: string) => {
    if (!confirm("Are you sure you want to delete this option?")) return;

    setLoading(true);
    try {
      const response = await api.delete(
        `/settings/product-fields/${field._id}/options/${optionId}`
      );

      // Update local state
      const updatedOptions = options.filter((opt) => opt._id !== optionId);
      setOptions(updatedOptions);

      // Update parent
      const updatedField = {
        ...field,
        options: updatedOptions,
      };
      onUpdate(updatedField);

      toast({
        title: "Success",
        description: "Option deleted successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete option",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handler for closing dialog
  const handleClose = () => {
    // Reset any editing state before closing
    setEditingOption(null);
    onClose();
  };

  const activeOptions = options.filter((opt) => opt.isActive);
  const inactiveOptions = options.filter((opt) => !opt.isActive);

  return (
    <Dialog open={true} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>
            Manage {isColorField ? "Color" : ""} Options for {field.fieldName}
            <Badge className="ml-2" variant="outline">
              {activeOptions.length} active, {inactiveOptions.length} inactive
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 px-1">
          {/* Add New Option */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Add New {isColorField ? "Color" : ""} Option
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Input
                    placeholder={
                      isColorField
                        ? "Color name (e.g., 'red')"
                        : "Value (e.g., 'small')"
                    }
                    value={newOption.value}
                    onChange={(e) =>
                      setNewOption({ ...newOption, value: e.target.value })
                    }
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && !loading) {
                        e.preventDefault();
                        addOption();
                      }
                    }}
                    disabled={loading}
                  />
                </div>
                <div className="flex-1">
                  <Input
                    placeholder={
                      isColorField
                        ? "Display Label (e.g., 'Red')"
                        : "Display Label (e.g., 'Small')"
                    }
                    value={newOption.label}
                    onChange={(e) =>
                      setNewOption({ ...newOption, label: e.target.value })
                    }
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && !loading) {
                        e.preventDefault();
                        addOption();
                      }
                    }}
                    disabled={loading}
                  />
                </div>
                {isColorField && (
                  <div className="flex items-center gap-2">
                    <div
                      className="w-10 h-10 rounded border-2 cursor-pointer relative overflow-hidden"
                      style={{
                        backgroundColor: newOption.colorValue,
                        borderColor:
                          newOption.colorValue === "#FFFFFF"
                            ? "#e5e5e5"
                            : newOption.colorValue,
                      }}
                    >
                      <input
                        type="color"
                        value={newOption.colorValue}
                        onChange={(e) =>
                          setNewOption({
                            ...newOption,
                            colorValue: e.target.value,
                          })
                        }
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={loading}
                      />
                    </div>
                    <Input
                      placeholder="#000000"
                      value={newOption.colorValue}
                      onChange={(e) => {
                        const value = e.target.value;
                        // Basic hex validation
                        if (value.match(/^#[0-9A-Fa-f]{0,6}$/)) {
                          setNewOption({
                            ...newOption,
                            colorValue: value,
                          });
                        }
                      }}
                      className="w-28"
                      disabled={loading}
                    />
                  </div>
                )}
                <Button
                  onClick={addOption}
                  disabled={loading || !newOption.value || !newOption.label}
                  type="button"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-1" />
                      Add {isColorField ? "Color" : "Option"}
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Rest of the component remains the same... */}
          {/* Options List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Current {isColorField ? "Colors" : "Options"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {options.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-2">
                    No {isColorField ? "colors" : "options"} added yet
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Add {isColorField ? "colors" : "options"} that users can
                    select when creating products
                  </p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {isColorField && (
                          <TableHead className="w-[60px]">Color</TableHead>
                        )}
                        <TableHead
                          className={isColorField ? "w-[25%]" : "w-[30%]"}
                        >
                          Value
                        </TableHead>
                        <TableHead
                          className={isColorField ? "w-[25%]" : "w-[30%]"}
                        >
                          Label
                        </TableHead>
                        {isColorField && (
                          <TableHead className="w-[120px]">Hex Value</TableHead>
                        )}
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {options.map((option, index) => (
                        <TableRow key={option._id}>
                          {editingOption?._id === option._id ? (
                            <>
                              {isColorField && (
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="w-8 h-8 rounded border-2 cursor-pointer relative overflow-hidden"
                                      style={{
                                        backgroundColor:
                                          editingOption.colorValue || "#000000",
                                        borderColor:
                                          editingOption.colorValue === "#FFFFFF"
                                            ? "#e5e5e5"
                                            : editingOption.colorValue,
                                      }}
                                    >
                                      <input
                                        type="color"
                                        value={
                                          editingOption.colorValue || "#000000"
                                        }
                                        onChange={(e) =>
                                          setEditingOption({
                                            ...editingOption,
                                            colorValue: e.target.value,
                                          })
                                        }
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                      />
                                    </div>
                                  </div>
                                </TableCell>
                              )}
                              <TableCell>
                                <Input
                                  value={editingOption.value}
                                  onChange={(e) =>
                                    setEditingOption({
                                      ...editingOption,
                                      value: e.target.value,
                                    })
                                  }
                                  className="h-8"
                                />
                              </TableCell>
                              <TableCell>
                                <Input
                                  value={editingOption.label}
                                  onChange={(e) =>
                                    setEditingOption({
                                      ...editingOption,
                                      label: e.target.value,
                                    })
                                  }
                                  className="h-8"
                                />
                              </TableCell>
                              {isColorField && (
                                <TableCell>
                                  <Input
                                    value={editingOption.colorValue || ""}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      if (value.match(/^#[0-9A-Fa-f]{0,6}$/)) {
                                        setEditingOption({
                                          ...editingOption,
                                          colorValue: value,
                                        });
                                      }
                                    }}
                                    className="h-8 font-mono text-xs"
                                  />
                                </TableCell>
                              )}
                              <TableCell>
                                <Switch
                                  checked={editingOption.isActive}
                                  onCheckedChange={(checked) =>
                                    setEditingOption({
                                      ...editingOption,
                                      isActive: checked,
                                    })
                                  }
                                />
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex gap-1 justify-end">
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      updateOption(option._id, editingOption)
                                    }
                                    disabled={loading}
                                  >
                                    Save
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setEditingOption(null)}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </TableCell>
                            </>
                          ) : (
                            <>
                              {isColorField && (
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="w-8 h-8 rounded border-2"
                                      style={{
                                        backgroundColor:
                                          option.colorValue || "#000000",
                                        borderColor:
                                          option.colorValue === "#FFFFFF"
                                            ? "#e5e5e5"
                                            : option.colorValue,
                                      }}
                                      title={option.colorValue || "#000000"}
                                    />
                                  </div>
                                </TableCell>
                              )}
                              <TableCell>
                                <code className="px-2 py-1 bg-muted rounded text-sm">
                                  {option.value}
                                </code>
                              </TableCell>
                              <TableCell className="font-medium">
                                {option.label}
                              </TableCell>
                              {isColorField && (
                                <TableCell>
                                  <code className="font-mono text-xs">
                                    {option.colorValue || "N/A"}
                                  </code>
                                </TableCell>
                              )}
                              <TableCell>
                                <Badge
                                  variant={
                                    option.isActive ? "default" : "secondary"
                                  }
                                >
                                  {option.isActive ? "Active" : "Inactive"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex gap-1 justify-end">
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => setEditingOption(option)}
                                    disabled={loading}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => deleteOption(option._id)}
                                    disabled={loading}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
