// app/(shop)/products/[id]/components/Breadcrumb.tsx
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbProps {
  product: any;
}

export function Breadcrumb({ product }: BreadcrumbProps) {
  return (
    <nav className="flex items-center gap-2 text-xs sm:text-sm text-gray-600 dark:text-gray-400 overflow-x-auto scrollbar-hide">
      <Link
        href="/"
        className="flex items-center hover:text-primary transition-colors flex-shrink-0"
      >
        <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1" />
        <span className="hidden sm:inline">Home</span>
      </Link>

      <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />

      <Link
        href="/products"
        className="hover:text-primary transition-colors flex-shrink-0"
      >
        Products
      </Link>

      {product.categoryInfo && (
        <>
          <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
          <Link
            href={`/categories/${product.category}`}
            className="hover:text-primary transition-colors truncate max-w-[100px] sm:max-w-[150px]"
          >
            {product.categoryInfo.name}
          </Link>
        </>
      )}

      <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />

      <span className="text-gray-900 dark:text-gray-100 font-medium truncate max-w-[150px] sm:max-w-[250px]">
        {product.name}
      </span>
    </nav>
  );
}
