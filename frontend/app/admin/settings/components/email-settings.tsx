// app/admin/settings/components/email-settings.tsx
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useUpdateEmailSettings } from "@/hooks/use-store-settings";
import { Loader2, Mail } from "lucide-react";

export function EmailSettings({ settings }: { settings: any }) {
  const [emailData, setEmailData] = useState({
    orderConfirmationEnabled: true,
    orderStatusUpdateEnabled: true,
    lowStockAlertsEnabled: true,
    adminNotificationEmail: "",
  });

  const updateEmail = useUpdateEmailSettings();

  useEffect(() => {
    if (settings) {
      setEmailData({
        orderConfirmationEnabled:
          settings.email?.orderConfirmationEnabled || true,
        orderStatusUpdateEnabled:
          settings.email?.orderStatusUpdateEnabled || true,
        lowStockAlertsEnabled: settings.email?.lowStockAlertsEnabled || true,
        adminNotificationEmail: settings.email?.adminNotificationEmail || "",
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateEmail.mutate(emailData);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Email Notification Settings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="adminEmail">Admin Notification Email</Label>
            <Input
              id="adminEmail"
              type="email"
              value={emailData.adminNotificationEmail}
              onChange={(e) =>
                setEmailData((prev) => ({
                  ...prev,
                  adminNotificationEmail: e.target.value,
                }))
              }
              placeholder="admin@example.com"
            />
            <p className="text-sm text-muted-foreground">
              Email address to receive admin notifications
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium">Email Notifications</h4>

            <div className="flex items-center space-x-2">
              <Switch
                id="orderConfirmation"
                checked={emailData.orderConfirmationEnabled}
                onCheckedChange={(checked) =>
                  setEmailData((prev) => ({
                    ...prev,
                    orderConfirmationEnabled: checked,
                  }))
                }
              />
              <Label htmlFor="orderConfirmation">
                Send order confirmation emails to customers
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="orderStatusUpdate"
                checked={emailData.orderStatusUpdateEnabled}
                onCheckedChange={(checked) =>
                  setEmailData((prev) => ({
                    ...prev,
                    orderStatusUpdateEnabled: checked,
                  }))
                }
              />
              <Label htmlFor="orderStatusUpdate">
                Send order status update emails
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="lowStockAlerts"
                checked={emailData.lowStockAlertsEnabled}
                onCheckedChange={(checked) =>
                  setEmailData((prev) => ({
                    ...prev,
                    lowStockAlertsEnabled: checked,
                  }))
                }
              />
              <Label htmlFor="lowStockAlerts">
                Send low stock alert emails to admin
              </Label>
            </div>
          </div>

          <Button type="submit" disabled={updateEmail.isPending}>
            {updateEmail.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Save Email Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
