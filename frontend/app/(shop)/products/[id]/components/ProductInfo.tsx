// app/(shop)/products/[id]/components/ProductInfo.tsx
"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { PriceDisplay } from "@/components/ui/price-display";
import { useStoreSettings } from "@/contexts/store-settings-context";
import {
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  Share2,
  Truck,
  Shield,
  RefreshCw,
  Check,
  AlertCircle,
  Info,
  X,
} from "lucide-react";
import { calculateDiscountPercentage, cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart.store";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ProductInfoProps {
  product: any;
  rawProduct: any;
}

export function ProductInfo({ product, rawProduct }: ProductInfoProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [variantError, setVariantError] = useState<string>("");

  const addToCart = useCartStore((state) => state.addToCart);
  const { formatPrice } = useStoreSettings();

  // Get variant fields from the product
  const hasVariants = rawProduct?.hasVariants || false;
  const variants = rawProduct?.variants || [];
  const variantAttributes = rawProduct?.variantAttributes || [];

  // Initialize selectedAttributes
  useEffect(() => {
    if (hasVariants && variantAttributes.length > 0) {
      const initialAttributes: Record<string, string> = {};
      variantAttributes.forEach((attrKey: string) => {
        initialAttributes[attrKey] = "";
      });
      setSelectedAttributes(initialAttributes);
      setVariantError("Please select all options");
    }
  }, [hasVariants, variantAttributes]);

  // Find matching variant
  useEffect(() => {
    if (!hasVariants) return;

    const allSelected = variantAttributes.every((attr: any) => selectedAttributes[attr]);
    if (!allSelected) {
      setSelectedVariant(null);
      const missingAttributes = variantAttributes.filter((attr: any) => !selectedAttributes[attr]);
      if (missingAttributes.length > 0) {
        setVariantError(`Please select all options`);
      }
      return;
    }

    const variant = variants.find((v: any) =>
      variantAttributes.every((key: any) => v.attributes[key] === selectedAttributes[key])
    );

    setSelectedVariant(variant);
    if (!variant) {
      setVariantError("This combination is not available");
    } else if (!variant.isActive) {
      setVariantError("This variant is unavailable");
    } else {
      setVariantError("");
    }
  }, [selectedAttributes, variants, hasVariants, variantAttributes]);

  const handleAttributeChange = (attributeKey: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [attributeKey]: prev[attributeKey] === value ? "" : value,
    }));
    setQuantity(1);
  };

  const getCurrentPrice = () => {
    if (hasVariants && selectedVariant) {
      return {
        price: selectedVariant.price || product.price,
        comparePrice: selectedVariant.comparePrice || product.comparePrice,
      };
    }
    return {
      price: product.price,
      comparePrice: product.comparePrice,
    };
  };

  const { price: currentPrice, comparePrice: currentComparePrice } = getCurrentPrice();
  const discount = currentComparePrice ? calculateDiscountPercentage(currentComparePrice, currentPrice) : 0;

  const handleAddToCart = async () => {
    if (hasVariants && !selectedVariant) {
      toast.error(variantError || "Please select all options");
      return;
    }

    try {
      let cartVariant = undefined;
      if (hasVariants && selectedVariant) {
        cartVariant = {
          variantId: selectedVariant.variantId,
          attributes: selectedAttributes,
          sku: selectedVariant.sku,
          price: selectedVariant.price,
          comparePrice: selectedVariant.comparePrice,
        };
      }

      await addToCart(product._id, quantity, cartVariant);
      toast.success("Added to cart successfully!");
      setQuantity(1);
    } catch (error: any) {
      toast.error(error.message || "Failed to add to cart");
    }
  };

  const handleWishlist = () => {
    setIsWishlisted(!isWishlisted);
    toast.success(isWishlisted ? "Removed from wishlist" : "Added to wishlist");
  };

  // ✅ Professional Stock Management Logic
  const stockInfo = rawProduct?.stockInfo;
  const hasStockManagement = stockInfo?.hasStock === true;
  
  // Calculate current stock based on variant selection
  const getCurrentStock = () => {
    if (!hasStockManagement) return null;
    
    if (hasVariants && selectedVariant) {
      return selectedVariant.stock || 0;
    }
    
    return stockInfo?.totalStock || stockInfo?.availableStock || 0;
  };
  
  const stock = getCurrentStock();
  const isOutOfStock = hasStockManagement && stock === 0;
  const isLowStock = hasStockManagement && stock !== null && stock > 0 && stock <= 10;
  
  // Purchase validation
  const canPurchase = hasVariants 
    ? selectedVariant && selectedVariant.isActive && (!hasStockManagement || !isOutOfStock)
    : (!hasStockManagement || !isOutOfStock);

  return (
    <div className="space-y-4">
      {/* Brand */}
      {product.brand && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Brand: <span className="font-medium text-gray-900 dark:text-white">{product.brand}</span>
        </p>
      )}

      {/* Product Name */}
      <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white leading-tight">
        {product.name}
      </h1>

      {/* Rating */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-600 text-white rounded text-sm font-semibold">
          {product.ratings > 0 ? product.ratings.toFixed(1) : "0.0"}
          <Star className="h-3.5 w-3.5 fill-white" />
        </div>
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {product.numOfReviews || 0} ratings
        </span>
      </div>

      <Separator />

      {/* Price */}
      <div className="space-y-2">
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-3xl font-bold text-gray-900 dark:text-white">
            {formatPrice(currentPrice)}
          </span>
          {currentComparePrice && currentComparePrice > currentPrice && (
            <>
              <span className="text-lg text-gray-500 line-through">
                {formatPrice(currentComparePrice)}
              </span>
              <Badge className="bg-green-600 text-white font-semibold">
                {discount}% off
              </Badge>
            </>
          )}
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400">Inclusive of all taxes</p>
      </div>

      {/* Stock Status - Only show if stock management is enabled */}
      {hasStockManagement && (
        <div>
          {isOutOfStock ? (
            <Badge variant="destructive" className="font-semibold">
              <X className="h-3.5 w-3.5 mr-1" />
              Out of Stock
            </Badge>
          ) : isLowStock ? (
            <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 font-semibold">
              <AlertCircle className="h-3.5 w-3.5 mr-1" />
              Only {stock} left - Order soon!
            </Badge>
          ) : (
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 font-semibold">
              <Check className="h-3.5 w-3.5 mr-1" />
              In Stock
            </Badge>
          )}
        </div>
      )}
      
      {/* Info message for products without stock management */}
      {!hasStockManagement && (
        <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
          <Info className="h-4 w-4" />
          <span>Available for purchase</span>
        </div>
      )}

      <Separator />

      {/* Variant Selection */}
      {hasVariants && variantAttributes.length > 0 && (
        <div className="space-y-4">
          {variantAttributes.map((attrKey: string) => {
            const field = rawProduct?.customFields?.find((f: any) => f.fieldKey === attrKey);
            if (!field) return null;

            const allOptions = variants
              .map((v: any) => v.attributes[attrKey])
              .filter((v: any, i: number, arr: any[]) => arr.indexOf(v) === i);

            return (
              <div key={attrKey}>
                <Label className="text-sm font-semibold text-gray-900 dark:text-white capitalize mb-2 block">
                  {field.fieldName}:
                  {selectedAttributes[attrKey] && (
                    <span className="ml-2 font-normal text-gray-600">
                      {selectedAttributes[attrKey]}
                    </span>
                  )}
                </Label>

                {attrKey === "color" ? (
                  <div className="flex flex-wrap gap-2">
                    {allOptions.map((option: string) => (
                      <button
                        key={option}
                        className={cn(
                          "relative p-0.5 rounded-lg border-2 transition-all",
                          selectedAttributes[attrKey] === option
                            ? "border-primary"
                            : "border-gray-300 dark:border-gray-600 hover:border-gray-400"
                        )}
                        onClick={() => handleAttributeChange(attrKey, option)}
                      >
                        <div className="flex items-center gap-2 px-3 py-2">
                          <div
                            className="w-5 h-5 rounded-full border"
                            style={{ backgroundColor: option }}
                          />
                          <span className="text-sm capitalize">{option}</span>
                        </div>
                        {selectedAttributes[attrKey] === option && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {allOptions.map((option: string) => (
                      <Button
                        key={option}
                        variant={selectedAttributes[attrKey] === option ? "default" : "outline"}
                        size="sm"
                        className="min-w-[80px]"
                        onClick={() => handleAttributeChange(attrKey, option)}
                      >
                        {option}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Variant Error */}
          {variantError && (
            <Alert variant={(hasStockManagement && isOutOfStock) ? "destructive" : "default"}>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{variantError}</AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* Quantity Selector */}
      {(!hasStockManagement || !isOutOfStock) && (
        <div className="space-y-2">
          <Label className="text-sm font-semibold">Quantity</Label>
          <div className="flex items-center gap-3">
            <div className="flex items-center border-2 border-gray-200 dark:border-gray-700 rounded-lg">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
                className="h-10 w-10"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 1;
                  // Only enforce max if stock management is enabled
                  const maxQty = hasStockManagement && stock !== null ? stock : 999;
                  setQuantity(Math.min(maxQty, Math.max(1, val)));
                }}
                className="w-16 text-center border-0 bg-transparent font-semibold"
                min={1}
                max={hasStockManagement && stock !== null ? stock : 999}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  const maxQty = hasStockManagement && stock !== null ? stock : 999;
                  setQuantity(Math.min(maxQty, quantity + 1));
                }}
                disabled={hasStockManagement && stock !== null && quantity >= stock}
                className="h-10 w-10"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {quantity > 1 && (
              <span className="text-sm text-gray-600">
                Total: <span className="font-bold">{formatPrice(currentPrice * quantity)}</span>
              </span>
            )}
          </div>
          
          {/* Stock limit hint - Only show if stock management is enabled */}
          {hasStockManagement && stock !== null && stock > 0 && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Maximum available: {stock} {stock === 1 ? 'unit' : 'units'}
            </p>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button
          size="lg"
          className="flex-1 h-12 text-base font-semibold gap-2 shadow-md hover:shadow-lg"
          onClick={handleAddToCart}
          disabled={!canPurchase || (hasStockManagement && isOutOfStock)}
        >
          <ShoppingCart className="h-5 w-5" />
          {hasStockManagement && isOutOfStock ? "Out of Stock" : "Add to Cart"}
        </Button>
        
        <Button
          size="lg"
          variant="outline"
          className="h-12 w-12"
          onClick={handleWishlist}
        >
          <Heart className={cn("h-5 w-5", isWishlisted && "fill-red-500 text-red-500")} />
        </Button>
      </div>
      
      {/* Purchase Info */}
      {hasStockManagement && !isOutOfStock && stock !== null && stock <= 20 && (
        <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-900/10">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
            {isLowStock 
              ? `Hurry! Only ${stock} ${stock === 1 ? 'unit' : 'units'} left in stock.`
              : `Limited stock available. ${stock} ${stock === 1 ? 'unit' : 'units'} remaining.`
            }
          </AlertDescription>
        </Alert>
      )}

      <Separator />

      {/* Delivery Information */}
      <div className="space-y-3">
        <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Delivery & Services</h3>
        
        <div className="space-y-2">
          <div className="flex items-start gap-3 text-sm">
            <Truck className="h-5 w-5 text-gray-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-gray-900 dark:text-white">Free Delivery</p>
              <p className="text-xs text-gray-600">On orders above ₹500</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3 text-sm">
            <RefreshCw className="h-5 w-5 text-gray-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-gray-900 dark:text-white">30 Days Return</p>
              <p className="text-xs text-gray-600">Easy return policy</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3 text-sm">
            <Shield className="h-5 w-5 text-gray-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-gray-900 dark:text-white">Secure Payment</p>
              <p className="text-xs text-gray-600">100% protected</p>
            </div>
          </div>
        </div>
      </div>

      {/* Short Description */}
      {product.shortDescription && (
        <>
          <Separator />
          <div>
            <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-2">About this item</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              {product.shortDescription}
            </p>
          </div>
        </>
      )}

      {/* Key Features */}
      {product.features && product.features.length > 0 && (
        <>
          <Separator />
          <div>
            <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-3">Key Features</h3>
            <div className="space-y-2">
              {product.features.slice(0, 6).map((feature: string, index: number) => (
                <div key={index} className="flex items-start gap-2 text-sm">
                  <Check className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 dark:text-gray-300">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Category */}
      {product.categoryInfo && (
        <>
          <Separator />
          <div className="text-sm">
            <span className="text-gray-600 dark:text-gray-400">Category: </span>
            <span className="font-medium text-gray-900 dark:text-white">
              {product.categoryInfo.path || product.categoryInfo.name}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
