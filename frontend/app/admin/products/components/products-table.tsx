"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Edit,
  Trash2,
  MoreVertical,
  Eye,
  Copy,
  Package,
  RotateCcw,
  Zap,
  Tag,
  Sparkles,
  EyeOff,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Image from "next/image";
import { PriceDisplay } from "@/components/ui/price-display";
import { EditProductDialog } from "./edit-product-dialog";
import { EnhancedDeleteProductDialog } from "./delete-product-dialog";
import { ProductDetailsDialog } from "./product-details-dialog";
import { RestoreProductDialog } from "./restore-product-dialog";
import { useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { QuickVariantStockEditor } from "./QuickVariantStockEditor";

interface EnhancedProductsTableProps {
  products: any[];
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  includeDeleted?: boolean;
  onPageChange: (page: number) => void;
  onProductUpdate?: () => void;
}

export function EnhancedProductsTable({
  products,
  isLoading,
  currentPage,
  totalPages,
  includeDeleted = false,
  onPageChange,
  onProductUpdate,
}: EnhancedProductsTableProps) {
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [hoveredImage, setHoveredImage] = useState<string | null>(null);

  const router = useRouter();

  // Helper functions
  const getFieldValue = (product: any, fieldKey: string) => {
    const field = product.customFields?.find(
      (f: any) => f.fieldKey === fieldKey
    );
    return field?.value;
  };

  const getCategoryDisplay = (product: any): string => {
    if (product.categoryInfo?.path) {
      return product.categoryInfo.path;
    }
    if (product.categoryInfo?.name) {
      return product.categoryInfo.name;
    }
    return "Uncategorized";
  };

  // Action handlers
  const handleEdit = (product: any) => {
    if (product.isDeleted) return;
    router.push(`/admin/products/edit/${product._id}`);
  };

  const handleDelete = (product: any) => {
    setSelectedProduct(product);
    setDeleteDialogOpen(true);
  };

  const handleRestore = (product: any) => {
    setSelectedProduct(product);
    setRestoreDialogOpen(true);
  };

  const handleViewDetails = (product: any) => {
    setSelectedProduct(product);
    setDetailsDialogOpen(true);
  };

  const handleDuplicate = (product: any) => {
    // Implementation for duplicate
    console.log("Duplicate product:", product._id);
  };

  // Separate deleted products
  const activeProducts = products.filter((p) => !p.isDeleted);
  const deletedProducts = products.filter((p) => p.isDeleted);

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        {/* Desktop Loading */}
        <div className="hidden md:block space-y-3">
        {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
        {/* Mobile Loading */}
        <div className="md:hidden space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <Skeleton className="h-20 w-20 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Product Card Component (Mobile View)
  const ProductCard = ({ product }: { product: any }) => {
    const images = getFieldValue(product, "images") || [];
    const name = getFieldValue(product, "name") || "Untitled";
    const price = getFieldValue(product, "price") || 0;
    const sku = getFieldValue(product, "sku") || "N/A";
    const categoryDisplay = getCategoryDisplay(product);

    return (
      <Card
        className={cn(
          "overflow-hidden transition-all duration-200 hover:shadow-lg",
          product.isDeleted && "opacity-60 bg-red-50 dark:bg-red-950/10 border-red-200 dark:border-red-800"
        )}
      >
        <CardContent className="p-0">
          <div className="flex gap-4 p-4">
            {/* Product Image */}
            <div className="relative h-24 w-24 flex-shrink-0 rounded-lg overflow-hidden border-2 group">
              {images[0] ? (
                <Image
                  src={images[0]}
                  alt={name}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-110"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 flex items-center justify-center">
                  <Package className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
              {product.isDeleted && (
                <div className="absolute inset-0 bg-red-500/20 backdrop-blur-[1px] flex items-center justify-center">
                  <Trash2 className="h-5 w-5 text-red-600" />
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <h3 className="font-semibold line-clamp-2 text-sm" title={name}>
                  {name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  SKU: {sku}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="text-xs max-w-[120px]">
                  <Tag className="h-3 w-3 mr-1 flex-shrink-0" />
                  <span className="truncate block">{categoryDisplay.split(" > ").pop()}</span>
                </Badge>
                <Badge
                  className={cn(
                    "text-xs font-medium",
                    product.isDeleted
                      ? "bg-red-500"
                      : product.isActive
                      ? "bg-gradient-to-r from-green-500 to-emerald-600"
                      : "bg-gradient-to-r from-orange-500 to-orange-600"
                  )}
                >
                  {product.isDeleted ? "Deleted" : product.isActive ? "Active" : "Inactive"}
                </Badge>
                {product.hasVariants && (
                  <Badge variant="secondary" className="text-xs">
                    <Package className="h-3 w-3 mr-1" />
                    {product.variants?.length || 0} variants
                  </Badge>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="text-lg font-bold">
                  <PriceDisplay 
                    price={price} 
                    size="lg" 
                    className="text-blue-600 dark:text-blue-400"
                    showTax={false}
                  />
                </div>

                <div className="flex items-center gap-1">
                  {product.hasVariants && !product.isDeleted && (
                    <QuickVariantStockEditor
                      product={product}
                      onSuccess={onProductUpdate}
                    />
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewDetails(product)}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </DropdownMenuItem>
                      {!product.isDeleted && (
                        <>
                          <DropdownMenuItem onClick={() => handleEdit(product)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDuplicate(product)}>
                            <Copy className="mr-2 h-4 w-4" />
                            Duplicate
                          </DropdownMenuItem>
                        </>
                      )}
                      {product.isDeleted && (
                        <DropdownMenuItem onClick={() => handleRestore(product)}>
                          <RotateCcw className="mr-2 h-4 w-4" />
                          Restore
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className={product.isDeleted ? "text-red-600" : "text-orange-600"}
                        onClick={() => handleDelete(product)}
                      >
                        {product.isDeleted ? (
                          <>
                            <Zap className="mr-2 h-4 w-4" />
                            Delete Permanently
                          </>
                        ) : (
                          <>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </>
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Table Row Component (Desktop View)
  const ProductRow = ({ product }: { product: any }) => {
    const images = getFieldValue(product, "images") || [];
    const name = getFieldValue(product, "name") || "Untitled";
    const price = getFieldValue(product, "price") || 0;
    const sku = getFieldValue(product, "sku") || "N/A";
    const categoryDisplay = getCategoryDisplay(product);

    return (
      <TableRow
        className={cn(
          "group transition-colors hover:bg-accent/50",
          product.isDeleted && "opacity-60 bg-red-50 dark:bg-red-950/10"
        )}
      >
        {/* Image */}
        <TableCell className="w-[80px]">
          <div
            className="relative h-16 w-16 rounded-lg overflow-hidden border-2 group-hover:border-primary transition-all duration-200 cursor-pointer"
            onMouseEnter={() => setHoveredImage(product._id)}
            onMouseLeave={() => setHoveredImage(null)}
          >
            {images[0] ? (
              <Image
                src={images[0]}
                alt={name}
                fill
                className={cn(
                  "object-cover transition-all duration-300",
                  hoveredImage === product._id && "scale-110"
                )}
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 flex items-center justify-center">
                <Package className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            {product.isDeleted && (
              <div className="absolute inset-0 bg-red-500/20 backdrop-blur-[1px] flex items-center justify-center">
                <Trash2 className="h-4 w-4 text-red-600" />
              </div>
            )}
          </div>
        </TableCell>

        {/* Product Name & SKU */}
        <TableCell className="min-w-[200px] max-w-[300px]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="font-semibold line-clamp-1 group-hover:text-primary transition-colors" title={name}>
                {name}
              </p>
              {product.isDeleted && (
                <Badge variant="destructive" className="text-xs">
                  Deleted
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">SKU: {sku}</p>
          </div>
        </TableCell>

        {/* Category */}
        <TableCell className="hidden lg:table-cell">
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="outline" className="cursor-help max-w-[150px]">
                <Tag className="h-3 w-3 mr-1 flex-shrink-0" />
                <span className="truncate block">{categoryDisplay.split(" > ").pop()}</span>
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">{categoryDisplay}</p>
            </TooltipContent>
          </Tooltip>
        </TableCell>

        {/* Price */}
        <TableCell className="text-right">
          <div className="font-bold tabular-nums">
            <PriceDisplay 
              price={price} 
              size="md" 
              className="text-blue-600 dark:text-blue-400"
              showTax={false}
            />
          </div>
          </TableCell>

        {/* Variants */}
        <TableCell className="text-center hidden xl:table-cell">
          {product.hasVariants ? (
            <div className="flex items-center justify-center gap-2">
              <Badge variant="secondary" className="text-xs bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 border-blue-200 dark:border-blue-800">
                <Package className="h-3 w-3 mr-1" />
                {product.variants?.length || 0} variants
              </Badge>
              {!product.isDeleted && (
                <QuickVariantStockEditor
                  product={product}
                  onSuccess={onProductUpdate}
                />
              )}
            </div>
          ) : (
            <span className="text-muted-foreground text-xs">-</span>
          )}
        </TableCell>

        {/* Status */}
        <TableCell className="text-center hidden md:table-cell">
            <Badge
            className={cn(
              "font-medium",
                product.isDeleted
                ? "bg-gradient-to-r from-red-500 to-red-600"
                  : product.isActive
                ? "bg-gradient-to-r from-green-500 to-emerald-600"
                : "bg-gradient-to-r from-orange-500 to-orange-600"
            )}
          >
            {product.isDeleted ? (
              <Trash2 className="h-3 w-3 mr-1" />
            ) : product.isActive ? (
              <Sparkles className="h-3 w-3 mr-1" />
            ) : (
              <EyeOff className="h-3 w-3 mr-1" />
            )}
            {product.isDeleted ? "Deleted" : product.isActive ? "Active" : "Inactive"}
            </Badge>
        </TableCell>

        {/* Actions */}
        <TableCell className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleViewDetails(product)}>
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              {!product.isDeleted && (
                <>
                  <DropdownMenuItem onClick={() => handleEdit(product)}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDuplicate(product)}>
                    <Copy className="mr-2 h-4 w-4" />
                    Duplicate
                  </DropdownMenuItem>
                </>
              )}
              {product.isDeleted && (
                <DropdownMenuItem onClick={() => handleRestore(product)}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Restore
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className={product.isDeleted ? "text-red-600" : "text-orange-600"}
                onClick={() => handleDelete(product)}
              >
                {product.isDeleted ? (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Delete Permanently
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>
    );
  };

  // Empty State
  if (products.length === 0) {
    return (
      <Card className="border-2 border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="p-6 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 rounded-full mb-4">
            <Package className="h-12 w-12 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No Products Found</h3>
          <p className="text-sm text-muted-foreground text-center max-w-sm">
            {includeDeleted
              ? "No products match your current filters"
              : "Get started by adding your first product"}
          </p>
          {!includeDeleted && (
            <Button
              onClick={() => router.push("/admin/products/add")}
              className="mt-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Package className="h-4 w-4 mr-2" />
              Add Your First Product
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Deleted Products Alert */}
        {includeDeleted && deletedProducts.length > 0 && (
          <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
            <Trash2 className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800 dark:text-red-200">
              Showing {deletedProducts.length} deleted product(s). Deleted products appear with reduced opacity and limited actions.
            </AlertDescription>
          </Alert>
        )}

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {[...activeProducts, ...deletedProducts].map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
          </div>

        {/* Desktop Table View */}
        <div className="hidden md:block rounded-lg border-2 overflow-hidden bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 hover:bg-gradient-to-r">
                <TableHead className="w-[80px] font-semibold">Image</TableHead>
                <TableHead className="font-semibold min-w-[200px]">Product</TableHead>
                <TableHead className="hidden lg:table-cell font-semibold w-[150px]">Category</TableHead>
                <TableHead className="text-right font-semibold w-[120px]">Price</TableHead>
                <TableHead className="text-center hidden xl:table-cell font-semibold w-[140px]">Variants</TableHead>
                <TableHead className="text-center hidden md:table-cell font-semibold w-[120px]">Status</TableHead>
                <TableHead className="text-right font-semibold w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                    {/* Active Products */}
              {activeProducts.map((product) => (
                <ProductRow key={product._id} product={product} />
              ))}

                    {/* Separator for deleted products */}
              {includeDeleted && deletedProducts.length > 0 && activeProducts.length > 0 && (
                        <TableRow>
                  <TableCell colSpan={7} className="py-3 bg-red-50 dark:bg-red-950/10">
                    <div className="flex items-center justify-center gap-2 text-sm font-medium text-red-600">
                              <Trash2 className="h-4 w-4" />
                      <span>Deleted Products</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}

                    {/* Deleted Products */}
              {includeDeleted && deletedProducts.map((product) => (
                <ProductRow key={product._id} product={product} />
              ))}
              </TableBody>
            </Table>
          </div>

        {/* Modern Pagination */}
        {totalPages > 1 && (
          <Card className="border-2">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-sm text-muted-foreground">
                  Page <span className="font-semibold text-foreground">{currentPage}</span> of{" "}
                  <span className="font-semibold text-foreground">{totalPages}</span>
        </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>

                  {/* Page Numbers */}
                  <div className="hidden sm:flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }

                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => onPageChange(pageNum)}
                          className={cn(
                            "w-9 h-9",
                            currentPage === pageNum &&
                              "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                          )}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
      </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="gap-1"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

      {/* Dialogs */}
        {selectedProduct && (
          <>
            <ProductDetailsDialog
        product={selectedProduct}
              open={detailsDialogOpen}
              onOpenChange={setDetailsDialogOpen}
      />
      <EnhancedDeleteProductDialog
              product={selectedProduct}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onSuccess={onProductUpdate}
      />
      <RestoreProductDialog
              product={selectedProduct}
        open={restoreDialogOpen}
        onOpenChange={setRestoreDialogOpen}
        onSuccess={onProductUpdate}
      />
          </>
        )}
      </div>
    </TooltipProvider>
  );
}
