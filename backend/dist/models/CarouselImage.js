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
// backend/models/CarouselImage.ts - Updated Schema
const mongoose_1 = __importStar(require("mongoose"));
const responsiveImagesSchema = new mongoose_1.Schema({
    desktop: {
        type: String,
        required: true,
    },
    tablet: {
        type: String,
        required: false, // Optional - will fallback to desktop
    },
    mobile: {
        type: String,
        required: true,
    },
});
const carouselImageSchema = new mongoose_1.Schema({
    title: {
        type: String,
        required: [true, "Title is required"],
        maxLength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
        type: String,
        maxLength: [200, "Description cannot exceed 200 characters"],
        default: "",
    },
    imageUrl: {
        type: String,
        required: true, // Keep for backward compatibility
    },
    responsiveImages: {
        type: responsiveImagesSchema,
        required: false, // Made optional for backward compatibility
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    order: {
        type: Number,
        default: 0,
    },
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
}, {
    timestamps: true,
});
// Add a virtual getter to ensure responsiveImages always exists
carouselImageSchema.virtual("getResponsiveImages").get(function () {
    if (this.responsiveImages) {
        return this.responsiveImages;
    }
    // Fallback for old records
    return {
        desktop: this.imageUrl,
        mobile: this.imageUrl,
    };
});
// Pre-save middleware to ensure responsiveImages exists
carouselImageSchema.pre("save", function (next) {
    // If responsiveImages doesn't exist, create it from imageUrl
    if (!this.responsiveImages && this.imageUrl) {
        this.responsiveImages = {
            desktop: this.imageUrl,
            mobile: this.imageUrl,
        };
    }
    next();
});
// Index for efficient ordering and filtering
carouselImageSchema.index({ order: 1, isActive: 1 });
carouselImageSchema.index({ createdAt: -1 });
exports.default = mongoose_1.default.model("CarouselImage", carouselImageSchema);
