// backend/models/Product.ts

import mongoose, { Document, Schema } from "mongoose";

export interface IProductVariant {
  variantId: string;
  attributes: { [key: string]: string };
  sku: string;
  stock: number;
  price?: number;
  comparePrice?: number;
  images?: string[];
  isActive: boolean;
}

export interface ICustomField {
  fieldKey: string;
  fieldName: string;
  value: any;
  fieldType:
    | "text"
    | "number"
    | "select"
    | "multiselect"
    | "textarea"
    | "date"
    | "boolean"
    | "color"
    | "images"
    | "highlights"; // New type for key highlights
}

export interface IKeyHighlight {
  key: string; // e.g., "fit", "fabric"
  label: string; // e.g., "Fit", "Fabric"
  value: string | string[]; // Single or multiple values
}

export interface IAvailableField {
  fieldKey: string;
  fieldName: string;
  fieldType: string;
  isRequired: boolean;
}

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  category: mongoose.Types.ObjectId;
  customFields: ICustomField[];

  // Store fields available at creation time
  availableFieldsAtCreation: IAvailableField[];

  // Key Highlights (category-specific)
  keyHighlights?: IKeyHighlight[];

  // Variant Management
  hasVariants: boolean;
  variantAttributes: string[];
  variants: IProductVariant[];

  requiresStock: boolean;
  requiresSKU: boolean;

  // System fields
  isActive: boolean;
  isDeleted: boolean;
  ratings: number;
  numOfReviews: number;
  reviews: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

const availableFieldSchema = new Schema<IAvailableField>({
  fieldKey: { type: String, required: true },
  fieldName: { type: String, required: true },
  fieldType: { type: String, required: true },
  isRequired: { type: Boolean, default: false },
});

const productVariantSchema = new Schema<IProductVariant>({
  variantId: { type: String, required: true },
  attributes: { type: Map, of: String },
  sku: { type: String, required: true },
  stock: { type: Number, default: 0 },
  price: { type: Number },
  comparePrice: { type: Number, default: 0 },
  images: [String],
  isActive: { type: Boolean, default: true }, // This is crucial
});

const keyHighlightSchema = new Schema<IKeyHighlight>({
  key: { type: String, required: true },
  label: { type: String, required: true },
  value: { type: Schema.Types.Mixed }, // Can be string or array
});

const customFieldSchema = new Schema<ICustomField>({
  fieldKey: { type: String, required: true },
  fieldName: { type: String, required: true },
  value: { type: Schema.Types.Mixed },
  fieldType: {
    type: String,
    enum: [
      "text",
      "number",
      "select",
      "multiselect",
      "textarea",
      "date",
      "boolean",
      "color",
      "images",
      "highlights",
    ],
    required: true,
  },
});

const productSchema = new Schema<IProduct>(
  {
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Please select category"],
    },
    customFields: [customFieldSchema],

    // NEW: Store available fields at creation
    availableFieldsAtCreation: [availableFieldSchema],

    // Key Highlights (category-specific product attributes)
    keyHighlights: [keyHighlightSchema],

    // Variant fields
    hasVariants: { type: Boolean, default: false },
    variantAttributes: [String],
    variants: [productVariantSchema],

    // Review fields
    ratings: {
      type: Number,
      default: 0,
    },
    numOfReviews: {
      type: Number,
      default: 0,
    },
    reviews: [
      {
        type: Schema.Types.ObjectId,
        ref: "Review",
      },
    ],

    // System fields
    isActive: {
      type: Boolean,
      default: true,
    },

    requiresStock: { type: Boolean, default: false },
    requiresSKU: { type: Boolean, default: false },

    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    deletedAt: {
      type: Date,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual getters for common fields
productSchema.virtual("name").get(function () {
  const nameField = this.customFields.find((f) => f.fieldKey === "name");
  return nameField?.value || "";
});

productSchema.virtual("price").get(function () {
  const priceField = this.customFields.find((f) => f.fieldKey === "price");
  return priceField?.value || 0;
});

productSchema.virtual("stock").get(function () {
  const stockField = this.customFields.find((f) => f.fieldKey === "stock");
  return stockField?.value || 0;
});

// Indexes
productSchema.index({ category: 1, "customFields.value": "text" });
productSchema.index({ "customFields.fieldKey": 1 });
productSchema.index({ isDeleted: 1, isActive: 1 }); // NEW: For soft delete queries
productSchema.index({ deletedAt: 1 }); // NEW: For deleted date queries

// Index for variant lookups
productSchema.index({ "variants.variantId": 1 });
productSchema.index({ "variants.sku": 1 });

productSchema.set("toObject", {
  transform: function (doc, ret) {
    if (ret.variants) {
      ret.variants = ret.variants.map((variant: any) => {
        if (variant.attributes instanceof Map) {
          variant.attributes = Object.fromEntries(variant.attributes);
        }
        return variant;
      });
    }
    return ret;
  },
});

// Also add toJSON transform
productSchema.set("toJSON", {
  virtuals: true,
  transform: function (doc, ret) {
    if (ret.variants) {
      ret.variants = ret.variants.map((variant: any) => {
        if (variant.attributes instanceof Map) {
          variant.attributes = Object.fromEntries(variant.attributes);
        }
        return variant;
      });
    }
    return ret;
  },
});

productSchema.methods.toObjectWithCategory = async function () {
  const obj = this.toObject();

  if (obj.category && typeof obj.category === "object") {
    // Category is already populated
    return obj;
  }

  // Populate category if it's just an ObjectId
  await this.populate({
    path: "category",
    select: "_id name",
  });

  return this.toObject();
};

export default mongoose.model<IProduct>("Product", productSchema);
