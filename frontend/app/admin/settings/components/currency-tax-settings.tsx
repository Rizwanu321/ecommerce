// app/admin/settings/components/currency-tax-settings.tsx
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useUpdateCurrencySettings,
  useUpdateTaxSettings,
  useCurrencies,
  useStoreSettings,
} from "@/hooks/use-store-settings";
import { Loader2, DollarSign, Receipt } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { Separator } from "@radix-ui/react-select";

// Type definitions for better type safety
interface CurrencyData {
  code: string;
  symbol: string;
  position: "before" | "after";
  decimalPlaces: number;
}

interface TaxData {
  isEnabled: boolean;
  defaultTaxRate: number;
  taxName: string;
  taxIncluded: boolean;
  displayTaxSeparately: boolean;
}

// Default values
const DEFAULT_CURRENCY: CurrencyData = {
  code: "",
  symbol: "",
  position: "before",
  decimalPlaces: 2,
};

const DEFAULT_TAX: TaxData = {
  isEnabled: false,
  defaultTaxRate: 18,
  taxName: "GST",
  taxIncluded: false,
  displayTaxSeparately: true,
};

// Helper function to ensure valid position
const validatePosition = (position: any): "before" | "after" => {
  return position === "after" ? "after" : "before";
};

export function CurrencyTaxSettings({
  settings: initialSettings,
}: {
  settings: any;
}) {
  const {
    data: currentSettings,
    isLoading: settingsLoading,
    error,
  } = useStoreSettings();

  const settings = useMemo(
    () => currentSettings || initialSettings,
    [currentSettings, initialSettings]
  );

  const [currencyData, setCurrencyData] =
    useState<CurrencyData>(DEFAULT_CURRENCY);
  const [taxData, setTaxData] = useState<TaxData>(DEFAULT_TAX);
  const [isInitialized, setIsInitialized] = useState(false);

  const updateCurrency = useUpdateCurrencySettings();
  const updateTax = useUpdateTaxSettings();
  const { data: currencies, isLoading: currenciesLoading } = useCurrencies();

  // Initialize state from settings
  useEffect(() => {
    if (!settings || isInitialized) return;

    if (settings.currency && Object.keys(settings.currency).length > 0) {
      setCurrencyData({
        code: settings.currency.code || "",
        symbol: settings.currency.symbol || "",
        position: validatePosition(settings.currency.position),
        decimalPlaces:
          typeof settings.currency.decimalPlaces === "number"
            ? settings.currency.decimalPlaces
            : DEFAULT_CURRENCY.decimalPlaces,
      });
    }

    if (settings.tax && Object.keys(settings.tax).length > 0) {
      setTaxData({
        isEnabled: Boolean(settings.tax.isEnabled),
        defaultTaxRate:
          Number(settings.tax.defaultTaxRate) || DEFAULT_TAX.defaultTaxRate,
        taxName: settings.tax.taxName || DEFAULT_TAX.taxName,
        taxIncluded: Boolean(settings.tax.taxIncluded),
        displayTaxSeparately: settings.tax.displayTaxSeparately !== false,
      });
    }

    setIsInitialized(true);
  }, [settings, isInitialized]);
  const handleCurrencySubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      // Validate data before submitting
      if (!currencyData.code || !currencyData.symbol) {
        toast.error("Please select a currency and provide a symbol");
        return;
      }

      const dataToSubmit = {
        ...currencyData,
        position: validatePosition(currencyData.position),
        decimalPlaces: Math.max(0, Math.min(4, currencyData.decimalPlaces)),
      };

      updateCurrency.mutate(dataToSubmit);
    },
    [currencyData, updateCurrency]
  );

  const handleTaxSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      // Validate tax data
      if (taxData.isEnabled && !taxData.taxName.trim()) {
        toast.error("Please provide a tax name");
        return;
      }

      const dataToSubmit = {
        ...taxData,
        defaultTaxRate: Math.max(0, Math.min(100, taxData.defaultTaxRate)),
      };

      updateTax.mutate(dataToSubmit);
    },
    [taxData, updateTax]
  );

  const handleCurrencySelect = useCallback(
    (currencyCode: string) => {
      const selectedCurrency = currencies?.find(
        (c: any) => c.code === currencyCode
      );
      if (selectedCurrency) {
        setCurrencyData((prev) => ({
          ...prev,
          code: selectedCurrency.code,
          symbol: selectedCurrency.symbol,
        }));
      }
    },
    [currencies]
  );

  const updateCurrencyField = useCallback(
    <K extends keyof CurrencyData>(field: K, value: CurrencyData[K]) => {
      setCurrencyData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const updateTaxField = useCallback(
    <K extends keyof TaxData>(field: K, value: TaxData[K]) => {
      setTaxData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // Preview formatter
  const getPreviewPrice = () => {
    const price = 1234.56;
    const formattedNumber = price.toFixed(currencyData.decimalPlaces);
    return currencyData.position === "before"
      ? `${currencyData.symbol}${formattedNumber}`
      : `${formattedNumber}${currencyData.symbol}`;
  };

  if (settingsLoading || !isInitialized) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Failed to load settings. Please refresh the page.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Currency Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Currency Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCurrencySubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={currencyData.code}
                  onValueChange={handleCurrencySelect}
                  disabled={currenciesLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {currencies?.map((currency: any) => (
                      <SelectItem key={currency.code} value={currency.code}>
                        {currency.symbol} - {currency.name} ({currency.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="symbol">Currency Symbol</Label>
                <Input
                  id="symbol"
                  value={currencyData.symbol}
                  onChange={(e) =>
                    updateCurrencyField("symbol", e.target.value)
                  }
                  placeholder="e.g., $, €, ₹"
                  maxLength={5}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="position">Symbol Position</Label>
                <Select
                  value={currencyData.position}
                  onValueChange={(value: "before" | "after") =>
                    updateCurrencyField("position", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="before">
                      Before amount ({currencyData.symbol}100)
                    </SelectItem>
                    <SelectItem value="after">
                      After amount (100{currencyData.symbol})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="decimalPlaces">Decimal Places</Label>
                <Input
                  id="decimalPlaces"
                  type="number"
                  min="0"
                  max="4"
                  value={currencyData.decimalPlaces}
                  onChange={(e) =>
                    updateCurrencyField(
                      "decimalPlaces",
                      parseInt(e.target.value) || 0
                    )
                  }
                />
              </div>
            </div>

            {/* Preview */}
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">Preview:</p>
              <p className="text-2xl font-bold">{getPreviewPrice()}</p>
            </div>

            <Button
              type="submit"
              disabled={
                updateCurrency.isPending ||
                !currencyData.code ||
                !currencyData.symbol
              }
            >
              {updateCurrency.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Currency Settings
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Tax Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Tax Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleTaxSubmit} className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enableTax"
                checked={taxData.isEnabled}
                onCheckedChange={(checked) =>
                  updateTaxField("isEnabled", checked)
                }
              />
              <Label htmlFor="enableTax">Enable Tax Calculation</Label>
            </div>

            {taxData.isEnabled && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="taxRate">Default Tax Rate (%)</Label>
                    <Input
                      id="taxRate"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={taxData.defaultTaxRate}
                      onChange={(e) =>
                        updateTaxField(
                          "defaultTaxRate",
                          parseFloat(e.target.value) || 0
                        )
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="taxName">Tax Name</Label>
                    <Input
                      id="taxName"
                      placeholder="GST, VAT, Sales Tax, etc."
                      value={taxData.taxName}
                      onChange={(e) =>
                        updateTaxField("taxName", e.target.value)
                      }
                      maxLength={50}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="taxIncluded"
                      checked={taxData.taxIncluded}
                      onCheckedChange={(checked) =>
                        updateTaxField("taxIncluded", checked)
                      }
                    />
                    <Label htmlFor="taxIncluded">Prices Include Tax</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="displayTaxSeparately"
                      checked={taxData.displayTaxSeparately}
                      onCheckedChange={(checked) =>
                        updateTaxField("displayTaxSeparately", checked)
                      }
                    />
                    <Label htmlFor="displayTaxSeparately">
                      Display Tax Breakdown
                    </Label>
                  </div>
                </div>

                {/* Tax calculation preview */}
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-2">
                  <p className="text-sm text-muted-foreground mb-2">
                    Tax Calculation Preview:
                  </p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Product Price:</span>
                      <span>{currencyData.symbol}100.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        {taxData.taxName} ({taxData.defaultTaxRate}%):
                      </span>
                      <span>
                        {currencyData.symbol}
                        {(100 * (taxData.defaultTaxRate / 100)).toFixed(2)}
                      </span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between font-semibold">
                      <span>Total:</span>
                      <span>
                        {currencyData.symbol}
                        {taxData.taxIncluded
                          ? "100.00"
                          : (100 * (1 + taxData.defaultTaxRate / 100)).toFixed(
                              2
                            )}
                      </span>
                    </div>
                    {taxData.taxIncluded && (
                      <p className="text-xs text-muted-foreground mt-2">
                        * Tax is already included in the price
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={
                updateTax.isPending ||
                (taxData.isEnabled && !taxData.taxName.trim())
              }
            >
              {updateTax.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Tax Settings
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
