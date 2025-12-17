// frontend/app/admin/analytics/stock/history/page.tsx
"use client";

import { useState } from "react";
import { StockHistoryTab } from "../components/stock-history/StockHistoryTab";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { History, Package, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function StockHistoryPage() {
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [search, setSearch] = useState("");

  const { data: products } = useQuery({
    queryKey: ["products-list", search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      params.append("limit", "100");

      const { data } = await api.get(`/products?${params}`);
      return data.products;
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/20 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Stock Movement History
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              Track all stock changes and movements across your inventory
            </p>
          </div>
        </div>

        {/* Product Selector */}
        <Card className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={selectedProduct} onValueChange={setSelectedProduct}>
              <SelectTrigger className="w-full lg:w-[300px]">
                <SelectValue placeholder="Select a product">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    <span>Select a product</span>
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {products?.map((product: any) => (
                  <SelectItem key={product._id} value={product._id}>
                    <div className="flex items-center gap-2">
                      {product.hasVariants && (
                        <Badge variant="outline" className="text-xs">
                          Variant
                        </Badge>
                      )}
                      <span>{product.name || "Unnamed Product"}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Stock History Content */}
        <StockHistoryTab productId={selectedProduct} />
      </div>
    </div>
  );
}
