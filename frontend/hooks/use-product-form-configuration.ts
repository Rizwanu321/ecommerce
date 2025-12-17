// frontend/hooks/use-product-form-configuration.ts
import { useMemo } from "react";
import { useProductFields } from "./use-product-fields";
import { useStockConfiguration } from "./use-stock-configuration";
import { ProductFieldSettings } from "@/types/product.types";

interface ProductFormConfig {
  showVariantsTab: boolean;
  variantFields: ProductFieldSettings[];
  basicFields: ProductFieldSettings[];
  stockInBasicTab: boolean;
  stockInVariantsTab: boolean;
  skuInBasicTab: boolean;
  skuInVariantsTab: boolean;
  priceInBasicTab: boolean;
  priceInVariantsTab: boolean;
  comparePriceInBasicTab: boolean;
  comparePriceInVariantsTab: boolean;
  isLoading: boolean;
}

export function useProductFormConfiguration(): ProductFormConfig {
  const { data: fieldsData, isLoading: fieldsLoading } = useProductFields();
  const { data: stockConfig, isLoading: stockLoading } =
    useStockConfiguration();

  return useMemo<ProductFormConfig>(() => {
    // Return loading state
    if (fieldsLoading || stockLoading || !fieldsData?.fields) {
      return {
        showVariantsTab: false,
        variantFields: [],
        basicFields: [],
        stockInBasicTab: true,
        stockInVariantsTab: false,
        skuInBasicTab: true,
        skuInVariantsTab: false,
        priceInBasicTab: true,
        priceInVariantsTab: false,
        comparePriceInBasicTab: true,
        comparePriceInVariantsTab: false,
        isLoading: true,
      };
    }

    const enabledFields = fieldsData.fields.filter(
      (f: ProductFieldSettings) => f.isEnabled
    );

    // Check which variant fields are enabled
    const sizeEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "size"
    );
    const colorEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "color"
    );
    const variantEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "varient"
    );
    const weightEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "weight"
    );
    const volumeEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "volume"
    );
    const stockEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "stock"
    );
    const skuEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "sku"
    );
    const priceEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "price"
    );
    const comparePriceEnabled = enabledFields.some(
      (f: ProductFieldSettings) => f.fieldKey === "compareprice"
    );

    // Show variants tab if ANY variant field is enabled (including weight and volume)
    const showVariantsTab = sizeEnabled || colorEnabled || variantEnabled || weightEnabled || volumeEnabled;

    // Get variant fields (including weight and volume)
    const variantFields = enabledFields.filter((f: ProductFieldSettings) =>
      ["size", "color", "varient", "weight", "volume"].includes(f.fieldKey)
    );

    // Determine where stock/SKU/price/comparePrice should appear
    const stockInVariantsTab = showVariantsTab && stockEnabled;
    const skuInVariantsTab = showVariantsTab && skuEnabled;
    const priceInVariantsTab = showVariantsTab && priceEnabled;
    const comparePriceInVariantsTab = showVariantsTab && comparePriceEnabled;

    // Get basic fields - exclude variant fields and conditionally exclude stock/SKU/price/compareprice
    const basicFields = enabledFields.filter((f: ProductFieldSettings) => {
      // Always exclude variant fields from basic tab (including weight and volume)
      if (["size", "color", "varient", "weight", "volume"].includes(f.fieldKey)) return false;

      // Exclude stock/SKU/price/compareprice if they should be in variants tab
      if (f.fieldKey === "stock" && stockInVariantsTab) return false;
      if (f.fieldKey === "sku" && skuInVariantsTab) return false;
      if (f.fieldKey === "price" && priceInVariantsTab) return false;
      if (f.fieldKey === "compareprice" && comparePriceInVariantsTab)
        return false;

      return true;
    });

    return {
      showVariantsTab,
      variantFields,
      basicFields,
      stockInBasicTab: stockEnabled && !stockInVariantsTab,
      stockInVariantsTab,
      skuInBasicTab: skuEnabled && !skuInVariantsTab,
      skuInVariantsTab,
      priceInBasicTab: priceEnabled && !priceInVariantsTab,
      priceInVariantsTab,
      comparePriceInBasicTab: comparePriceEnabled && !comparePriceInVariantsTab,
      comparePriceInVariantsTab,
      isLoading: false,
    };
  }, [fieldsData, stockConfig, fieldsLoading, stockLoading]);
}
