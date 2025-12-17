// backend/models/StockHistory.ts
import mongoose, { Document, Schema } from "mongoose";

export interface IStockHistory extends Document {
  productId: mongoose.Types.ObjectId;
  variantId?: string; // For variant products
  actionType:
    | "add"
    | "subtract"
    | "set"
    | "adjustment"
    | "sale"
    | "return"
    | "import";
  previousStock: number;
  newStock: number;
  quantity: number; // Amount changed
  reason?: string;
  notes?: string;
  performedBy: mongoose.Types.ObjectId;
  performedByName?: string; // Denormalized for performance
  relatedOrder?: mongoose.Types.ObjectId; // If stock change is due to order
  metadata?: {
    source?: string; // 'manual', 'order', 'import', 'system'
    batchNumber?: string;
    supplier?: string;
    cost?: number;
  };
  isVariantProduct: boolean;
  variantAttributes?: { [key: string]: string }; // Store variant details
  createdAt: Date;
}

const stockHistorySchema = new Schema<IStockHistory>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    variantId: {
      type: String,
      index: true,
    },
    actionType: {
      type: String,
      enum: [
        "add",
        "subtract",
        "set",
        "adjustment",
        "sale",
        "return",
        "import",
      ],
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
      default: 0,
    },
    newStock: {
      type: Number,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    reason: String,
    notes: String,
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    performedByName: String,
    relatedOrder: {
      type: Schema.Types.ObjectId,
      ref: "Order",
    },
    metadata: {
      source: {
        type: String,
        enum: ["manual", "order", "import", "system"],
        default: "manual",
      },
      batchNumber: String,
      supplier: String,
      cost: Number,
    },
    isVariantProduct: {
      type: Boolean,
      default: false,
    },
    variantAttributes: {
      type: Map,
      of: String,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret) {
        if (ret.variantAttributes instanceof Map) {
          ret.variantAttributes = Object.fromEntries(ret.variantAttributes);
        }
        return ret;
      },
    },
  }
);

// Indexes for efficient querying
stockHistorySchema.index({ productId: 1, createdAt: -1 });
stockHistorySchema.index({ productId: 1, variantId: 1, createdAt: -1 });
stockHistorySchema.index({ performedBy: 1, createdAt: -1 });
stockHistorySchema.index({ actionType: 1, createdAt: -1 });

// Virtual for formatted date
stockHistorySchema.virtual("formattedDate").get(function () {
  return this.createdAt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
});

export default mongoose.model<IStockHistory>(
  "StockHistory",
  stockHistorySchema
);
