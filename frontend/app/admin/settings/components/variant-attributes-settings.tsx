// frontend/app/admin/settings/components/variant-attributes-settings.tsx
"use client";

import { useState } from "react";
import { useProductFields } from "@/hooks/use-product-fields";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { VariantAttributesDialog } from "./variant-attributes-dialog";
import {
  Plus,
  Settings2,
  AlertCircle,
  CheckCircle2,
  Palette,
  Ruler,
  Package,
  Layers,
} from "lucide-react";

const fieldConfig = {
  size: {
    icon: <Ruler className="h-4 w-4" />,
    color: "bg-blue-500/10",
    description: "Size options for clothing, shoes, etc.",
  },
  color: {
    icon: <Palette className="h-4 w-4" />,
    color: "bg-purple-500/10",
    description: "Color variations with visual swatches",
  },
  varient: {
    icon: <Package className="h-4 w-4" />,
    color: "bg-green-500/10",
    description: "Other variants like storage, material, style",
  },
  weight: {
    icon: (
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
      </svg>
    ),
    color: "bg-amber-500/10",
    description: "Weight variations (grams, kg, pounds, etc.)",
  },
  volume: {
    icon: (
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
    color: "bg-cyan-500/10",
    description: "Volume variations (ml, liters, oz, etc.)",
  },
};

export function VariantAttributesSettings() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: fieldsData, isLoading } = useProductFields();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Check which variant fields are enabled
  const variantFields =
    fieldsData?.fields?.filter((field: any) =>
      ["size", "color", "varient", "weight", "volume"].includes(field.fieldKey)
    ) || [];

  const enabledVariantFields = variantFields.filter((f: any) => f.isEnabled);
  const hasEnabledFields = enabledVariantFields.length > 0;

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5" />
                Variant Attributes
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Quick access to manage size, color, weight, volume, and other variant options from
                product fields
              </p>
            </div>
            <Button
              onClick={() => setIsDialogOpen(true)}
              disabled={!hasEnabledFields}
              size="sm"
            >
              <Settings2 className="h-4 w-4 mr-2" />
              Manage Options
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {!hasEnabledFields ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-semibold mb-2">
                  No variant fields are enabled
                </p>
                <p className="text-sm mb-3">
                  To manage variant options, you need to enable at least one
                  variant field.
                </p>
                <p className="text-sm font-medium">To enable variant fields:</p>
                <ol className="text-sm list-decimal list-inside mt-2 space-y-1">
                  <li>Go to the "Product Fields" tab</li>
                  <li>Enable one or more of these fields:</li>
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>
                      <strong>Size</strong> - for size variations
                    </li>
                    <li>
                      <strong>Color</strong> - for color variations with
                      swatches
                    </li>
                    <li>
                      <strong>Variant</strong> - for other variations (storage,
                      material, etc.)
                    </li>
                    <li>
                      <strong>Weight</strong> - for weight variations (100g, 1kg, etc.)
                    </li>
                    <li>
                      <strong>Volume</strong> - for volume variations (250ml, 1L, etc.)
                    </li>
                  </ul>
                  <li>Save your changes</li>
                  <li>Return here to manage the options</li>
                </ol>
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <Alert className="border-green-200 bg-green-50">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription>
                  <p className="font-semibold text-green-900">
                    Variant management is available
                  </p>
                  <p className="text-sm text-green-800 mt-1">
                    You can manage options for the enabled variant fields below.
                  </p>
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold">Variant Field Status</h3>
                <div className="grid gap-3 md:grid-cols-3">
                  {variantFields.map((field: any) => {
                    const config =
                      fieldConfig[field.fieldKey as keyof typeof fieldConfig];
                    const optionCount =
                      field.options?.filter((opt: any) => opt.isActive)
                        .length || 0;

                    return (
                      <Card
                        key={field._id}
                        className={
                          field.isEnabled ? "border-primary/20" : "border-muted"
                        }
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${config.color}`}>
                              {config.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <h4 className="font-medium">
                                  {field.fieldName}
                                </h4>
                                <Badge
                                  variant={
                                    field.isEnabled ? "default" : "secondary"
                                  }
                                  className="text-xs"
                                >
                                  {field.isEnabled ? "Enabled" : "Disabled"}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mb-2">
                                {config.description}
                              </p>
                              {field.isEnabled && (
                                <p className="text-sm">
                                  <span className="font-medium">
                                    {optionCount}
                                  </span>{" "}
                                  active options
                                </p>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>

              {enabledVariantFields.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="text-sm font-semibold mb-3">Quick Stats</h3>
                    <div className="space-y-2">
                      {enabledVariantFields.map((field: any) => {
                        const activeOptions =
                          field.options?.filter((opt: any) => opt.isActive) ||
                          [];
                        return (
                          <div
                            key={field._id}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-muted-foreground">
                              {field.fieldName} Options:
                            </span>
                            <span className="font-medium">
                              {activeOptions.length} active
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  <strong>Note:</strong> The variant attributes tab provides a
                  focused interface for managing options for size, color, and
                  variant fields. Any changes made here will be reflected in the
                  Product Fields tab and vice versa, as they share the same
                  data.
                </AlertDescription>
              </Alert>
            </>
          )}
        </CardContent>
      </Card>

      {hasEnabledFields && (
        <VariantAttributesDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
        />
      )}
    </>
  );
}
