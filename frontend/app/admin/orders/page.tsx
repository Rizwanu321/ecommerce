// app/admin/orders/page.tsx
import { Metadata } from "next";
import { OrdersTable } from "./components/orders-table";
import { OrderStats } from "./components/order-stats";

export const metadata: Metadata = {
  title: "Orders Management | Admin Dashboard",
  description: "Manage and track all customer orders",
};

export default function OrdersPage() {
  return (
    <div className="container mx-auto py-6 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Orders Management</h1>
        <p className="text-muted-foreground">
          View and manage all customer orders, update statuses, and track
          shipments.
        </p>
      </div>

      {/* Stats Overview */}
      <OrderStats />

      {/* Orders Table */}
      <OrdersTable />
    </div>
  );
}
