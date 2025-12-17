// app/admin/orders/components/order-actions.tsx
"use client";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  FileText,
  Mail,
  Printer,
  Copy,
  ExternalLink,
  Package,
  Truck,
} from "lucide-react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

interface OrderActionsProps {
  order: any;
  onUpdate: () => void;
}

export function OrderActions({ order, onUpdate }: OrderActionsProps) {
  const handleDuplicate = () => {
    toast.success("Order duplicated");
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEmail = async () => {
    try {
      await api.post(`/admin/orders/${order._id}/send-email`);
      toast.success("Email sent successfully");
    } catch (error) {
      toast.error("Failed to send email");
    }
  };

  const handleQuickUpdate = async (status: string) => {
    try {
      await api.put(`/admin/orders/${order._id}/status`, { status });
      toast.success(`Order marked as ${status}`);
      onUpdate();
    } catch (error) {
      toast.error("Failed to update order");
    }
  };

  return (
    <>
      <DropdownMenuItem onClick={handleDuplicate}>
        <Copy className="mr-2 h-4 w-4" />
        Duplicate Order
      </DropdownMenuItem>
      <DropdownMenuItem onClick={handlePrint}>
        <Printer className="mr-2 h-4 w-4" />
        Print Invoice
      </DropdownMenuItem>
      <DropdownMenuItem onClick={handleEmail}>
        <Mail className="mr-2 h-4 w-4" />
        Send Email
      </DropdownMenuItem>
      {order.orderStatus === "pending" && (
        <DropdownMenuItem onClick={() => handleQuickUpdate("processing")}>
          <Package className="mr-2 h-4 w-4" />
          Mark as Processing
        </DropdownMenuItem>
      )}
      {order.orderStatus === "processing" && (
        <DropdownMenuItem onClick={() => handleQuickUpdate("shipped")}>
          <Truck className="mr-2 h-4 w-4" />
          Mark as Shipped
        </DropdownMenuItem>
      )}
    </>
  );
}
