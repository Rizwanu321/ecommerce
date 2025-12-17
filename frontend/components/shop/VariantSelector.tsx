// components/shop/VariantSelector.tsx
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface VariantSelectorProps {
  product: any;
  onVariantChange: (variant: any) => void;
}

export function VariantSelector({
  product,
  onVariantChange,
}: VariantSelectorProps) {
  const [selectedAttributes, setSelectedAttributes] = useState<
    Record<string, string>
  >({});
  const [selectedVariant, setSelectedVariant] = useState<any>(null);

  useEffect(() => {
    if (product.hasVariants && product.variants.length > 0) {
      // Find matching variant based on selected attributes
      const variant = product.variants.find(
        (v: any) =>
          v.isActive &&
          JSON.stringify(v.attributes) === JSON.stringify(selectedAttributes)
      );

      setSelectedVariant(variant);
      onVariantChange(variant);
    }
  }, [selectedAttributes, product]);

  const handleAttributeSelect = (attribute: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [attribute]: value,
    }));
  };

  // Get available options for each attribute
  const getAvailableOptions = (attribute: string) => {
    return product.variants
      .filter((v: any) => v.isActive)
      .map((v: any) => v.attributes[attribute])
      .filter(
        (value: string, index: number, self: string[]) =>
          self.indexOf(value) === index
      );
  };

  // Check if option is available with current selections
  const isOptionAvailable = (attribute: string, value: string) => {
    const testAttributes = { ...selectedAttributes, [attribute]: value };
    return product.variants.some(
      (v: any) =>
        v.isActive &&
        v.stock > 0 &&
        Object.entries(testAttributes).every(
          ([key, val]) => v.attributes[key] === val
        )
    );
  };

  if (!product.hasVariants) {
    return null;
  }

  return (
    <div className="space-y-6">
      {product.variantAttributes.map((attribute: string) => {
        const options = getAvailableOptions(attribute);
        const attributeLabel =
          attribute.charAt(0).toUpperCase() + attribute.slice(1);

        // Color swatch selector
        if (attribute === "color") {
          return (
            <div key={attribute} className="space-y-2">
              <Label>{attributeLabel}</Label>
              <div className="flex flex-wrap gap-2">
                {options.map((option: string) => {
                  const isSelected = selectedAttributes[attribute] === option;
                  const isAvailable = isOptionAvailable(attribute, option);

                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => handleAttributeSelect(attribute, option)}
                      className={cn(
                        "relative w-10 h-10 rounded-full border-2 transition-all",
                        isSelected
                          ? "border-primary ring-2 ring-primary ring-offset-2"
                          : "border-gray-300",
                        !isAvailable && "opacity-50 cursor-not-allowed"
                      )}
                      title={option}
                    >
                      <span
                        className="absolute inset-1 rounded-full"
                        style={{ backgroundColor: option.toLowerCase() }}
                      />
                      {!isAvailable && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="w-8 h-[2px] bg-gray-400 rotate-45" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedAttributes[attribute] && (
                <p className="text-sm text-muted-foreground">
                  Selected: {selectedAttributes[attribute]}
                </p>
              )}
            </div>
          );
        }

        // Size or other attribute selector
        return (
          <div key={attribute} className="space-y-2">
            <Label>{attributeLabel}</Label>
            <RadioGroup
              value={selectedAttributes[attribute] || ""}
              onValueChange={(value) => handleAttributeSelect(attribute, value)}
            >
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {options.map((option: string) => {
                  const isAvailable = isOptionAvailable(attribute, option);

                  return (
                    <div key={option}>
                      <RadioGroupItem
                        value={option}
                        id={`${attribute}-${option}`}
                        disabled={!isAvailable}
                        className="sr-only"
                      />
                      <Label
                        htmlFor={`${attribute}-${option}`}
                        className={cn(
                          "flex items-center justify-center px-3 py-2 text-sm font-medium rounded-md cursor-pointer transition-all",
                          selectedAttributes[attribute] === option
                            ? "bg-primary text-primary-foreground"
                            : "bg-gray-100 hover:bg-gray-200",
                          !isAvailable &&
                            "opacity-50 cursor-not-allowed line-through"
                        )}
                      >
                        {option}
                      </Label>
                    </div>
                  );
                })}
              </div>
            </RadioGroup>
          </div>
        );
      })}

      {/* Selected variant info */}
      {selectedVariant && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">SKU:</span>
            <span className="text-sm font-medium">{selectedVariant.sku}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Stock:</span>
            <Badge
              variant={
                selectedVariant.stock > 10
                  ? "default"
                  : selectedVariant.stock > 0
                  ? "secondary"
                  : "destructive"
              }
            >
              {selectedVariant.stock > 0
                ? `${selectedVariant.stock} in stock`
                : "Out of stock"}
            </Badge>
          </div>
          {selectedVariant.price && selectedVariant.price !== product.price && (
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Price:</span>
              <span className="text-sm font-medium">
                ${selectedVariant.price.toFixed(2)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
