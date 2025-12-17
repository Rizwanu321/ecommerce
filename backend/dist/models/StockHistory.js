"use strict";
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
// backend/models/StockHistory.ts
const mongoose_1 = __importStar(require("mongoose"));
const stockHistorySchema = new mongoose_1.Schema({
    productId: {
        type: mongoose_1.Schema.Types.ObjectId,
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
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    performedByName: String,
    relatedOrder: {
        type: mongoose_1.Schema.Types.ObjectId,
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
}, {
    timestamps: true,
    toJSON: {
        transform: function (doc, ret) {
            if (ret.variantAttributes instanceof Map) {
                ret.variantAttributes = Object.fromEntries(ret.variantAttributes);
            }
            return ret;
        },
    },
});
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
exports.default = mongoose_1.default.model("StockHistory", stockHistorySchema);
