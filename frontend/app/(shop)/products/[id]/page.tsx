// app/(shop)/products/[id]/page.tsx
import { Metadata } from "next";
import { ProductPageClient } from "./components/ProductPageClient";
import { Breadcrumb } from "./components/Breadcrumb";
import { transformProductData } from "@/lib/product-utils";
import { api } from "@/lib/api";
import { cookies } from "next/headers";

interface ProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

// Server-side data fetching for initial load and SEO
async function getProduct(id: string) {
  try {
    const response = await api.get(`/products/${id}`);

    if (!response.data) {
      return null;
    }

    return response.data.product;
  } catch (error) {
    console.error("Error fetching product:", error);
    return null;
  }
}

// Generate metadata for SEO
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  const transformedProduct = transformProductData(product);
  const firstImage = transformedProduct?.images?.[0];

  return {
    title: `${transformedProduct?.name || "Product"} - Your Store`,
    description:
      transformedProduct?.shortDescription ||
      transformedProduct?.description ||
      "Product details",
    openGraph: {
      title: transformedProduct?.name || "Product",
      description: transformedProduct?.shortDescription || "Product details",
      images: firstImage ? [firstImage] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: transformedProduct?.name || "Product",
      description: transformedProduct?.shortDescription || "Product details",
      images: firstImage ? [firstImage] : [],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  // Fetch initial data server-side
  const { id } = await params;
  const initialProductData = await getProduct(id);

  if (!initialProductData) {
    return (
      <div className="min-h-screen bg-gray-50/30 dark:bg-gray-950/30">
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Product Not Found
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            The product you're looking for doesn't exist or has been removed.
          </p>
        </div>
      </div>
    );
  }

  const transformedProduct = transformProductData(initialProductData);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Breadcrumb */}
      <div className="bg-white dark:bg-gray-900 border-b">
        <div className="container mx-auto px-4 py-3">
          <Breadcrumb product={transformedProduct} />
        </div>
      </div>

      {/* Client Component with React Query */}
      <ProductPageClient
        productId={id}
        initialData={initialProductData}
      />
    </div>
  );
}
