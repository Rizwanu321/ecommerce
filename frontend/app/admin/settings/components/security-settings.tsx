// app/admin/settings/components/security-settings.tsx
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useUpdateSecuritySettings } from "@/hooks/use-store-settings";
import { Loader2, Shield } from "lucide-react";

export function SecuritySettings({ settings }: { settings: any }) {
  const [securityData, setSecurityData] = useState({
    requireEmailVerification: false,
    passwordMinLength: 6,
    enableTwoFactor: false,
    sessionTimeout: 60,
  });

  const updateSecurity = useUpdateSecuritySettings();

  useEffect(() => {
    if (settings) {
      setSecurityData({
        requireEmailVerification:
          settings.security?.requireEmailVerification || false,
        passwordMinLength: settings.security?.passwordMinLength || 6,
        enableTwoFactor: settings.security?.enableTwoFactor || false,
        sessionTimeout: settings.security?.sessionTimeout || 60,
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSecurity.mutate(securityData);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Security Settings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="passwordMinLength">Minimum Password Length</Label>
              <Input
                id="passwordMinLength"
                type="number"
                min="4"
                max="20"
                value={securityData.passwordMinLength}
                onChange={(e) =>
                  setSecurityData((prev) => ({
                    ...prev,
                    passwordMinLength: parseInt(e.target.value),
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
              <Input
                id="sessionTimeout"
                type="number"
                min="15"
                max="480"
                value={securityData.sessionTimeout}
                onChange={(e) =>
                  setSecurityData((prev) => ({
                    ...prev,
                    sessionTimeout: parseInt(e.target.value),
                  }))
                }
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="requireEmailVerification"
                checked={securityData.requireEmailVerification}
                onCheckedChange={(checked) =>
                  setSecurityData((prev) => ({
                    ...prev,
                    requireEmailVerification: checked,
                  }))
                }
              />
              <Label htmlFor="requireEmailVerification">
                Require email verification for new accounts
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="enableTwoFactor"
                checked={securityData.enableTwoFactor}
                onCheckedChange={(checked) =>
                  setSecurityData((prev) => ({
                    ...prev,
                    enableTwoFactor: checked,
                  }))
                }
              />
              <Label htmlFor="enableTwoFactor">
                Enable two-factor authentication (Coming soon)
              </Label>
            </div>
          </div>

          <Button type="submit" disabled={updateSecurity.isPending}>
            {updateSecurity.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Save Security Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
