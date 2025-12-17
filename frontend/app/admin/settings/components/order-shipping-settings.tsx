// app/admin/settings/components/order-shipping-settings.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  useUpdateOrderSettings,
  useUpdateShippingSettings,
  useStoreSettings,
} from "@/hooks/use-store-settings";
import { Loader2, Package, Truck, Info, DollarSign } from "lucide-react";
import { useStoreSettings as useStoreSettingsContext } from "@/contexts/store-settings-context";

interface OrderSettings {
  orderNumberPrefix: string;
  orderNumberLength: number;
  autoApproveOrders: boolean;
  allowGuestCheckout: boolean;
}

interface ShippingSettings {
  isEnabled: boolean;
  freeShippingThreshold: number;
  defaultShippingCost: number;
  shippingTaxable: boolean;
}

const DEFAULT_ORDER_SETTINGS: OrderSettings = {
  orderNumberPrefix: "ORD-",
  orderNumberLength: 6,
  autoApproveOrders: true,
  allowGuestCheckout: true,
};

const DEFAULT_SHIPPING_SETTINGS: ShippingSettings = {
  isEnabled: true,
  freeShippingThreshold: 500,
  defaultShippingCost: 50,
  shippingTaxable: false,
};

export function OrderShippingSettings({
  settings: initialSettings,
}: {
  settings: any;
}) {
  const { data: currentSettings, isLoading } = useStoreSettings();
  const { formatPrice } = useStoreSettingsContext();

  // Use current settings if available, otherwise use initial settings
  const settings = currentSettings || initialSettings;

  const [orderData, setOrderData] = useState<OrderSettings>(
    DEFAULT_ORDER_SETTINGS
  );
  const [shippingData, setShippingData] = useState<ShippingSettings>(
    DEFAULT_SHIPPING_SETTINGS
  );
  const [isInitialized, setIsInitialized] = useState(false);

  const updateOrder = useUpdateOrderSettings();
  const updateShipping = useUpdateShippingSettings();

  useEffect(() => {
    if (!settings || isInitialized) return;

    setOrderData({
      orderNumberPrefix:
        settings.orderSettings?.orderNumberPrefix ??
        DEFAULT_ORDER_SETTINGS.orderNumberPrefix,
      orderNumberLength:
        settings.orderSettings?.orderNumberLength ??
        DEFAULT_ORDER_SETTINGS.orderNumberLength,
      autoApproveOrders:
        settings.orderSettings?.autoApproveOrders ??
        DEFAULT_ORDER_SETTINGS.autoApproveOrders,
      allowGuestCheckout:
        settings.orderSettings?.allowGuestCheckout ??
        DEFAULT_ORDER_SETTINGS.allowGuestCheckout,
    });

    setShippingData({
      isEnabled:
        settings.shipping?.isEnabled ?? DEFAULT_SHIPPING_SETTINGS.isEnabled,
      freeShippingThreshold:
        settings.shipping?.freeShippingThreshold ??
        DEFAULT_SHIPPING_SETTINGS.freeShippingThreshold,
      defaultShippingCost:
        settings.shipping?.defaultShippingCost ??
        DEFAULT_SHIPPING_SETTINGS.defaultShippingCost,
      shippingTaxable:
        settings.shipping?.shippingTaxable ??
        DEFAULT_SHIPPING_SETTINGS.shippingTaxable,
    });

    setIsInitialized(true);
  }, [settings, isInitialized]);

  const handleOrderSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      // Validate order data
      const validatedData = {
        ...orderData,
        orderNumberLength: Math.max(
          4,
          Math.min(12, orderData.orderNumberLength)
        ),
      };

      updateOrder.mutate(validatedData);
    },
    [orderData, updateOrder]
  );

  const handleShippingSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      // Validate shipping data
      const validatedData = {
        ...shippingData,
        defaultShippingCost: Math.max(0, shippingData.defaultShippingCost),
        freeShippingThreshold: Math.max(0, shippingData.freeShippingThreshold),
      };

      updateShipping.mutate(validatedData);
    },
    [shippingData, updateShipping]
  );

  // Generate example order number
  const exampleOrderNumber = `${orderData.orderNumberPrefix}${String(
    1
  ).padStart(orderData.orderNumberLength, "0")}`;

  if (isLoading || !isInitialized) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Order Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleOrderSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="orderPrefix">Order Number Prefix</Label>
                <Input
                  id="orderPrefix"
                  value={orderData.orderNumberPrefix}
                  onChange={(e) =>
                    setOrderData((prev) => ({
                      ...prev,
                      orderNumberPrefix: e.target.value,
                    }))
                  }
                  placeholder="ORD-"
                  maxLength={10}
                />
                <p className="text-sm text-muted-foreground">
                  Example: {exampleOrderNumber}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="orderLength">Order Number Length</Label>
                <Input
                  id="orderLength"
                  type="number"
                  min="4"
                  max="12"
                  value={orderData.orderNumberLength}
                  onChange={(e) =>
                    setOrderData((prev) => ({
                      ...prev,
                      orderNumberLength: parseInt(e.target.value) || 6,
                    }))
                  }
                />
                <p className="text-sm text-muted-foreground">
                  Minimum digits: {orderData.orderNumberLength}
                </p>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="autoApprove" className="text-base">
                    Auto-approve orders
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically approve orders after payment
                  </p>
                </div>
                <Switch
                  id="autoApprove"
                  checked={orderData.autoApproveOrders}
                  onCheckedChange={(checked) =>
                    setOrderData((prev) => ({
                      ...prev,
                      autoApproveOrders: checked,
                    }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="guestCheckout" className="text-base">
                    Allow guest checkout
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Let customers checkout without creating an account
                  </p>
                </div>
                <Switch
                  id="guestCheckout"
                  checked={orderData.allowGuestCheckout}
                  onCheckedChange={(checked) =>
                    setOrderData((prev) => ({
                      ...prev,
                      allowGuestCheckout: checked,
                    }))
                  }
                />
              </div>
            </div>

            <Button type="submit" disabled={updateOrder.isPending}>
              {updateOrder.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Order Settings
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Shipping Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Shipping Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleShippingSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="enableShipping" className="text-base">
                  Enable Shipping
                </Label>
                <p className="text-sm text-muted-foreground">
                  Calculate shipping costs for orders
                </p>
              </div>
              <Switch
                id="enableShipping"
                checked={shippingData.isEnabled}
                onCheckedChange={(checked) =>
                  setShippingData((prev) => ({ ...prev, isEnabled: checked }))
                }
              />
            </div>

            {shippingData.isEnabled && (
              <>
                <Separator />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="defaultShippingCost"
                      className="flex items-center gap-2"
                    >
                      <DollarSign className="h-4 w-4" />
                      Default Shipping Cost
                    </Label>
                    <Input
                      id="defaultShippingCost"
                      type="number"
                      min="0"
                      step="0.01"
                      value={shippingData.defaultShippingCost}
                      onChange={(e) =>
                        setShippingData((prev) => ({
                          ...prev,
                          defaultShippingCost: parseFloat(e.target.value) || 0,
                        }))
                      }
                    />
                    <p className="text-sm text-muted-foreground">
                      {formatPrice(shippingData.defaultShippingCost)}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="freeShippingThreshold"
                      className="flex items-center gap-2"
                    >
                      <DollarSign className="h-4 w-4" />
                      Free Shipping Threshold
                    </Label>
                    <Input
                      id="freeShippingThreshold"
                      type="number"
                      min="0"
                      step="0.01"
                      value={shippingData.freeShippingThreshold}
                      onChange={(e) =>
                        setShippingData((prev) => ({
                          ...prev,
                          freeShippingThreshold:
                            parseFloat(e.target.value) || 0,
                        }))
                      }
                    />
                    <p className="text-sm text-muted-foreground">
                      {shippingData.freeShippingThreshold > 0
                        ? `Free shipping on orders over ${formatPrice(
                            shippingData.freeShippingThreshold
                          )}`
                        : "Free shipping disabled"}
                    </p>
                  </div>
                </div>

                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    {shippingData.freeShippingThreshold > 0 &&
                    shippingData.defaultShippingCost > 0
                      ? `Customers will get free shipping on orders over ${formatPrice(
                          shippingData.freeShippingThreshold
                        )}, otherwise they'll pay ${formatPrice(
                          shippingData.defaultShippingCost
                        )}.`
                      : shippingData.defaultShippingCost === 0
                      ? "Shipping is always free."
                      : `All orders will be charged ${formatPrice(
                          shippingData.defaultShippingCost
                        )} for shipping.`}
                  </AlertDescription>
                </Alert>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="shippingTaxable" className="text-base">
                      Shipping is taxable
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Apply tax to shipping charges
                    </p>
                  </div>
                  <Switch
                    id="shippingTaxable"
                    checked={shippingData.shippingTaxable}
                    onCheckedChange={(checked) =>
                      setShippingData((prev) => ({
                        ...prev,
                        shippingTaxable: checked,
                      }))
                    }
                  />
                </div>

                {/* Shipping Preview */}
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-2">
                  <p className="text-sm font-medium mb-3">
                    Shipping Calculation Example:
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Order Total:</span>
                      <span>{formatPrice(300)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping:</span>
                      <span
                        className={
                          shippingData.freeShippingThreshold > 0 &&
                          300 >= shippingData.freeShippingThreshold
                            ? "text-green-600"
                            : ""
                        }
                      >
                        {shippingData.freeShippingThreshold > 0 &&
                        300 >= shippingData.freeShippingThreshold
                          ? "FREE"
                          : formatPrice(shippingData.defaultShippingCost)}
                      </span>
                    </div>
                    {shippingData.shippingTaxable && (
                      <div className="flex justify-between text-muted-foreground">
                        <span className="text-xs">
                          * Shipping charges will include tax
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={updateShipping.isPending}
              className="w-full sm:w-auto"
            >
              {updateShipping.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Shipping Settings
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Success/Error Messages */}
      {updateOrder.isSuccess && (
        <Alert className="bg-green-50 dark:bg-green-900/20 border-green-200">
          <Info className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-600">
            Order settings have been updated successfully.
          </AlertDescription>
        </Alert>
      )}

      {updateShipping.isSuccess && (
        <Alert className="bg-green-50 dark:bg-green-900/20 border-green-200">
          <Info className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-600">
            Shipping settings have been updated successfully.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
