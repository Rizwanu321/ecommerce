// app/admin/orders/components/order-status-select.tsx
"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface OrderStatusSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const statusFlow = {
  draft: ["pending", "cancelled"],
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export function OrderStatusSelect({
  value,
  onChange,
  disabled,
}: OrderStatusSelectProps) {
  const availableStatuses = statusFlow[value as keyof typeof statusFlow] || [];

  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={value} disabled>
          Current: {value}
        </SelectItem>
        {availableStatuses.length > 0 && (
          <>
            <div className="px-2 py-1.5 text-xs text-muted-foreground">
              Change to:
            </div>
            {availableStatuses.map((status) => (
              <SelectItem key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </SelectItem>
            ))}
          </>
        )}
      </SelectContent>
    </Select>
  );
}
