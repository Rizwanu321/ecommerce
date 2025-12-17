// frontend/app/admin/products/components/VariantAttributeSelector.tsx
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface VariantAttributeSelectorProps {
  attributes: any[];
  selectedAttributes: string[];
  onSelectionChange: (selected: string[]) => void;
}

export function VariantAttributeSelector({
  attributes,
  selectedAttributes,
  onSelectionChange,
}: VariantAttributeSelectorProps) {
  console.log("VariantAttributeSelector - attributes:", attributes);
  console.log(
    "VariantAttributeSelector - selectedAttributes:",
    selectedAttributes
  );
  const toggleAttribute = (attributeKey: string) => {
    if (selectedAttributes.includes(attributeKey)) {
      onSelectionChange(
        selectedAttributes.filter((key) => key !== attributeKey)
      );
    } else {
      onSelectionChange([...selectedAttributes, attributeKey]);
    }
  };

  if (!attributes || attributes.length === 0) {
    return (
      <Card className="p-4 border-dashed">
        <p className="text-sm text-muted-foreground text-center">
          No variant attributes available. Enable size, color, variant, weight, or volume fields
          in Product Fields settings.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {attributes.map((attr) => (
        <div
          key={attr.attributeKey}
          className={`
            flex items-center justify-between p-3 rounded-lg border transition-colors
            ${
              selectedAttributes.includes(attr.attributeKey)
                ? "bg-primary/5 border-primary/20"
                : "bg-secondary/20 border-secondary/40"
            }
          `}
        >
          <div className="flex items-center space-x-3">
            <Switch
              id={`variant-${attr.attributeKey}`}
              checked={selectedAttributes.includes(attr.attributeKey)}
              onCheckedChange={() => toggleAttribute(attr.attributeKey)}
            />
            <div>
              <Label
                htmlFor={`variant-${attr.attributeKey}`}
                className="text-sm font-medium cursor-pointer"
              >
                {attr.attributeName}
              </Label>
              <p className="text-xs text-muted-foreground">
                {attr.options?.filter((o: any) => o.isActive).length || 0}{" "}
                options available
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {attr.options?.slice(0, 3).map((option: any) => (
              <Badge key={option.value} variant="secondary" className="text-xs">
                {option.label}
              </Badge>
            ))}
            {attr.options?.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{attr.options.length - 3}
              </Badge>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
