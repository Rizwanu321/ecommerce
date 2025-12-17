"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { StatsCards, Overview, RecentOrders } from ".";

export function DashboardManagement() {
  // Fetch dashboard stats
  const {
    data: stats,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const { data } = await api.get("/admin/dashboard");
      return data;
    },
  });

  if (error) {
    return (
      <Card className="p-8 text-center">
        <p className="text-destructive">Failed to load dashboard data</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <StatsCards stats={stats} isLoading={isLoading} />

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-1">Revenue Overview</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Monthly revenue for the current year
            </p>
            <Overview data={stats?.revenueChart || []} />
          </div>
        </Card>

        <Card className="col-span-3">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-1">Recent Orders</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Latest orders from your store
            </p>
            <RecentOrders orders={stats?.recentOrders || []} />
          </div>
        </Card>
      </div>
    </div>
  );
}
