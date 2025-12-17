// frontend/app/admin/products/components/improved-multiple-text-field.tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/components/ui/form";
import { Plus, X, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImprovedMultipleTextFieldProps {
  field: any;
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
}

export function ImprovedMultipleTextField({
  field,
  value = [],
  onChange,
  className,
}: ImprovedMultipleTextFieldProps) {
  // Initialize with at least one empty field for new entries
  const [items, setItems] = useState<string[]>(() => {
    if (value && value.length > 0) {
      return value;
    }
    return field.isRequired ? [""] : [];
  });

  // Sync internal state with external value changes
  useEffect(() => {
    if (value && value.length > 0) {
      setItems(value);
    } else if (field.isRequired && items.length === 0) {
      setItems([""]);
    }
  }, [value, field.isRequired]);

  const handleItemChange = (index: number, newValue: string) => {
    const updatedItems = [...items];
    updatedItems[index] = newValue;
    setItems(updatedItems);

    // Report back filtered non-empty values
    const filteredItems = updatedItems.filter(
      (item) => item && item.trim() !== ""
    );
    onChange(filteredItems);
  };

  const addItem = () => {
    const newItems = [...items, ""];
    setItems(newItems);
  };

  const removeItem = (index: number) => {
    // Don't allow removal if it's required and would result in no items
    if (field.isRequired && items.length <= 1) {
      // Just clear the value instead of removing
      handleItemChange(index, "");
      return;
    }

    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);

    // Report back filtered non-empty values
    const filteredItems = newItems.filter((item) => item && item.trim() !== "");
    onChange(filteredItems);
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    const newItems = [...items];
    const [movedItem] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, movedItem);
    setItems(newItems);

    // Report back filtered non-empty values
    const filteredItems = newItems.filter((item) => item && item.trim() !== "");
    onChange(filteredItems);
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      // Add a new item when Enter is pressed
      addItem();
      // Focus will automatically move to the new input
      setTimeout(() => {
        const nextInput = document.querySelector(
          `input[data-field-index="${index + 1}"]`
        ) as HTMLInputElement;
        nextInput?.focus();
      }, 0);
    }
  };

  // Show validation error if field is required and no valid items
  const hasValidItems = items.some((item) => item && item.trim() !== "");
  const showValidationError = field.isRequired && !hasValidItems;

  return (
    <div className={className}>
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-2 group">
            {/* Drag handle for reordering (only show if more than one item) */}
            {items.length > 1 && (
              <div
                className="cursor-move opacity-0 group-hover:opacity-100 transition-opacity"
                onMouseDown={(e) => {
                  // Simple drag implementation would go here
                  // For now, we'll use up/down buttons
                }}
              >
                <GripVertical className="h-4 w-4 text-muted-foreground" />
              </div>
            )}

            {/* Input field */}
            <Input
              data-field-index={index}
              placeholder={
                field.placeholder ||
                `Enter ${field.fieldName.toLowerCase()} ${index + 1}`
              }
              value={item}
              onChange={(e) => handleItemChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                "flex-1",
                showValidationError && index === 0 && "border-destructive"
              )}
              maxLength={field.validation?.maxLength}
            />

            {/* Character count for individual items */}
            {field.validation?.maxLength && item.length > 0 && (
              <div
                className={cn(
                  "text-xs text-muted-foreground min-w-[60px] text-right",
                  item.length > field.validation.maxLength * 0.9 &&
                    "text-orange-600",
                  item.length >= field.validation.maxLength &&
                    "text-destructive"
                )}
              >
                {item.length}/{field.validation.maxLength}
              </div>
            )}

            {/* Move up/down buttons for reordering */}
            {items.length > 1 && (
              <div className="flex flex-col">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-5 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => moveItem(index, Math.max(0, index - 1))}
                  disabled={index === 0}
                >
                  ↑
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-5 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() =>
                    moveItem(index, Math.min(items.length - 1, index + 1))
                  }
                  disabled={index === items.length - 1}
                >
                  ↓
                </Button>
              </div>
            )}

            {/* Remove button */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeItem(index)}
              className={cn(
                "h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive",
                // Show remove button based on conditions
                items.length === 1 && field.isRequired
                  ? "opacity-30 cursor-not-allowed"
                  : "opacity-0 group-hover:opacity-100 transition-opacity"
              )}
              disabled={items.length === 1 && field.isRequired}
              title={
                items.length === 1 && field.isRequired
                  ? "Cannot remove the last item from a required field"
                  : `Remove ${field.fieldName.toLowerCase()}`
              }
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}

        {/* Add button */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addItem}
          className="w-full"
          disabled={items.length >= 10} // Reasonable limit
        >
          <Plus className="h-4 w-4 mr-2" />
          Add {field.fieldName}
          {items.length >= 10 && " (Maximum 10)"}
        </Button>

        {/* Help text */}
        {field.helpText && (
          <div className="text-xs text-muted-foreground">
            {field.helpText}
            {items.length > 1 && " • Press Enter to add a new item"}
          </div>
        )}

        {/* Validation info */}
        <div className="flex justify-between items-center text-xs text-muted-foreground">
          <span>
            {hasValidItems
              ? `${
                  items.filter((item) => item && item.trim() !== "").length
                } item${
                  items.filter((item) => item && item.trim() !== "").length !==
                  1
                    ? "s"
                    : ""
                } added`
              : field.isRequired
              ? "At least one item is required"
              : "Optional field"}
          </span>
          {items.length >= 10 && (
            <span className="text-orange-600">Maximum limit reached</span>
          )}
        </div>

        {/* Validation error message */}
        {showValidationError && (
          <FormMessage>
            At least one {field.fieldName.toLowerCase()} is required
          </FormMessage>
        )}
      </div>
    </div>
  );
}
