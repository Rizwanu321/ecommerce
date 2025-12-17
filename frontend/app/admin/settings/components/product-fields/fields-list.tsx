// app/admin/settings/components/product-fields/fields-list.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Settings2, Link } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductField } from "./types";
import { fieldTypeIcons, fieldTypesWithOptions } from "./constants";
import {
  hasFieldDependency,
  getFieldDependency,
  canToggleField,
} from "@/lib/field-dependencies";

interface FieldsListProps {
  fields: ProductField[];
  onToggle: (id: string, enabled: boolean) => void;
  updating: string | null;
  onManageOptions: (field: ProductField) => void;
}

export function FieldsList({
  fields,
  onToggle,
  updating,
  onManageOptions,
}: FieldsListProps) {
  if (fields.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No fields available in this category</p>
      </div>
    );
  }

  // Get all enabled field keys
  const enabledFieldKeys = fields
    .filter((f) => f.isEnabled)
    .map((f) => f.fieldKey);

  return (
    <div className="space-y-3">
      {fields.map((field) => {
        const hasOptions = fieldTypesWithOptions.includes(field.fieldType);
        const hasDependency = hasFieldDependency(field.fieldKey);
        const dependency = getFieldDependency(field.fieldKey);
        const canToggle = canToggleField(field.fieldKey, enabledFieldKeys);
        
        // Check if dependency field is enabled
        const dependencyField = dependency
          ? fields.find((f) => f.fieldKey === dependency.dependsOn)
          : null;
        const isDependencyEnabled = dependencyField?.isEnabled || false;

        return (
          <div
            key={field._id}
            className={cn(
              "flex items-center justify-between p-4 rounded-lg border transition-colors",
              field.isEnabled ? "bg-background" : "bg-muted/50",
              hasDependency && !canToggle && "opacity-75"
            )}
          >
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <span className="text-2xl flex-shrink-0">
                {fieldTypeIcons[field.fieldType] || "📝"}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Label className="text-base font-medium">
                    {field.fieldName}
                  </Label>
                  <Badge
                    variant={field.isRequired ? "destructive" : "secondary"}
                    className="text-xs"
                  >
                    {field.isRequired ? "Required" : "Optional"}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {field.fieldType}
                  </Badge>
                  {!field.isEnabled && (
                    <Badge variant="secondary" className="text-xs">
                      Disabled
                    </Badge>
                  )}
                  {hasDependency && dependency && (
                    <Badge
                      variant="outline"
                      className="text-xs border-blue-300 text-blue-700 bg-blue-50"
                    >
                      <Link className="h-3 w-3 mr-1" />
                      {dependency.label}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Field key:{" "}
                  <code className="px-1 py-0.5 bg-muted rounded text-xs">
                    {field.fieldKey}
                  </code>
                </p>
                {field.helpText && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {field.helpText}
                  </p>
                )}
                {hasDependency && dependency && (
                  <p className="text-xs text-blue-600 mt-1 font-medium">
                    ⚠️ This field is automatically controlled by the "{dependencyField?.fieldName || dependency.dependsOn.toUpperCase()}" field
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-4">
              {hasOptions && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onManageOptions(field)}
                  disabled={!field.isEnabled}
                >
                  <Settings2 className="h-4 w-4 mr-1" />
                  {field.fieldType === "color" ? "Colors" : "Options"}
                  {field.options && field.options.length > 0 && (
                    <Badge variant="secondary" className="ml-1">
                      {field.options.filter((o) => o.isActive).length}
                    </Badge>
                  )}
                </Button>
              )}
              <Switch
                checked={field.isEnabled}
                onCheckedChange={(checked) => onToggle(field._id, checked)}
                disabled={updating === field._id || (hasDependency && !canToggle)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
