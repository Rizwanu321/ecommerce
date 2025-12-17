"use client";

import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface RecentOrdersProps {
  orders: Array<{
    _id: string;
    orderNumber: string;
    user: {
      name: string;
      email: string;
    };
    totalPrice: number;
    orderStatus: string;
    createdAt: string;
  }>;
}

const statusColors = {
  pending: "secondary",
  processing: "default",
  shipped: "default",
  delivered: "default",
  cancelled: "destructive",
} as const;

export function RecentOrders({ orders }: RecentOrdersProps) {
  if (!orders || orders.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No recent orders
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div key={order._id} className="flex items-center justify-between">
          <div className="flex-1 space-y-1 min-w-0">
            <p className="text-sm font-medium truncate">{order.user.name}</p>
            <p className="text-xs text-muted-foreground">{order.orderNumber}</p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Badge
              variant={
                statusColors[order.orderStatus as keyof typeof statusColors] ||
                "default"
              }
              className="text-xs"
            >
              {order.orderStatus}
            </Badge>
            <div className="text-sm font-medium whitespace-nowrap">
              {formatPrice(order.totalPrice)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
