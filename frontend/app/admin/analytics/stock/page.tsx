// frontend/app/admin/analytics/stock/page.tsx
"use client";

import { EnhancedStockAnalytics } from "./components/stock-analytics-management";

export default function StockAnalyticsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/20 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Stock Analytics
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              Real-time inventory insights across products and variants
            </p>
          </div>
        </div>

        <EnhancedStockAnalytics />
      </div>
    </div>
  );
}
