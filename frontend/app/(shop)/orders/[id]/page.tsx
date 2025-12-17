"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Package, Truck, CheckCircle, Download } from "lucide-react";
import { useStoreSettings } from "@/contexts/store-settings-context";

const statusIcons = {
  pending: Package,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: Package,
};

export default function OrderDetailsPage() {
  const params = useParams();
  const { formatPrice, settings } = useStoreSettings();

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", params.id],
    queryFn: async () => {
      const { data } = await api.get(`/orders/${params.id}`);
      return data.order;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!order) {
    return <div>Order not found</div>;
  }

  const StatusIcon = statusIcons[order.orderStatus as keyof typeof statusIcons];

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Order Details</h1>
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Download Invoice
        </Button>
      </div>

      {/* Order Status */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex items-center space-x-4">
            <StatusIcon className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Order Status</p>
              <p className="text-lg font-semibold capitalize">
                {order.orderStatus}
              </p>
            </div>
          </div>
          {order.trackingNumber && (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">Tracking Number</p>
              <p className="font-medium">{order.trackingNumber}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Order Info */}
        <Card>
          <CardHeader>
            <CardTitle>Order Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Order Number</p>
              <p className="font-medium">{order.orderNumber}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Order Date</p>
              <p className="font-medium">
                {format(new Date(order.createdAt), "PPP")}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Payment Method</p>
              <p className="font-medium capitalize">{order.paymentMethod}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Payment Status</p>
              <Badge variant={order.isPaid ? "default" : "secondary"}>
                {order.isPaid ? "Paid" : "Unpaid"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Shipping Address */}
        <Card>
          <CardHeader>
            <CardTitle>Shipping Address</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                {order.shippingAddress.zipCode}
              </p>
              <p>{order.shippingAddress.country}</p>
              <p className="pt-2">Phone: {order.shippingAddress.phone}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Order Items */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Order Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {order.orderItems.map((item: any) => (
              <div key={item._id} className="flex items-center space-x-4">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-20 object-cover rounded"
                />
                <div className="flex-1">
                  <h4 className="font-medium">{item.name}</h4>
                  {item.variant && (
                    <p className="text-sm text-muted-foreground">
                      {item.variant.name}: {item.variant.option}
                    </p>
                  )}
                  <p className="text-sm">Quantity: {item.quantity}</p>
                </div>
                <p className="font-medium">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <Separator className="my-4" />

          {/* Order Summary */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPrice(order.itemsPrice)}</span>
            </div>
            {order.shippingPrice > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span>{formatPrice(order.shippingPrice)}</span>
              </div>
            )}
            {order.taxPrice > 0 && settings?.tax?.isEnabled && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-2">
                  Tax
                  {settings.tax.taxIncluded && (
                    <Badge variant="secondary" className="text-[10px]">
                      Included
                    </Badge>
                  )}
                </span>
                <span className={cn(
                  settings.tax.taxIncluded && "text-muted-foreground"
                )}>
                  {settings.tax.taxIncluded ? "" : "+"}
                  {formatPrice(order.taxPrice)}
                </span>
              </div>
            )}
            <Separator className="my-2" />
            <div className="flex justify-between font-semibold text-lg">
              <span>Total</span>
              <span className="text-primary">{formatPrice(order.totalPrice)}</span>
            </div>
            {settings?.tax?.isEnabled && settings.tax.taxIncluded && order.taxPrice > 0 && (
              <p className="text-xs text-muted-foreground text-center pt-2">
                * Prices include {formatPrice(order.taxPrice)} in taxes
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
