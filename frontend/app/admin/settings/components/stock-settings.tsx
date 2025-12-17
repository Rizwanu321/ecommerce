"use client";

import { useState, useEffect } from "react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useUpdateStockSettings } from "@/hooks/use-store-settings";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Package,
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  BarChart3,
  Settings,
  Database,
} from "lucide-react";

export function StockSettings({ settings }: { settings: any }) {
  const [stockData, setStockData] = useState({
    isEnabled: false,
    enableStockField: false,
    lowStockThreshold: 10,
    outOfStockBehavior: "show",
    trackStockQuantity: true,
    allowBackorders: false,
    stockReservationTime: 15,
  });

  const updateStock = useUpdateStockSettings();

  useEffect(() => {
    if (settings) {
      setStockData({
        isEnabled: settings.stockManagement?.isEnabled || false,
        enableStockField: settings.stockManagement?.stockFieldEnabled || false,
        lowStockThreshold: settings.stockManagement?.lowStockThreshold || 10,
        outOfStockBehavior:
          settings.stockManagement?.outOfStockBehavior || "show",
        trackStockQuantity:
          settings.stockManagement?.trackStockQuantity || true,
        allowBackorders: settings.stockManagement?.allowBackorders || false,
        stockReservationTime:
          settings.stockManagement?.stockReservationTime || 15,
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateStock.mutate(stockData);
  };

  // FIXED: Independent status checks
  const stockManagementActive = stockData.isEnabled;
  const stockFieldActive = stockData.enableStockField;
  const bothActive = stockManagementActive && stockFieldActive;

  return (
    <div className="space-y-6">
      {/* FIXED: Status Overview Card with Independent Status */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Stock Management Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Stock Management System Status */}
            <div className="flex items-center gap-3 p-4 rounded-lg border">
              <div className="flex items-center gap-2">
                {stockManagementActive ? (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-500" />
                )}
                <Settings className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <div className="font-medium">Stock Management System</div>
                <p className="text-sm text-muted-foreground mb-2">
                  Controls analytics, alerts, and out-of-stock behavior
                </p>
                <Badge
                  variant={stockManagementActive ? "default" : "secondary"}
                >
                  {stockManagementActive ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            </div>

            {/* Stock Field Status */}
            <div className="flex items-center gap-3 p-4 rounded-lg border">
              <div className="flex items-center gap-2">
                {stockFieldActive ? (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-500" />
                )}
                <Database className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <div className="font-medium">Stock Field in Products</div>
                <p className="text-sm text-muted-foreground mb-2">
                  Enables stock quantity field in product forms
                </p>
                <Badge variant={stockFieldActive ? "default" : "secondary"}>
                  {stockFieldActive ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            </div>
          </div>

          {/* FIXED: Status Explanation based on independent settings */}
          <div className="mt-4">
            {bothActive ? (
              <Alert className="border-green-500 bg-green-50">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-medium text-green-800">
                    Full Stock Management Active
                  </div>
                  <p className="text-sm mt-1 text-green-700">
                    Both systems are enabled. You can track product quantities,
                    view stock analytics, manage inventory levels, and control
                    out-of-stock behavior.
                  </p>
                </AlertDescription>
              </Alert>
            ) : stockManagementActive && !stockFieldActive ? (
              <Alert className="border-blue-500 bg-blue-50">
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-medium text-blue-800">
                    Stock Management Enabled, Stock Field Disabled
                  </div>
                  <p className="text-sm mt-1 text-blue-700">
                    Stock management features are enabled, but products can't
                    have stock quantities. Enable "Stock Field" to track product
                    inventory.
                  </p>
                </AlertDescription>
              </Alert>
            ) : !stockManagementActive && stockFieldActive ? (
              <Alert className="border-yellow-500 bg-yellow-50">
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-medium text-yellow-800">
                    Stock Field Enabled, Stock Management Disabled
                  </div>
                  <p className="text-sm mt-1 text-yellow-700">
                    Products can have stock quantities, but management features
                    like analytics and alerts are disabled. Enable "Stock
                    Management System" for full functionality.
                  </p>
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="border-red-500 bg-red-50">
                <XCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-medium text-red-800">
                    Stock Management Disabled
                  </div>
                  <p className="text-sm mt-1 text-red-700">
                    Both stock management and stock field are disabled. Products
                    won't track quantities or show stock-related features.
                  </p>
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Configuration Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Stock Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* FIXED: Independent Toggle Controls */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Core Settings</h3>

              {/* Stock Management System Toggle */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <Label
                    htmlFor="enableStockManagement"
                    className="text-base font-medium flex items-center gap-2"
                  >
                    <Settings className="h-4 w-4" />
                    Stock Management System
                    {stockManagementActive && (
                      <Badge className="bg-green-500">✓ Active</Badge>
                    )}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Enables stock analytics, low stock alerts, out-of-stock
                    behavior controls, and filtering options.{" "}
                    <strong>Works independently</strong> - you can enable this
                    even without stock field.
                  </p>
                </div>
                <Switch
                  id="enableStockManagement"
                  checked={stockData.isEnabled}
                  onCheckedChange={(checked) =>
                    setStockData((prev) => ({ ...prev, isEnabled: checked }))
                  }
                />
              </div>

              {/* Stock Field Toggle */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <Label
                    htmlFor="enableStockField"
                    className="text-base font-medium flex items-center gap-2"
                  >
                    <Database className="h-4 w-4" />
                    Stock Field in Products
                    {stockFieldActive && (
                      <Badge className="bg-green-500">✓ Active</Badge>
                    )}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Adds the stock quantity field to product creation and
                    editing forms.
                    <strong> Works independently</strong> - you can enable this
                    to just track quantities without other stock features.
                  </p>
                </div>
                <Switch
                  id="enableStockField"
                  checked={stockData.enableStockField}
                  onCheckedChange={(checked) =>
                    setStockData((prev) => ({
                      ...prev,
                      enableStockField: checked,
                    }))
                  }
                />
              </div>
            </div>

            {/* FIXED: Show different settings based on what's enabled */}
            {(stockManagementActive || stockFieldActive) && (
              <div className="border-t pt-6">
                <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Advanced Settings
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Show threshold setting if management is enabled */}
                  {stockManagementActive && (
                    <div className="space-y-2">
                      <Label htmlFor="lowStockThreshold">
                        Low Stock Threshold
                      </Label>
                      <Input
                        id="lowStockThreshold"
                        type="number"
                        min="0"
                        value={stockData.lowStockThreshold}
                        onChange={(e) =>
                          setStockData((prev) => ({
                            ...prev,
                            lowStockThreshold: parseInt(e.target.value) || 0,
                          }))
                        }
                      />
                      <p className="text-sm text-muted-foreground">
                        Show low stock warning when quantity is at or below this
                        number
                        {!stockFieldActive &&
                          " (requires Stock Field to be enabled)"}
                      </p>
                    </div>
                  )}

                  {stockManagementActive && (
                    <div className="space-y-2">
                      <Label htmlFor="stockReservationTime">
                        Stock Reservation Time (minutes)
                      </Label>
                      <Input
                        id="stockReservationTime"
                        type="number"
                        min="5"
                        max="120"
                        value={stockData.stockReservationTime}
                        onChange={(e) =>
                          setStockData((prev) => ({
                            ...prev,
                            stockReservationTime:
                              parseInt(e.target.value) || 15,
                          }))
                        }
                      />
                      <p className="text-sm text-muted-foreground">
                        How long to hold stock in cart before releasing it
                      </p>
                    </div>
                  )}
                </div>

                {/* Show behavior settings if management is enabled */}
                {stockManagementActive && (
                  <>
                    <div className="space-y-2 mt-4">
                      <Label htmlFor="outOfStockBehavior">
                        Out of Stock Behavior
                      </Label>
                      <Select
                        value={stockData.outOfStockBehavior}
                        onValueChange={(value) =>
                          setStockData((prev) => ({
                            ...prev,
                            outOfStockBehavior: value,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hide">
                            Hide products when out of stock
                          </SelectItem>
                          <SelectItem value="show">
                            Show products but disable purchase
                          </SelectItem>
                          <SelectItem value="backorder">
                            Allow backorders
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      {!stockFieldActive && (
                        <p className="text-sm text-yellow-600">
                          ⚠️ This setting requires Stock Field to be enabled to
                          work effectively
                        </p>
                      )}
                    </div>

                    <div className="space-y-4 mt-4">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="trackStockQuantity"
                          checked={stockData.trackStockQuantity}
                          onCheckedChange={(checked) =>
                            setStockData((prev) => ({
                              ...prev,
                              trackStockQuantity: checked,
                            }))
                          }
                        />
                        <Label htmlFor="trackStockQuantity">
                          Track Individual Product Quantities
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="allowBackorders"
                          checked={stockData.allowBackorders}
                          onCheckedChange={(checked) =>
                            setStockData((prev) => ({
                              ...prev,
                              allowBackorders: checked,
                            }))
                          }
                        />
                        <Label htmlFor="allowBackorders">
                          Allow Backorders When Out of Stock
                        </Label>
                      </div>
                      {!stockFieldActive && (
                        <p className="text-sm text-yellow-600 ml-6">
                          ⚠️ Backorders require Stock Field to determine stock
                          levels
                        </p>
                      )}
                    </div>

                    {stockData.allowBackorders && (
                      <Alert className="mt-4">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          When backorders are enabled, customers can purchase
                          products even when they're out of stock. Make sure to
                          communicate delivery expectations clearly.
                          {!stockFieldActive && (
                            <span className="block mt-1 font-medium text-yellow-600">
                              Note: Enable Stock Field to track actual stock
                              levels for backorders.
                            </span>
                          )}
                        </AlertDescription>
                      </Alert>
                    )}
                  </>
                )}

                {/* Show field-only features if only stock field is enabled */}
                {stockFieldActive && !stockManagementActive && (
                  <Alert className="mt-4">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <div className="font-medium">Stock Field Only Mode</div>
                      <p className="mt-1">
                        You can add stock quantities to products, but advanced
                        features like analytics, alerts, and out-of-stock
                        behavior controls are disabled. Enable "Stock Management
                        System" for full functionality.
                      </p>
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-6 border-t">
              <div className="flex items-center gap-2">
                {stockManagementActive && (
                  <Button variant="outline" type="button">
                    <BarChart3 className="mr-2 h-4 w-4" />
                    View Stock Analytics
                  </Button>
                )}
                {stockFieldActive && (
                  <Button variant="outline" type="button">
                    <Database className="mr-2 h-4 w-4" />
                    Manage Product Stock
                  </Button>
                )}
              </div>

              <Button type="submit" disabled={updateStock.isPending}>
                {updateStock.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Stock Settings
              </Button>
            </div>

            {/* FIXED: Help Section */}
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">How Stock Settings Work:</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>
                  <strong>Stock Management System:</strong> Enables analytics,
                  alerts, filtering (Low Stock, Out of Stock), and out-of-stock
                  behavior controls. Works even without stock quantities.
                </li>
                <li>
                  <strong>Stock Field in Products:</strong> Adds quantity field
                  to product forms so you can track how many items you have.
                  Works independently of management features.
                </li>
                <li>
                  <strong>Best Practice:</strong> Enable both for complete
                  inventory management, or enable individually based on your
                  needs.
                </li>
              </ul>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
