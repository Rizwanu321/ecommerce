// app/(shop)/products/[id]/components/ProductPageClient.tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { ProductGallery } from "./ProductGallery";
import { ProductInfo } from "./ProductInfo";
import { ProductTabs } from "./ProductTabs";
import { ProductReviews } from "./ProductReviews";
import { RelatedProducts } from "./RelatedProducts";
import { transformProductData } from "@/lib/product-utils";
import { api } from "@/lib/api";
import { Loader2 } from "lucide-react";

interface ProductPageClientProps {
  productId: string;
  initialData?: any;
}

export function ProductPageClient({
  productId,
  initialData,
}: ProductPageClientProps) {
  const {
    data: productData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const response = await api.get(`/products/${productId}`);
      return response.data.product;
    },
    initialData,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  if (isLoading) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-lg text-muted-foreground">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !productData) {
    notFound();
  }

  const product = transformProductData(productData);

  if (!product) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-4 lg:py-6 space-y-4">
      {/* Main Product Section - Amazon/Flipkart Style */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-6 lg:p-6">
          {/* Product Gallery */}
          <div className="lg:sticky lg:top-20 lg:self-start p-4 lg:p-0">
            <ProductGallery
              images={product.images}
              productName={product.name}
            />
          </div>

          {/* Product Information */}
          <div className="border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-gray-800 p-4 lg:pl-6 lg:pr-0">
            <ProductInfo product={product} rawProduct={productData} />
          </div>
        </div>
      </div>

      {/* Product Details Tabs */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
        <ProductTabs product={product} rawProduct={productData} />
      </div>

      {/* Reviews Section */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
        <ProductReviews productId={product._id} />
      </div>

      {/* Related Products */}
      {product.category && (
        <RelatedProducts
          categoryId={product.category}
          currentProductId={product._id}
        />
      )}
    </div>
  );
}
