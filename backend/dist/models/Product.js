"use strict";
// backend/models/Product.ts
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const availableFieldSchema = new mongoose_1.Schema({
    fieldKey: { type: String, required: true },
    fieldName: { type: String, required: true },
    fieldType: { type: String, required: true },
    isRequired: { type: Boolean, default: false },
});
const productVariantSchema = new mongoose_1.Schema({
    variantId: { type: String, required: true },
    attributes: { type: Map, of: String },
    sku: { type: String, required: true },
    stock: { type: Number, default: 0 },
    price: { type: Number },
    comparePrice: { type: Number, default: 0 },
    images: [String],
    isActive: { type: Boolean, default: true }, // This is crucial
});
const keyHighlightSchema = new mongoose_1.Schema({
    key: { type: String, required: true },
    label: { type: String, required: true },
    value: { type: mongoose_1.Schema.Types.Mixed }, // Can be string or array
});
const customFieldSchema = new mongoose_1.Schema({
    fieldKey: { type: String, required: true },
    fieldName: { type: String, required: true },
    value: { type: mongoose_1.Schema.Types.Mixed },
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
const productSchema = new mongoose_1.Schema({
    category: {
        type: mongoose_1.Schema.Types.ObjectId,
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
            type: mongoose_1.Schema.Types.ObjectId,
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
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
    },
    deletedAt: {
        type: Date,
    },
    createdBy: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
}, {
    timestamps: true,
});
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
            ret.variants = ret.variants.map((variant) => {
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
            ret.variants = ret.variants.map((variant) => {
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
exports.default = mongoose_1.default.model("Product", productSchema);
