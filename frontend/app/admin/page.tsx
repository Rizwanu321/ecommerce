"use client";

import { DashboardManagement } from "./components/dashboard-management";

export default function AdminDashboard() {
  return (
    <div className="container mx-auto px-2 sm:px-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Welcome back! Here's an overview of your store.
          </p>
        </div>
      </div>

      <DashboardManagement />
    </div>
  );
}
