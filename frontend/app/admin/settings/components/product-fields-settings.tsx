// app/admin/settings/components/product-fields-settings.tsx
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { Loader2, RefreshCw, Settings2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { applyDependencies } from "@/lib/field-dependencies";

// Import components and types
import { ProductField } from "./product-fields/types";
import { fieldCategories } from "./product-fields/constants";
import { FieldsList } from "./product-fields/fields-list";
import { OptionsDialog } from "./product-fields/options-dialog";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";

export function ProductFieldsSettings() {
  const queryClient = useQueryClient();
  const [fields, setFields] = useState<ProductField[]>([]);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [managingOptions, setManagingOptions] = useState<ProductField | null>(
    null
  );
  const { toast } = useToast();

  useEffect(() => {
    fetchFields();
  }, []);

  const fetchFields = async () => {
    try {
      const response = await api.get("/settings/product-fields");
      console.log("Fetched fields:", response.data.fields); // Debug log
      setFields(response.data.fields || []);
    } catch (error) {
      console.error("Error fetching fields:", error);
      toast({
        title: "Error",
        description: "Failed to fetch product fields",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const initializeFields = async () => {
    setInitializing(true);
    try {
      const response = await api.post("/settings/product-fields/initialize");
      console.log("Initialize response:", response.data); // Debug log

      // Fetch fields again after initialization
      await fetchFields();

      toast({
        title: "Success",
        description: "Product fields initialized successfully",
      });
    } catch (error) {
      console.error("Error initializing fields:", error);
      toast({
        title: "Error",
        description: "Failed to initialize fields",
        variant: "destructive",
      });
    } finally {
      setInitializing(false);
    }
  };

  const toggleFieldStatus = async (fieldId: string, isEnabled: boolean) => {
    setUpdating(fieldId);
    try {
      // Find the field being toggled
      const toggledField = fields.find((f) => f._id === fieldId);
      if (!toggledField) return;

      // Get current enabled field keys
      const enabledFieldKeys = fields
        .filter((f) => f.isEnabled)
        .map((f) => f.fieldKey);

      // Apply dependency logic
      const updatedFieldKeys = applyDependencies(
        toggledField.fieldKey,
        isEnabled,
        enabledFieldKeys
      );

      // Update main field
      await api.put(`/settings/product-fields/${fieldId}/status`, {
        isEnabled,
      });

      // Update dependent fields if needed
      const dependentUpdates: Promise<any>[] = [];
      fields.forEach((field) => {
        const shouldBeEnabled = updatedFieldKeys.includes(field.fieldKey);
        if (field.isEnabled !== shouldBeEnabled && field._id !== fieldId) {
          dependentUpdates.push(
            api.put(`/settings/product-fields/${field._id}/status`, {
              isEnabled: shouldBeEnabled,
            })
          );
        }
      });

      // Wait for all dependent updates
      if (dependentUpdates.length > 0) {
        await Promise.all(dependentUpdates);
      }

      // Update local state for all affected fields
      setFields(
        fields.map((field) => {
          const shouldBeEnabled = updatedFieldKeys.includes(field.fieldKey);
          return { ...field, isEnabled: shouldBeEnabled };
        })
      );

      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-store-settings"] });
      queryClient.invalidateQueries({ queryKey: ["product-fields"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-stats"] });

      toast({
        title: "Success",
        description: `Field ${isEnabled ? "enabled" : "disabled"} successfully${
          dependentUpdates.length > 0
            ? ` (${dependentUpdates.length} dependent field${
                dependentUpdates.length > 1 ? "s" : ""
              } updated)`
            : ""
        }`,
      });
    } catch (error) {
      console.error("Error updating field status:", error);
      toast({
        title: "Error",
        description: "Failed to update field status",
        variant: "destructive",
      });
    } finally {
      setUpdating(null);
    }
  };

  const getCategoryFields = (categoryId: string) => {
    const category = fieldCategories.find((cat) => cat.id === categoryId);
    if (!category) {
      console.log(`Category ${categoryId} not found`);
      return [];
    }

    const categoryFields = fields.filter((field) => {
      const isInCategory = category.fields.includes(field.fieldKey);
      if (!isInCategory && categoryId === "descriptions") {
        console.log(
          `Field ${field.fieldKey} not matching for descriptions category`
        );
      }
      return isInCategory;
    });

    console.log(
      `Found ${categoryFields.length} fields for ${categoryId}:`,
      categoryFields.map((f) => f.fieldKey)
    );

    return categoryFields;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Show initialization prompt if no fields exist
  if (fields.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center">
            <Settings2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No Fields Configured</h3>
            <p className="text-muted-foreground mb-4">
              Initialize default product fields to get started
            </p>
            <Button onClick={initializeFields} disabled={initializing}>
              {initializing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Initializing...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Initialize Default Fields
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Product Field Management</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Configure which fields are available when creating or editing
                products
              </p>
            </div>
            <div className="flex gap-2">
              {/* Only show initialize button if fields exist but might need refresh */}
              {fields.length > 0 && fields.length < 10 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={initializeFields}
                  disabled={initializing}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Re-initialize
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={fetchFields}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full space-y-4">
            {fieldCategories.map((category) => {
              const categoryFields = getCategoryFields(category.id);

              // Skip empty categories
              if (categoryFields.length === 0 && category.id !== "core") {
                return null;
              }

              return (
                <AccordionItem
                  key={category.id}
                  value={category.id}
                  className="border rounded-lg"
                >
                  <AccordionTrigger className="px-4 hover:no-underline">
                    <div className="flex items-center gap-3">
                      <div className={cn("p-2 rounded-lg", category.bgColor)}>
                        {category.icon}
                      </div>
                      <div className="text-left">
                        <h3 className="font-semibold">{category.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {category.description}
                        </p>
                      </div>
                      <Badge variant="secondary" className="ml-auto mr-2">
                        {categoryFields.length} fields
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4">
                    <FieldsList
                      fields={categoryFields}
                      onToggle={toggleFieldStatus}
                      updating={updating}
                      onManageOptions={setManagingOptions}
                    />
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </CardContent>
      </Card>

      {/* Options Management Dialog */}
      {managingOptions && (
        <OptionsDialog
          field={managingOptions}
          onClose={() => setManagingOptions(null)}
          onUpdate={(updatedField) => {
            // Update the fields array with the updated field
            setFields((prevFields) =>
              prevFields.map((f) =>
                f._id === updatedField._id ? updatedField : f
              )
            );
          }}
        />
      )}
    </div>
  );
}
