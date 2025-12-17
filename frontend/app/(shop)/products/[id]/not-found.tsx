// app/(shop)/products/[id]/not-found.tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShoppingBag, ArrowLeft, Search } from "lucide-react";

export default function ProductNotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-gray-50/30 dark:bg-gray-950/30">
      <div className="text-center max-w-md mx-auto px-4">
        {/* 404 Illustration */}
        <div className="mb-8">
          <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-full flex items-center justify-center">
            <ShoppingBag className="h-16 w-16 text-gray-400 dark:text-gray-500" />
          </div>
          <h1 className="text-6xl font-bold text-gray-300 dark:text-gray-700 mb-2">
            404
          </h1>
        </div>

        {/* Content */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Product Not Found
          </h2>
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
            The product you're looking for doesn't exist, has been removed, or
            the link might be broken.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-8 justify-center">
          <Link href="/shop">
            <Button className="w-full sm:w-auto" size="lg">
              <Search className="h-4 w-4 mr-2" />
              Browse Products
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" className="w-full sm:w-auto" size="lg">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>

        {/* Help Text */}
        <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Need help?{" "}
            <Link href="/contact" className="text-primary hover:underline">
              Contact our support team
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
