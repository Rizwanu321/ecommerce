// frontend/hooks/use-product-variants.ts

import { useState, useEffect, useMemo } from "react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

interface ProductVariant {
  variantId: string;
  attributes: Record<string, string>;
  sku: string;
  stock: number;
  price?: number;
  comparePrice?: number;
  isActive: boolean;
}

interface UseProductVariantsProps {
  product: any;
  onVariantChange?: (variant: ProductVariant | null) => void;
}

export function useProductVariants({
  product,
  onVariantChange,
}: UseProductVariantsProps) {
  const [selectedAttributes, setSelectedAttributes] = useState<
    Record<string, string>
  >({});
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null
  );
  const [isCheckingStock, setIsCheckingStock] = useState(false);
  const [stockInfo, setStockInfo] = useState<any>(null);

  const hasVariants = product?.hasVariants || false;
  const variants = product?.variants || [];
  const variantAttributes = product?.variantAttributes || [];

  // Initialize with first available variant
  useEffect(() => {
    if (hasVariants && variantAttributes.length > 0 && variants.length > 0) {
      const firstActiveVariant = variants.find(
        (v: ProductVariant) => v.isActive
      );

      if (firstActiveVariant) {
        setSelectedAttributes(firstActiveVariant.attributes);
      }
    }
  }, [hasVariants, variantAttributes, variants]);

  // Find matching variant when attributes change
  const currentVariant = useMemo(() => {
    if (
      !hasVariants ||
      Object.keys(selectedAttributes).length !== variantAttributes.length
    ) {
      return null;
    }

    return variants.find((v: ProductVariant) => {
      return Object.entries(selectedAttributes).every(
        ([key, value]) => v.attributes[key] === value
      );
    });
  }, [selectedAttributes, variants, hasVariants, variantAttributes]);

  // Update selected variant and notify parent
  useEffect(() => {
    setSelectedVariant(currentVariant || null);
    onVariantChange?.(currentVariant || null);
  }, [currentVariant, onVariantChange]);

  // Check stock for current variant
  const checkVariantStock = async () => {
    if (!selectedVariant || !product?._id) return;

    setIsCheckingStock(true);
    try {
      const { data } = await api.post("/products/check-variant-stock", {
        productId: product._id,
        variantAttributes: selectedAttributes, // ✅ FIX: Send attributes
        quantity: 1,
      });

      console.log("Variant stock check response:", data);
      setStockInfo(data);
    } catch (error: any) {
      console.error("Failed to check variant stock:", error);
      // Don't show error toast for stock checks
    } finally {
      setIsCheckingStock(false);
    }
  };

  useEffect(() => {
    if (selectedVariant && Object.keys(selectedAttributes).length > 0) {
      checkVariantStock();
    }
  }, [selectedVariant, selectedAttributes]);

  const updateAttribute = (key: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const getAvailableOptions = (attributeKey: string) => {
    // Get all possible values for this attribute from active variants
    const availableValues = new Set<string>();

    variants
      .filter((v: ProductVariant) => v.isActive)
      .forEach((v: ProductVariant) => {
        if (v.attributes[attributeKey]) {
          availableValues.add(v.attributes[attributeKey]);
        }
      });

    return Array.from(availableValues);
  };

  const isOptionAvailable = (attributeKey: string, value: string) => {
    // Check if there's any active variant with this attribute value
    return variants.some(
      (v: ProductVariant) => v.isActive && v.attributes[attributeKey] === value
    );
  };

  const getVariantPrice = () => {
    if (!selectedVariant) {
      // Return price range
      const activePrices = variants
        .filter((v: ProductVariant) => v.isActive)
        .map((v: ProductVariant) => v.price || product?.price || 0);

      if (activePrices.length === 0) return { min: 0, max: 0 };

      return {
        min: Math.min(...activePrices),
        max: Math.max(...activePrices),
      };
    }

    return {
      price: selectedVariant.price || product?.price || 0,
      comparePrice: selectedVariant.comparePrice || product?.comparePrice,
    };
  };

  return {
    selectedAttributes,
    selectedVariant,
    updateAttribute,
    getAvailableOptions,
    isOptionAvailable,
    getVariantPrice,
    isCheckingStock,
    stockInfo,
    hasVariants,
    variantAttributes,
  };
}
