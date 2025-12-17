// app/admin/settings/page.tsx
"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductFieldsSettings } from "./components/product-fields-settings";
import { GeneralSettings } from "./components/general-settings";
import { CurrencyTaxSettings } from "./components/currency-tax-settings";
import { StockSettings } from "./components/stock-settings";
import { OrderShippingSettings } from "./components/order-shipping-settings";
import { EmailSettings } from "./components/email-settings";
import { SecuritySettings } from "./components/security-settings";
import { DisplaySettings } from "./components/display-settings";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  useStoreSettings,
  useInitializeStoreSettings,
} from "@/hooks/use-store-settings";
import {
  Package,
  Store,
  DollarSign,
  Package2,
  Truck,
  Mail,
  Shield,
  Monitor,
  Loader2,
  AlertTriangle,
  Settings,
  ListChecks,
} from "lucide-react";
import { VariantAttributesSettings } from "./components/variant-attributes-settings";
import { KeyHighlightsSettings } from "./components/key-highlights-settings";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");

  const { data: settings, isLoading, error } = useStoreSettings();
  const initializeSettings = useInitializeStoreSettings();

  const handleInitialize = () => {
    initializeSettings.mutate();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading settings...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage your store configuration and preferences
          </p>
        </div>

        <Alert className="border-destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              Failed to load settings. Please try again or initialize default
              settings.
            </span>
            <Button
              onClick={handleInitialize}
              disabled={initializeSettings.isPending}
              variant="destructive"
              size="sm"
            >
              {initializeSettings.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Initialize Settings
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const settingsTabs = [
    {
      value: "general",
      icon: Store,
      label: "General",
      description: "Basic store information",
      component: GeneralSettings,
    },
    {
      value: "currency-tax",
      icon: DollarSign,
      label: "Currency & Tax",
      description: "Currency and tax configuration",
      component: CurrencyTaxSettings,
    },
    {
      value: "stock",
      icon: Package2,
      label: "Stock",
      description: "Stock management settings",
      component: StockSettings,
      badge: settings?.stockManagement?.isEnabled ? "Enabled" : "Disabled",
    },
    {
      value: "orders-shipping",
      icon: Truck,
      label: "Orders & Shipping",
      description: "Order and shipping configuration",
      component: OrderShippingSettings,
    },
    {
      value: "email",
      icon: Mail,
      label: "Email",
      description: "Email notification settings",
      component: EmailSettings,
    },
    {
      value: "security",
      icon: Shield,
      label: "Security",
      description: "Security and authentication",
      component: SecuritySettings,
    },
    {
      value: "display",
      icon: Monitor,
      label: "Display",
      description: "Frontend display settings",
      component: DisplaySettings,
    },
    {
      value: "product-fields",
      icon: Package,
      label: "Product Fields",
      description: "Product field management",
      component: ProductFieldsSettings,
    },
    {
      value: "variant-attributes",
      icon: Package,
      label: "Variant Attributes",
      description: "Manage variant attributes",
      component: VariantAttributesSettings,
    },
    {
      value: "key-highlights",
      icon: ListChecks,
      label: "Key Highlights",
      description: "Category-specific product highlights",
      component: KeyHighlightsSettings,
    },
  ];

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <Settings className="h-8 w-8" />
          <h1 className="text-3xl font-bold tracking-tight">Store Settings</h1>
        </div>
        <p className="text-muted-foreground">
          Configure your store settings, currency, taxes, stock management, and
          more
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <div className="border-b">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:grid-cols-8 h-auto p-1 bg-transparent">
            {settingsTabs.map((tab) => {
              const IconComponent = tab.icon;
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="flex flex-col gap-1 h-auto py-3 px-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                >
                  <div className="flex items-center gap-1">
                    <IconComponent className="h-4 w-4" />
                    {tab.badge && (
                      <Badge
                        variant={
                          tab.badge === "Enabled" ? "default" : "secondary"
                        }
                        className="text-xs h-4 px-1"
                      >
                        {tab.badge}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs font-medium">{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </div>

        {settingsTabs.map((tab) => {
          const Component = tab.component;
          return (
            <TabsContent
              key={tab.value}
              value={tab.value}
              className="space-y-6"
            >
              <div className="mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <tab.icon className="h-5 w-5" />
                  {tab.label} Settings
                  {tab.badge && (
                    <Badge
                      variant={
                        tab.badge === "Enabled" ? "default" : "secondary"
                      }
                    >
                      {tab.badge}
                    </Badge>
                  )}
                </h2>
                <p className="text-muted-foreground text-sm mt-1">
                  {tab.description}
                </p>
              </div>
              <Component settings={settings} />
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
