// app/admin/settings/components/product-fields/constants.tsx
import { Settings2 } from "lucide-react";
import { FieldCategory } from "./types";

export const fieldTypeIcons: Record<string, string> = {
  text: "📝",
  textarea: "📄",
  number: "🔢",
  select: "📋",
  multiselect: "📋",
  boolean: "✓",
  date: "📅",
  images: "🖼️",
  color: "🎨",
};

export const fieldTypesWithOptions = ["select", "multiselect", "color"];

export const fieldCategories: FieldCategory[] = [
  {
    id: "core",
    title: "Core Fields",
    description: "Essential product information",
    icon: <Settings2 className="h-5 w-5 text-primary" />,
    bgColor: "bg-primary/10",
    fields: ["name", "price", "images", "stock"],
  },
  {
    id: "descriptions",
    title: "Descriptions",
    description: "Detailed product descriptions and information",
    icon: <span className="text-xl">📄</span>,
    bgColor: "bg-blue-500/10",
    fields: ["shortdescription", "fulldescription"],
  },
  {
    id: "identification",
    title: "Product Identification",
    description: "SKU, barcode, brand, and model information",
    icon: <span className="text-xl">🏷️</span>,
    bgColor: "bg-purple-500/10",
    fields: ["brand", "sku", "barcode", "modelnumber"],
  },
  {
    id: "pricing",
    title: "Pricing Options",
    description: "Sale prices and discount configurations",
    icon: <span className="text-xl">💰</span>,
    bgColor: "bg-green-500/10",
    fields: ["compareprice"],
  },
  {
    id: "attributes",
    title: "Product Attributes",
    description: "Size, color, material, and other variations",
    icon: <span className="text-xl">🎨</span>,
    bgColor: "bg-orange-500/10",
    fields: [
      "size",
      "varient",
      "color",
      "weight",
      "volume",
      "material",
      "style",
      "features",
      "tags",
      "producttype",
    ],
  },
  {
    id: "dimensions",
    title: "Dimensions & Weight",
    description: "Physical product specifications",
    icon: <span className="text-xl">📏</span>,
    bgColor: "bg-indigo-500/10",
    fields: ["productweight", "dimensions", "shippingweight", "shippingdimensions"],
  },
  {
    id: "shipping",
    title: "Shipping Information",
    description: "Shipping class, delivery time, and options",
    icon: <span className="text-xl">🚚</span>,
    bgColor: "bg-cyan-500/10",
    fields: ["shippingclass", "freeshipping", "deliverytime"],
  },
  {
    id: "policies",
    title: "Policies & Warranties",
    description: "Warranty, guarantee, and return information",
    icon: <span className="text-xl">📋</span>,
    bgColor: "bg-pink-500/10",
    fields: ["warranty", "guarantee", "returnpolicy"],
  },
  {
    id: "compliance",
    title: "Compliance & Certifications",
    description: "Regulatory information and certifications",
    icon: <span className="text-xl">✅</span>,
    bgColor: "bg-red-500/10",
    fields: ["certifications", "hscode"],
  },
];
