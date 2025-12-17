// app/admin/settings/components/display-settings.tsx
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
import { useUpdateDisplaySettings } from "@/hooks/use-store-settings";
import { Loader2, Monitor } from "lucide-react";

export function DisplaySettings({ settings }: { settings: any }) {
  const [displayData, setDisplayData] = useState({
    productsPerPage: 12,
    showOutOfStock: true,
    showStockCount: true,
    defaultSortBy: "date",
    enableReviews: true,
    enableWishlist: true,
  });

  const updateDisplay = useUpdateDisplaySettings();

  useEffect(() => {
    if (settings) {
      setDisplayData({
        productsPerPage: settings.display?.productsPerPage || 12,
        showOutOfStock: settings.display?.showOutOfStock || true,
        showStockCount: settings.display?.showStockCount || true,
        defaultSortBy: settings.display?.defaultSortBy || "date",
        enableReviews: settings.display?.enableReviews || true,
        enableWishlist: settings.display?.enableWishlist || true,
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateDisplay.mutate(displayData);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Monitor className="h-5 w-5" />
          Display Settings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="productsPerPage">Products per page</Label>
              <Input
                id="productsPerPage"
                type="number"
                min="6"
                max="100"
                value={displayData.productsPerPage}
                onChange={(e) =>
                  setDisplayData((prev) => ({
                    ...prev,
                    productsPerPage: parseInt(e.target.value),
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="defaultSortBy">Default product sorting</Label>
              <Select
                value={displayData.defaultSortBy}
                onValueChange={(value) =>
                  setDisplayData((prev) => ({ ...prev, defaultSortBy: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="price">Price</SelectItem>
                  <SelectItem value="date">Date added</SelectItem>
                  <SelectItem value="popularity">Popularity</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium">Product Display Options</h4>

            <div className="flex items-center space-x-2">
              <Switch
                id="showOutOfStock"
                checked={displayData.showOutOfStock}
                onCheckedChange={(checked) =>
                  setDisplayData((prev) => ({
                    ...prev,
                    showOutOfStock: checked,
                  }))
                }
              />
              <Label htmlFor="showOutOfStock">Show out of stock products</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="showStockCount"
                checked={displayData.showStockCount}
                onCheckedChange={(checked) =>
                  setDisplayData((prev) => ({
                    ...prev,
                    showStockCount: checked,
                  }))
                }
              />
              <Label htmlFor="showStockCount">
                Show stock count on product pages
              </Label>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium">Feature Settings</h4>

            <div className="flex items-center space-x-2">
              <Switch
                id="enableReviews"
                checked={displayData.enableReviews}
                onCheckedChange={(checked) =>
                  setDisplayData((prev) => ({
                    ...prev,
                    enableReviews: checked,
                  }))
                }
              />
              <Label htmlFor="enableReviews">Enable product reviews</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="enableWishlist"
                checked={displayData.enableWishlist}
                onCheckedChange={(checked) =>
                  setDisplayData((prev) => ({
                    ...prev,
                    enableWishlist: checked,
                  }))
                }
              />
              <Label htmlFor="enableWishlist">Enable wishlist feature</Label>
            </div>
          </div>

          <Button type="submit" disabled={updateDisplay.isPending}>
            {updateDisplay.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Save Display Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
