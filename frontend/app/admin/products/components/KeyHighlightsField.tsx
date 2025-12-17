// frontend/app/admin/products/components/KeyHighlightsField.tsx
"use client";

import { useEffect, useState } from "react";
import { useCategoryHighlights, type HighlightKey } from "@/hooks/use-category-highlights";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, Sparkles } from "lucide-react";

interface KeyHighlight {
  key: string;
  label: string;
  value: string | string[];
}

interface KeyHighlightsFieldProps {
  categoryId: string;
  value: KeyHighlight[];
  onChange: (highlights: KeyHighlight[]) => void;
}

export function KeyHighlightsField({
  categoryId,
  value = [],
  onChange,
}: KeyHighlightsFieldProps) {
  const { data, isLoading } = useCategoryHighlights(categoryId);
  const [highlights, setHighlights] = useState<KeyHighlight[]>(value);

  // Sync with parent
  useEffect(() => {
    setHighlights(value);
  }, [value]);

  const handleChange = (key: string, label: string, newValue: string | string[]) => {
    const updated = highlights.filter((h) => h.key !== key);
    
    // Only add if value is not empty
    if (
      (typeof newValue === "string" && newValue.trim()) ||
      (Array.isArray(newValue) && newValue.length > 0)
    ) {
      updated.push({ key, label, value: newValue });
    }
    
    setHighlights(updated);
    onChange(updated);
  };

  const getValue = (key: string): string | string[] => {
    const highlight = highlights.find((h) => h.key === key);
    return highlight?.value || "";
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-6">
          <div className="flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data?.highlights || data.highlights.highlightKeys.length === 0) {
    return (
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <p className="font-medium mb-1">No highlights configured for this category</p>
          <p className="text-sm">
            Go to <strong>Settings → Key Highlights</strong> to configure highlight keys for this
            category.
          </p>
        </AlertDescription>
      </Alert>
    );
  }

  const highlightKeys = data.highlights.highlightKeys
    .filter((key) => key.isActive)
    .sort((a, b) => a.order - b.order);

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-5 w-5 text-primary" />
          Key Highlights
          <Badge variant="outline" className="ml-auto">
            {data.highlights.categoryName}
          </Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Add category-specific attributes that help customers understand this product
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {highlightKeys.map((highlightKey: HighlightKey) => (
          <div key={highlightKey._id} className="space-y-2">
            <Label className="text-sm font-medium">
              {highlightKey.label}
              {highlightKey.isRequired && (
                <span className="text-destructive ml-1">*</span>
              )}
            </Label>

            {highlightKey.fieldType === "select" && (
              <Select
                value={getValue(highlightKey.key) as string}
                onValueChange={(val) =>
                  handleChange(highlightKey.key, highlightKey.label, val)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={`Select ${highlightKey.label.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {highlightKey.options
                    .filter((opt) => opt.isActive)
                    .sort((a, b) => a.order - b.order)
                    .map((option) => (
                      <SelectItem key={option._id} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}

            {highlightKey.fieldType === "multiselect" && (
              <div className="space-y-2 border rounded-lg p-3 bg-background">
                {highlightKey.options
                  .filter((opt) => opt.isActive)
                  .sort((a, b) => a.order - b.order)
                  .map((option) => {
                    const currentValues = (getValue(highlightKey.key) as string[]) || [];
                    const isChecked = currentValues.includes(option.value);

                    return (
                      <div
                        key={option._id}
                        className="flex items-center space-x-2"
                      >
                        <Checkbox
                          id={`${highlightKey.key}-${option.value}`}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            const newValues = checked
                              ? [...currentValues, option.value]
                              : currentValues.filter((v) => v !== option.value);
                            handleChange(
                              highlightKey.key,
                              highlightKey.label,
                              newValues
                            );
                          }}
                        />
                        <label
                          htmlFor={`${highlightKey.key}-${option.value}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          {option.label}
                        </label>
                      </div>
                    );
                  })}
                {highlightKey.options.filter((opt) => opt.isActive).length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No options available. Add options in Settings.
                  </p>
                )}
              </div>
            )}

            {highlightKey.fieldType === "text" && (
              <Input
                placeholder={`Enter ${highlightKey.label.toLowerCase()}`}
                value={getValue(highlightKey.key) as string}
                onChange={(e) =>
                  handleChange(highlightKey.key, highlightKey.label, e.target.value)
                }
              />
            )}
          </div>
        ))}

        {highlightKeys.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No active highlight keys for this category
          </p>
        )}
      </CardContent>
    </Card>
  );
}

