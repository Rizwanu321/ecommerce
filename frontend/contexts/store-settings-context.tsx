// frontend/contexts/store-settings-context.tsx
"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

interface CurrencySettings {
  code: string;
  symbol: string;
  position: "before" | "after";
  decimalPlaces: number;
}

interface TaxSettings {
  rate: number;
  isEnabled: boolean;
  defaultTaxRate: number;
  taxName: string;
  taxIncluded: boolean;
  displayTaxSeparately: boolean;
}

interface ShippingSettings {
  isEnabled: boolean;
  freeShippingThreshold?: number;
  defaultShippingCost: number;
  shippingTaxable: boolean;
}

interface DisplaySettings {
  productsPerPage: number;
  showOutOfStock: boolean;
  showStockCount: boolean;
  defaultSortBy: "name" | "price" | "date" | "popularity";
  enableReviews: boolean;
  enableWishlist: boolean;
}

// Add this interface
interface OrderSettings {
  orderNumberPrefix: string;
  orderNumberLength: number;
  autoApproveOrders: boolean;
  allowGuestCheckout: boolean;
}

// Add this interface
interface StockManagementSettings {
  isEnabled: boolean;
  lowStockThreshold: number;
  outOfStockBehavior: "hide" | "show" | "showWithNotice";
  trackStockQuantity: boolean;
  allowBackorders: boolean;
  stockReservationTime: number;
}

interface StoreSettings {
  storeName: string;
  storeDescription?: string;
  storeEmail?: string;
  storePhone?: string;
  currency: CurrencySettings;
  tax: TaxSettings;
  shipping: ShippingSettings;
  display: DisplaySettings;
  orderSettings: OrderSettings; // Add this
  stockManagement: StockManagementSettings; // Add this
  timezone: string;
  dateFormat: string;
  timeFormat: "12h" | "24h";
}

interface StoreSettingsContextType {
  settings: StoreSettings | null;
  isLoading: boolean;
  formatPrice: (price: number, options?: FormatPriceOptions) => string;
  calculateTax: (price: number, taxRate?: number) => TaxCalculation;
  getPriceWithTax: (price: number, taxRate?: number) => number;
}

interface FormatPriceOptions {
  includeTax?: boolean;
  showTaxSeparately?: boolean;
  taxRate?: number;
}

interface TaxCalculation {
  basePrice: number;
  taxAmount: number;
  totalPrice: number;
  taxRate: number;
  taxName: string;
}

const StoreSettingsContext = createContext<
  StoreSettingsContextType | undefined
>(undefined);

export function StoreSettingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["store-settings-public"],
    queryFn: async () => {
      try {
        const { data } = await api.get("/settings/store/public");
        return data.settings as StoreSettings;
      } catch (error) {
        console.error("Failed to fetch store settings:", error);
        // Return default settings as fallback
        return {
          storeName: "My Store",
          storeDescription: "",
          storeEmail: "",
          storePhone: "",
          currency: {
            code: "INR",
            symbol: "₹",
            position: "before" as const,
            decimalPlaces: 2,
          },
          tax: {
            isEnabled: true,
            defaultTaxRate: 18,
            taxName: "GST",
            taxIncluded: false,
            displayTaxSeparately: true,
          },
          shipping: {
            isEnabled: true,
            freeShippingThreshold: 500,
            defaultShippingCost: 50,
            shippingTaxable: false,
          },
          display: {
            productsPerPage: 12,
            showOutOfStock: true,
            showStockCount: true,
            defaultSortBy: "date" as const,
            enableReviews: true,
            enableWishlist: true,
          },
          orderSettings: {
            orderNumberPrefix: "ORD",
            orderNumberLength: 8,
            autoApproveOrders: false,
            allowGuestCheckout: true,
          },
          stockManagement: {
            isEnabled: true,
            lowStockThreshold: 5,
            outOfStockBehavior: "showWithNotice" as const,
            trackStockQuantity: true,
            allowBackorders: false,
            stockReservationTime: 30,
          },
          timezone: "Asia/Kolkata",
          dateFormat: "DD/MM/YYYY",
          timeFormat: "12h" as const,
        } as StoreSettings;
      }
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    retry: 1, // Only retry once
  });

  // Convert undefined to null to match the context type
  const settings = data ?? null;

  const formatPrice = (price: number, options?: FormatPriceOptions): string => {
    if (!settings) return `₹${price.toFixed(2)}`;

    const { currency, tax } = settings;
    let displayPrice = price;

    // Handle tax if enabled and requested
    if (tax.isEnabled && options?.includeTax) {
      const taxRate = options.taxRate ?? tax.defaultTaxRate;
      if (!tax.taxIncluded) {
        // Add tax to the price
        displayPrice = price + (price * taxRate) / 100;
      }
    }

    // Format the price with currency
    const formattedNumber = displayPrice.toFixed(currency.decimalPlaces);

    if (currency.position === "before") {
      return `${currency.symbol}${formattedNumber}`;
    } else {
      return `${formattedNumber}${currency.symbol}`;
    }
  };

  const calculateTax = (price: number, taxRate?: number): TaxCalculation => {
    if (!settings || !settings.tax.isEnabled) {
      return {
        basePrice: price,
        taxAmount: 0,
        totalPrice: price,
        taxRate: 0,
        taxName: "",
      };
    }

    const actualTaxRate = taxRate ?? settings.tax.defaultTaxRate;
    let basePrice = price;
    let taxAmount = 0;
    let totalPrice = price;

    if (settings.tax.taxIncluded) {
      // Tax is already included in the price
      basePrice = price / (1 + actualTaxRate / 100);
      taxAmount = price - basePrice;
      totalPrice = price;
    } else {
      // Tax needs to be added
      basePrice = price;
      taxAmount = (price * actualTaxRate) / 100;
      totalPrice = price + taxAmount;
    }

    return {
      basePrice,
      taxAmount,
      totalPrice,
      taxRate: actualTaxRate,
      taxName: settings.tax.taxName,
    };
  };

  const getPriceWithTax = (price: number, taxRate?: number): number => {
    const { totalPrice } = calculateTax(price, taxRate);
    return totalPrice;
  };

  return (
    <StoreSettingsContext.Provider
      value={{
        settings,
        isLoading,
        formatPrice,
        calculateTax,
        getPriceWithTax,
      }}
    >
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  const context = useContext(StoreSettingsContext);
  if (context === undefined) {
    throw new Error(
      "useStoreSettings must be used within a StoreSettingsProvider"
    );
  }
  return context;
}
