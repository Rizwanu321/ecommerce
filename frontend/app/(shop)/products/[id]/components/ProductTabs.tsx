// app/(shop)/products/[id]/components/ProductTabs.tsx
"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Package, FileText, Truck, Award } from "lucide-react";
import { useStoreSettings } from "@/contexts/store-settings-context";

interface ProductTabsProps {
  product: any;
  rawProduct: any;
}

export function ProductTabs({ product, rawProduct }: ProductTabsProps) {
  const [activeTab, setActiveTab] = useState("description");
  const { formatPrice } = useStoreSettings();

  const getFieldValue = (fieldKey: string) => {
    const field = rawProduct?.customFields?.find(
      (f: any) => f.fieldKey === fieldKey
    );
    return field?.value;
  };

  // Get all available custom fields for specifications
  const getSpecificationFields = () => {
    const skipFields = [
      "name",
      "price",
      "images",
      "shortdescription",
      "fulldescription",
      "features",
      "compareprice",
      "stock",
      "color",
      "size",
      "varient",
    ];

    return (
      rawProduct?.customFields?.filter(
        (field: any) =>
          !skipFields.includes(field.fieldKey) &&
          field.value !== null &&
          field.value !== undefined &&
          field.value !== ""
      ) || []
    );
  };

  const tabs = [
    {
      id: "description",
      label: "Description",
      icon: FileText,
      count: null,
    },
    {
      id: "specifications",
      label: "Specifications",
      icon: Package,
      count: getSpecificationFields().length,
    },
    {
      id: "shipping",
      label: "Shipping & Returns",
      icon: Truck,
      count: null,
    },
    {
      id: "warranty",
      label: "Warranty",
      icon: Award,
      count: null,
    },
  ];

  const fullDescription = getFieldValue("fulldescription");
  const features = getFieldValue("features") || [];
  const warranty = getFieldValue("warranty");
  const guarantee = getFieldValue("guarantee");
  const returnPolicy = getFieldValue("returnpolicy");
  const specificationFields = getSpecificationFields();

  return (
    <div className="p-4 sm:p-6">
      {/* Tab Navigation - Amazon Style */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-1 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 py-3 px-4 sm:px-6 border-b-2 font-medium text-sm transition-all whitespace-nowrap",
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(" ")[0]}</span>
                {tab.count !== null && tab.count > 0 && (
                  <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">
                    {tab.count}
                  </Badge>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="py-6">
        {activeTab === "description" && (
          <div className="space-y-6">
            {fullDescription || product.description ? (
              <div className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                {fullDescription || product.description}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                No detailed description available.
              </p>
            )}

            {features && features.length > 0 && (
              <div className="mt-6 pt-6 border-t">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Key Features</h4>
                <ul className="space-y-2">
                  {features.map((feature: string, index: number) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <span className="text-primary mt-1">•</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === "specifications" && (
          <div>
            {specificationFields.length > 0 ? (
              <table className="w-full">
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {specificationFields.map((field: any, index: number) => (
                    <tr key={field._id || index} className="text-sm">
                      <td className="py-3 pr-4 text-gray-600 dark:text-gray-400 font-medium w-1/3 align-top">
                        {field.fieldName}
                      </td>
                      <td className="py-3 text-gray-900 dark:text-white">
                        {Array.isArray(field.value)
                          ? field.value.join(", ")
                          : field.value || "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-gray-500 text-center py-8">
                No specifications available.
              </p>
            )}
          </div>
        )}

        {activeTab === "shipping" && (
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Shipping Options</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Standard Delivery</span>
                  <span className="font-medium">5-7 days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Express Delivery</span>
                  <span className="font-medium">2-3 days</span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span>Free Shipping</span>
                  <span className="font-semibold">On orders above {formatPrice(500)}</span>
                </div>
              </div>
            </div>

            <Separator />

            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Return Policy</h4>
              {returnPolicy ? (
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{returnPolicy}</p>
              ) : (
                <ul className="space-y-1.5 text-gray-700 dark:text-gray-300">
                  <li>• 30-day return policy</li>
                  <li>• Original packaging required</li>
                  <li>• Items must be unused with tags</li>
                  <li>• Free return pickup available</li>
                </ul>
              )}
            </div>
          </div>
        )}

        {activeTab === "warranty" && (
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Warranty</h4>
              {warranty ? (
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{warranty}</p>
              ) : (
                <p className="text-gray-700 dark:text-gray-300">
                  1-year manufacturer warranty covering defects in materials and workmanship.
                </p>
              )}
            </div>

            <Separator />

            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Satisfaction Guarantee</h4>
              {guarantee ? (
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{guarantee}</p>
              ) : (
                <p className="text-gray-700 dark:text-gray-300">
                  100% satisfaction guaranteed. 30-day money-back guarantee on all products.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
