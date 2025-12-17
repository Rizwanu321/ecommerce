// app/admin/orders/components/order-details-dialog.tsx
"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatPrice, cn } from "@/lib/utils";
import { format } from "date-fns";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import { OrderStatusSelect } from "./order-status-select";
import {
  Package,
  User,
  MapPin,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  Truck,
  FileText,
  Download,
  Printer,
  Send,
  Clock,
  CheckCircle,
} from "lucide-react";
import Image from "next/image";

interface OrderDetailsDialogProps {
  order: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OrderDetailsDialog({
  order,
  open,
  onOpenChange,
}: OrderDetailsDialogProps) {
  const [trackingNumber, setTrackingNumber] = useState(
    order.trackingNumber || ""
  );

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      await api.put(`/admin/orders/${order._id}/status`, data);
    },
    onSuccess: () => {
      toast.success("Order updated successfully");
      onOpenChange(false);
    },
    onError: () => {
      toast.error("Failed to update order");
    },
  });

  const handleStatusUpdate = (status: string) => {
    updateMutation.mutate({ status, trackingNumber });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    // Export order as PDF
    toast.success("Exporting order...");
  };

  const handleSendEmail = () => {
    // Send order details via email
    toast.success("Sending email...");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="pb-4">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">
              Order Details - {order.orderNumber}
            </DialogTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handlePrint}>
                <Printer className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleExport}>
                <Download className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleSendEmail}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <Tabs
          defaultValue="details"
          className="flex-1 overflow-hidden flex flex-col"
        >
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="items">Items</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="actions">Actions</TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="details" className="space-y-6 p-6">
              {/* Customer Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Customer Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-start gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={order.user.avatar} />
                      <AvatarFallback>
                        {order.user.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-2 flex-1">
                      <div>
                        <p className="font-medium">{order.user.name}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {order.user.email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {order.shippingAddress.phone}
                          </span>
                        </div>
                      </div>
                      <div className="pt-2">
                        <p className="text-sm font-medium mb-1">
                          Shipping Address
                        </p>
                        <div className="text-sm text-muted-foreground">
                          <p>{order.shippingAddress.fullName}</p>
                          <p>{order.shippingAddress.address}</p>
                          <p>
                            {order.shippingAddress.city},{" "}
                            {order.shippingAddress.state}{" "}
                            {order.shippingAddress.zipCode}
                          </p>
                          <p>{order.shippingAddress.country}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Order Information */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Order Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Order Date
                      </span>
                      <span className="text-sm font-medium">
                        {format(new Date(order.createdAt), "PPP")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Order Status
                      </span>
                      <Badge variant="outline">{order.orderStatus}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Delivery Status
                      </span>
                      <Badge
                        variant={order.isDelivered ? "default" : "secondary"}
                      >
                        {order.isDelivered ? "Delivered" : "Not Delivered"}
                      </Badge>
                    </div>
                    {order.deliveredAt && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          Delivered On
                        </span>
                        <span className="text-sm font-medium">
                          {format(new Date(order.deliveredAt), "PPP")}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Payment Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Payment Method
                      </span>
                      <span className="text-sm font-medium capitalize">
                        {order.paymentMethod}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Payment Status
                      </span>
                      <Badge variant={order.isPaid ? "default" : "destructive"}>
                        {order.isPaid ? "Paid" : "Unpaid"}
                      </Badge>
                    </div>
                    {order.paidAt && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          Paid On
                        </span>
                        <span className="text-sm font-medium">
                          {format(new Date(order.paidAt), "PPP")}
                        </span>
                      </div>
                    )}
                    {order.trackingNumber && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          Tracking
                        </span>
                        <span className="text-sm font-mono">
                          {order.trackingNumber}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Order Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(order.itemsPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>{formatPrice(order.shippingPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax</span>
                    <span>{formatPrice(order.taxPrice)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-semibold">
                    <span>Total</span>
                    <span className="text-lg">
                      {formatPrice(order.totalPrice)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="items" className="p-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Order Items ({order.orderItems.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {order.orderItems.map((item: any, index: number) => (
                      <div
                        key={item._id}
                        className={cn(
                          "flex items-center gap-4 p-4 rounded-lg border",
                          index !== order.orderItems.length - 1 && "mb-4"
                        )}
                      >
                        <div className="relative h-20 w-20 overflow-hidden rounded-lg">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 space-y-1">
                          <h4 className="font-medium">{item.name}</h4>
                          {item.variant && (
                            <p className="text-sm text-muted-foreground">
                              {Object.entries(item.variant)
                                .filter(([k, v]) => v)
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(", ")}
                            </p>
                          )}
                          <div className="flex items-center gap-4 text-sm">
                            <span>Qty: {item.quantity}</span>
                            <span className="text-muted-foreground">×</span>
                            <span>{formatPrice(item.price)}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="timeline" className="p-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Order Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      {
                        title: "Order Placed",
                        date: order.createdAt,
                        icon: Package,
                        completed: true,
                      },
                      {
                        title: "Payment Received",
                        date: order.paidAt,
                        icon: CreditCard,
                        completed: order.isPaid,
                      },
                      {
                        title: "Order Processing",
                        date: order.processingAt,
                        icon: Clock,
                        completed: [
                          "processing",
                          "shipped",
                          "delivered",
                        ].includes(order.orderStatus),
                      },
                      {
                        title: "Order Shipped",
                        date: order.shippedAt,
                        icon: Truck,
                        completed: ["shipped", "delivered"].includes(
                          order.orderStatus
                        ),
                      },
                      {
                        title: "Order Delivered",
                        date: order.deliveredAt,
                        icon: CheckCircle,
                        completed: order.isDelivered,
                      },
                    ].map((event, index) => (
                      <div key={index} className="flex gap-4">
                        <div className="relative flex flex-col items-center">
                          <div
                            className={cn(
                              "flex h-10 w-10 items-center justify-center rounded-full border-2",
                              event.completed
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/50 bg-background"
                            )}
                          >
                            <event.icon className="h-5 w-5" />
                          </div>
                          {index < 4 && (
                            <div
                              className={cn(
                                "absolute top-10 h-full w-0.5",
                                event.completed
                                  ? "bg-primary"
                                  : "bg-muted-foreground/50"
                              )}
                            />
                          )}
                        </div>
                        <div className="flex-1 pb-8">
                          <p className="font-medium">{event.title}</p>
                          {event.date && (
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(event.date), "PPp")}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="actions" className="p-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Update Order</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>Order Status</Label>
                    <OrderStatusSelect
                      value={order.orderStatus}
                      onChange={handleStatusUpdate}
                      disabled={updateMutation.isPending}
                    />
                  </div>

                  {order.orderStatus === "shipped" && (
                    <div className="space-y-2">
                      <Label htmlFor="tracking">Tracking Number</Label>
                      <Input
                        id="tracking"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Enter tracking number"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      disabled={updateMutation.isPending}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => handleStatusUpdate(order.orderStatus)}
                      disabled={updateMutation.isPending}
                    >
                      {updateMutation.isPending
                        ? "Updating..."
                        : "Update Order"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
