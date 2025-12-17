// frontend/app/admin/products/components/improved-dynamic-field.tsx
"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { MultiSelect } from "@/components/ui/multi-select";
import { ImprovedMultipleTextField } from "./multiple-text-field";
import { cn } from "@/lib/utils";
import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Palette } from "lucide-react";

interface ImprovedDynamicFieldProps {
  field: any;
  form: any;
  className?: string;
}

export function ImprovedDynamicField({
  field,
  form,
  className,
}: ImprovedDynamicFieldProps) {
  const fieldKey = field.fieldKey;

  // Get current value to help with conditional rendering
  const currentValue = form.watch(fieldKey);

  const renderFieldLabel = () => (
    <div className="flex items-center gap-2">
      <FormLabel className="text-sm font-medium">
        {field.fieldName}
        {field.isRequired && <span className="text-destructive ml-1">*</span>}
      </FormLabel>

      {/* Field type indicator */}
      <Badge variant="outline" className="text-xs px-1.5 py-0">
        {field.fieldType}
        {field.allowMultiple && " []"}
      </Badge>

      {/* Help text tooltip */}
      {field.helpText && (
        <div className="group relative">
          <Info className="h-3 w-3 text-muted-foreground cursor-help" />
          <div className="absolute left-0 top-5 z-50 hidden group-hover:block">
            <div className="bg-popover border rounded-md p-2 text-xs text-popover-foreground shadow-md max-w-xs">
              {field.helpText}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Handle multiple text fields (array of strings)
  if (field.fieldType === "text" && field.allowMultiple) {
    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <FormControl>
              <ImprovedMultipleTextField
                field={field}
                value={formField.value || []}
                onChange={(value) => {
                  // Ensure we always pass an array
                  formField.onChange(Array.isArray(value) ? value : []);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  if (field.fieldType === "color") {
    const activeOptions =
      field.options?.filter((option: any) => option.isActive) || [];

    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <FormControl>
              <MultiSelect
                options={activeOptions
                  .sort((a: any, b: any) => a.order - b.order)
                  .map((option: any) => ({
                    label: option.label,
                    value: option.value,
                    colorValue: option.colorValue, // Pass color value
                  }))}
                selected={Array.isArray(formField.value) ? formField.value : []}
                onChange={(selected) => {
                  formField.onChange(Array.isArray(selected) ? selected : []);
                }}
                placeholder={
                  field.placeholder || `Select ${field.fieldName.toLowerCase()}`
                }
                emptyText={
                  activeOptions.length === 0 ? "No colors available" : undefined
                }
                renderOption={(option) => (
                  <div className="flex items-center gap-2">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={{
                        backgroundColor: option.colorValue || "#000000",
                        borderColor:
                          option.colorValue === "#FFFFFF"
                            ? "#e5e5e5"
                            : option.colorValue || "#000000",
                      }}
                    />
                    <span>{option.label}</span>
                  </div>
                )}
                renderSelectedItem={(option) => (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-4 h-4 rounded border"
                      style={{
                        backgroundColor: option.colorValue || "#000000",
                        borderColor:
                          option.colorValue === "#FFFFFF"
                            ? "#e5e5e5"
                            : option.colorValue || "#000000",
                      }}
                    />
                    <span className="text-sm">{option.label}</span>
                  </div>
                )}
              />
            </FormControl>

            {/* Show selected colors count */}
            {Array.isArray(formField.value) && formField.value.length > 0 && (
              <div className="text-xs text-muted-foreground">
                {formField.value.length} color
                {formField.value.length !== 1 ? "s" : ""} selected
              </div>
            )}

            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Handle single text fields
  if (field.fieldType === "text") {
    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <FormControl>
              <Input
                placeholder={
                  field.placeholder || `Enter ${field.fieldName.toLowerCase()}`
                }
                {...formField}
                value={formField.value || ""}
                maxLength={field.validation?.maxLength}
                className={cn(
                  field.validation?.maxLength &&
                    formField.value?.length >
                      field.validation.maxLength * 0.9 &&
                    "border-orange-300 focus:border-orange-500"
                )}
              />
            </FormControl>

            {/* Character count for text fields with maxLength */}
            {field.validation?.maxLength && (
              <div className="flex justify-between items-center text-xs text-muted-foreground">
                <span></span>
                <span
                  className={cn(
                    formField.value?.length >
                      field.validation.maxLength * 0.9 && "text-orange-600",
                    formField.value?.length >= field.validation.maxLength &&
                      "text-destructive"
                  )}
                >
                  {formField.value?.length || 0}/{field.validation.maxLength}
                </span>
              </div>
            )}

            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Handle textarea fields
  if (field.fieldType === "textarea") {
    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <FormControl>
              <Textarea
                placeholder={
                  field.placeholder || `Enter ${field.fieldName.toLowerCase()}`
                }
                className="min-h-[100px] resize-y"
                {...formField}
                value={formField.value || ""}
                maxLength={field.validation?.maxLength}
              />
            </FormControl>

            {/* Character count for textarea */}
            {field.validation?.maxLength && (
              <div className="flex justify-between items-center text-xs text-muted-foreground">
                <span></span>
                <span
                  className={cn(
                    formField.value?.length >
                      field.validation.maxLength * 0.9 && "text-orange-600",
                    formField.value?.length >= field.validation.maxLength &&
                      "text-destructive"
                  )}
                >
                  {formField.value?.length || 0}/{field.validation.maxLength}
                </span>
              </div>
            )}

            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Handle number fields
  if (field.fieldType === "number") {
    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <FormControl>
              <Input
                type="number"
                placeholder={field.placeholder || "0"}
                {...formField}
                value={formField.value === 0 ? "0" : formField.value || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "") {
                    // For optional fields, allow empty string
                    formField.onChange(field.isRequired ? 0 : "");
                  } else {
                    const numValue = Number(value);
                    formField.onChange(isNaN(numValue) ? "" : numValue);
                  }
                }}
                min={field.validation?.min ?? 0}
                max={field.validation?.max}
                step="any"
              />
            </FormControl>

            {/* Min/max indicators */}
            {(field.validation?.min !== undefined ||
              field.validation?.max !== undefined) && (
              <div className="text-xs text-muted-foreground">
                {field.validation?.min !== undefined &&
                field.validation?.max !== undefined
                  ? `Range: ${field.validation.min} - ${field.validation.max}`
                  : field.validation?.min !== undefined
                  ? `Minimum: ${field.validation.min}`
                  : `Maximum: ${field.validation.max}`}
              </div>
            )}

            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Handle select fields
  if (field.fieldType === "select") {
    const activeOptions =
      field.options?.filter((option: any) => option.isActive) || [];

    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <Select
              onValueChange={formField.onChange}
              value={formField.value || ""}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      field.placeholder ||
                      `Select ${field.fieldName.toLowerCase()}`
                    }
                  />
                </SelectTrigger>
              </FormControl>
              <SelectContent className="max-h-[200px]">
                {activeOptions.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    No options available
                  </div>
                ) : (
                  activeOptions
                    .sort((a: any, b: any) => a.order - b.order)
                    .map((option: any) => (
                      <SelectItem key={option._id} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                )}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Handle multiselect fields
  if (field.fieldType === "multiselect") {
    const activeOptions =
      field.options?.filter((option: any) => option.isActive) || [];
    const options = activeOptions
      .sort((a: any, b: any) => a.order - b.order)
      .map((option: any) => ({
        label: option.label,
        value: option.value,
      }));

    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <FormControl>
              <MultiSelect
                options={options}
                selected={Array.isArray(formField.value) ? formField.value : []}
                onChange={(selected) => {
                  // Ensure we always pass an array
                  formField.onChange(Array.isArray(selected) ? selected : []);
                }}
                placeholder={
                  field.placeholder || `Select ${field.fieldName.toLowerCase()}`
                }
                emptyText={
                  options.length === 0 ? "No options available" : undefined
                }
              />
            </FormControl>

            {/* Show selected count */}
            {Array.isArray(formField.value) && formField.value.length > 0 && (
              <div className="text-xs text-muted-foreground">
                {formField.value.length} item
                {formField.value.length !== 1 ? "s" : ""} selected
              </div>
            )}

            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Handle boolean fields
  if (field.fieldType === "boolean") {
    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem
            className={cn(
              "flex items-center justify-between space-y-0 rounded-lg border p-4",
              className
            )}
          >
            <div className="space-y-0.5">
              {renderFieldLabel()}
              {field.helpText && (
                <div className="text-xs text-muted-foreground">
                  {field.helpText}
                </div>
              )}
            </div>
            <FormControl>
              <Switch
                checked={formField.value || false}
                onCheckedChange={formField.onChange}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Handle date fields
  if (field.fieldType === "date") {
    return (
      <FormField
        control={form.control}
        name={fieldKey}
        render={({ field: formField }) => (
          <FormItem className={className}>
            {renderFieldLabel()}
            <FormControl>
              <Input type="date" {...formField} value={formField.value || ""} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  // Fallback for unknown field types
  return (
    <FormField
      control={form.control}
      name={fieldKey}
      render={({ field: formField }) => (
        <FormItem className={className}>
          {renderFieldLabel()}
          <FormControl>
            <Input
              placeholder={
                field.placeholder || `Enter ${field.fieldName.toLowerCase()}`
              }
              {...formField}
              value={formField.value || ""}
            />
          </FormControl>
          <div className="text-xs text-muted-foreground">
            Unknown field type: {field.fieldType}
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
