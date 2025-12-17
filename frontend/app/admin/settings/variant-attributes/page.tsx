// frontend/app/admin/settings/variant-attributes/page.tsx
"use client";

import { useState } from "react";
import { useVariantAttributes } from "@/hooks/use-variant-attributes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Palette, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AttributeOption {
  value: string;
  label: string;
  colorHex?: string;
  order: number;
  isActive: boolean;
}

interface VariantAttribute {
  _id: string;
  attributeKey: string;
  attributeName: string;
  options: AttributeOption[];
  isEnabled: boolean;
  order: number;
}

export default function VariantAttributesPage() {
  const {
    data: attributesData,
    isLoading,
    error,
    refetch,
  } = useVariantAttributes();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isOptionDialogOpen, setIsOptionDialogOpen] = useState(false);
  const [selectedAttribute, setSelectedAttribute] =
    useState<VariantAttribute | null>(null);
  const [newOption, setNewOption] = useState({
    value: "",
    label: "",
    colorHex: "",
  });
  const [newAttribute, setNewAttribute] = useState({
    attributeKey: "",
    attributeName: "",
  });

  // Ensure attributes is always an array
  const attributes = Array.isArray(attributesData) ? attributesData : [];

  const handleAddAttribute = async () => {
    try {
      await api.post("/settings/variant-attributes", newAttribute);
      toast.success("Attribute added successfully");
      setIsAddDialogOpen(false);
      setNewAttribute({ attributeKey: "", attributeName: "" });
      refetch();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add attribute");
    }
  };

  const handleToggleAttribute = async (id: string, isEnabled: boolean) => {
    try {
      await api.patch(`/settings/variant-attributes/${id}`, { isEnabled });
      toast.success(isEnabled ? "Attribute enabled" : "Attribute disabled");
      refetch();
    } catch (error) {
      toast.error("Failed to update attribute");
    }
  };

  const handleAddOption = async () => {
    if (!selectedAttribute || !newOption.value || !newOption.label) return;

    try {
      await api.post(
        `/settings/variant-attributes/${selectedAttribute._id}/options`,
        newOption
      );
      toast.success("Option added successfully");
      setNewOption({ value: "", label: "", colorHex: "" });
      setIsOptionDialogOpen(false);
      refetch();
    } catch (error) {
      toast.error("Failed to add option");
    }
  };

  const handleDeleteOption = async (
    attributeId: string,
    optionValue: string
  ) => {
    try {
      await api.delete(
        `/settings/variant-attributes/${attributeId}/options/${optionValue}`
      );
      toast.success("Option deleted");
      refetch();
    } catch (error) {
      toast.error("Failed to delete option");
    }
  };

  const initializeDefaults = async () => {
    try {
      await api.post("/settings/variant-attributes/initialize-defaults");
      toast.success("Default attributes initialized");
      refetch();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Failed to initialize defaults"
      );
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert variant="destructive">
          <AlertDescription>
            Error loading variant attributes. Please try refreshing the page.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Variant Attributes</h1>
          <p className="text-muted-foreground mt-1">
            Manage product variant attributes like size, color, and storage
          </p>
        </div>
        <div className="flex gap-2">
          {attributes.length === 0 && (
            <Button onClick={initializeDefaults} variant="outline">
              Initialize Defaults
            </Button>
          )}
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Attribute
          </Button>
        </div>
      </div>

      {attributes.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              No variant attributes configured yet.
            </p>
            <Button onClick={initializeDefaults}>
              Initialize Default Attributes
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {attributes.map((attribute: VariantAttribute) => (
            <Card key={attribute._id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{attribute.attributeName}</CardTitle>
                    <CardDescription>
                      Key: {attribute.attributeKey}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={attribute.isEnabled}
                      onCheckedChange={(checked) =>
                        handleToggleAttribute(attribute._id, checked)
                      }
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedAttribute(attribute);
                        setIsOptionDialogOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Option
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {attribute.options && attribute.options.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Value</TableHead>
                        <TableHead>Label</TableHead>
                        {attribute.attributeKey === "color" && (
                          <TableHead>Color</TableHead>
                        )}
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attribute.options
                        .sort((a, b) => a.order - b.order)
                        .map((option) => (
                          <TableRow key={option.value}>
                            <TableCell className="font-mono">
                              {option.value}
                            </TableCell>
                            <TableCell>{option.label}</TableCell>
                            {attribute.attributeKey === "color" && (
                              <TableCell>
                                {option.colorHex && (
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="w-6 h-6 rounded border"
                                      style={{
                                        backgroundColor: option.colorHex,
                                      }}
                                    />
                                    <span className="text-xs text-muted-foreground">
                                      {option.colorHex}
                                    </span>
                                  </div>
                                )}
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
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  handleDeleteOption(
                                    attribute._id,
                                    option.value
                                  )
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    No options added yet
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Attribute Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Attribute</DialogTitle>
            <DialogDescription>
              Create a new variant attribute for your products
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="key">Attribute Key</Label>
              <Input
                id="key"
                value={newAttribute.attributeKey}
                onChange={(e) =>
                  setNewAttribute({
                    ...newAttribute,
                    attributeKey: e.target.value
                      .toLowerCase()
                      .replace(/\s+/g, ""),
                  })
                }
                placeholder="e.g., size, color, storage"
              />
              <p className="text-xs text-muted-foreground mt-1">
                This will be used internally (no spaces allowed)
              </p>
            </div>
            <div>
              <Label htmlFor="name">Attribute Name</Label>
              <Input
                id="name"
                value={newAttribute.attributeName}
                onChange={(e) =>
                  setNewAttribute({
                    ...newAttribute,
                    attributeName: e.target.value,
                  })
                }
                placeholder="e.g., Size, Color, Storage Capacity"
              />
              <p className="text-xs text-muted-foreground mt-1">
                This will be displayed to users
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsAddDialogOpen(false);
                setNewAttribute({ attributeKey: "", attributeName: "" });
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddAttribute}
              disabled={
                !newAttribute.attributeKey || !newAttribute.attributeName
              }
            >
              Add Attribute
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Option Dialog */}
      <Dialog open={isOptionDialogOpen} onOpenChange={setIsOptionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Add Option to {selectedAttribute?.attributeName}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="value">Value</Label>
              <Input
                id="value"
                value={newOption.value}
                onChange={(e) =>
                  setNewOption({
                    ...newOption,
                    value: e.target.value.toLowerCase().replace(/\s+/g, ""),
                  })
                }
                placeholder="e.g., small, blue, 128gb"
              />
            </div>
            <div>
              <Label htmlFor="label">Display Label</Label>
              <Input
                id="label"
                value={newOption.label}
                onChange={(e) =>
                  setNewOption({ ...newOption, label: e.target.value })
                }
                placeholder="e.g., Small, Blue, 128 GB"
              />
            </div>
            {selectedAttribute?.attributeKey === "color" && (
              <div>
                <Label htmlFor="color">Color Hex</Label>
                <div className="flex gap-2">
                  <Input
                    id="color"
                    type="color"
                    value={newOption.colorHex || "#000000"}
                    onChange={(e) =>
                      setNewOption({ ...newOption, colorHex: e.target.value })
                    }
                    className="w-20"
                  />
                  <Input
                    value={newOption.colorHex}
                    onChange={(e) =>
                      setNewOption({ ...newOption, colorHex: e.target.value })
                    }
                    placeholder="#000000"
                  />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsOptionDialogOpen(false);
                setNewOption({ value: "", label: "", colorHex: "" });
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddOption}
              disabled={!newOption.value || !newOption.label}
            >
              Add Option
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
