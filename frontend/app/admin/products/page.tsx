// frontend/app/admin/products/page.tsx
"use client";

import { EnhancedProductManagement } from "./components/product-management";

export default function ProductsPage() {
  return (
    <div className="h-full">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Products
            </h1>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              Manage your product inventory
            </p>
          </div>
        </div>

        <EnhancedProductManagement />
      </div>
    </div>
  );
}
