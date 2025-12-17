"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Loader2, Package, Truck, CheckCircle } from "lucide-react";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { formatPrice } from "@/lib/utils";
import { toast } from "sonner";

interface OrderDetailsDialogProps {
  order: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusIcons = {
  pending: Package,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: Package,
};

const statusColors = {
  pending: "secondary",
  processing: "default",
  shipped: "default",
  delivered: "default",
  cancelled: "destructive",
} as const;

export function OrderDetailsDialog({
  order,
  open,
  onOpenChange,
}: OrderDetailsDialogProps) {
  const [status, setStatus] = useState(order?.orderStatus || "pending");
  const [trackingNumber, setTrackingNumber] = useState(
    order?.trackingNumber || ""
  );
  const queryClient = useQueryClient();

  const updateOrderMutation = useMutation({
    mutationFn: async (data: { status: string; trackingNumber?: string }) => {
      const response = await api.put(`/admin/orders/${order._id}/status`, data);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Order status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to update order");
    },
  });

  const handleUpdateStatus = () => {
    updateOrderMutation.mutate({
      status,
      ...(status === "shipped" && { trackingNumber }),
    });
  };

  if (!order) return null;

  const StatusIcon = statusIcons[order.orderStatus as keyof typeof statusIcons];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Order Details - {order.orderNumber}</DialogTitle>
          <DialogDescription>
            View and manage order information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Status */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center space-x-3">
              <StatusIcon className="h-5 w-5" />
              <div>
                <p className="font-medium">Order Status</p>
                <Badge
                  variant={
                    statusColors[order.orderStatus as keyof typeof statusColors]
                  }
                >
                  {order.orderStatus}
                </Badge>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Order Date</p>
              <p className="font-medium">
                {format(new Date(order.createdAt), "PPP")}
              </p>
            </div>
          </div>

          {/* Customer Information */}
          <div>
            <h3 className="font-semibold mb-3">Customer Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Name</Label>
                <p className="font-medium">{order.user.name}</p>
              </div>
              <div>
                <Label>Email</Label>
                <p className="font-medium">{order.user.email}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Shipping Address */}
          <div>
            <h3 className="font-semibold mb-3">Shipping Address</h3>
            <div className="bg-muted p-4 rounded-lg">
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                {order.shippingAddress.zipCode}
              </p>
              <p>{order.shippingAddress.country}</p>
              <p className="mt-2">
                <span className="text-muted-foreground">Phone:</span>{" "}
                {order.shippingAddress.phone}
              </p>
            </div>
          </div>

          <Separator />

          {/* Order Items */}
          <div>
            <h3 className="font-semibold mb-3">Order Items</h3>
            <div className="space-y-3">
              {order.orderItems.map((item: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center space-x-4 p-3 bg-muted rounded-lg"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-16 w-16 object-cover rounded"
                  />
                  <div className="flex-1">
                    <p className="font-medium">{item.name}</p>
                    {item.variant && (
                      <p className="text-sm text-muted-foreground">
                        {item.variant.name}: {item.variant.option}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatPrice(item.price)}</p>
                    <p className="text-sm text-muted-foreground">
                      Qty: {item.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Payment Summary */}
          <div>
            <h3 className="font-semibold mb-3">Payment Summary</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPrice(order.itemsPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>{formatPrice(order.taxPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>{formatPrice(order.shippingPrice)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span>{formatPrice(order.totalPrice)}</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Badge variant={order.isPaid ? "default" : "secondary"}>
                {order.isPaid ? "Paid" : "Unpaid"}
              </Badge>
              {order.isPaid && order.paidAt && (
                <span className="text-sm text-muted-foreground">
                  Paid on {format(new Date(order.paidAt), "PPP")}
                </span>
              )}
            </div>
          </div>

          <Separator />

          {/* Update Status */}
          <div>
            <h3 className="font-semibold mb-3">Update Order Status</h3>
            <div className="space-y-4">
              <div>
                <Label>Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="shipped">Shipped</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {status === "shipped" && (
                <div>
                  <Label>Tracking Number</Label>
                  <Input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Enter tracking number"
                  />
                </div>
              )}

              {order.trackingNumber && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Current Tracking Number
                  </p>
                  <p className="font-medium">{order.trackingNumber}</p>
                </div>
              )}

              <Button
                onClick={handleUpdateStatus}
                disabled={
                  updateOrderMutation.isPending || status === order.orderStatus
                }
                className="w-full"
              >
                {updateOrderMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Update Status
              </Button>
            </div>
          </div>

          {/* Delivery Information */}
          {order.isDelivered && order.deliveredAt && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium">
                Delivered on {format(new Date(order.deliveredAt), "PPP")}
              </p>
            </div>
          )}

          {/* Notes */}
          {order.notes && (
            <div>
              <h3 className="font-semibold mb-3">Order Notes</h3>
              <p className="text-muted-foreground">{order.notes}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
