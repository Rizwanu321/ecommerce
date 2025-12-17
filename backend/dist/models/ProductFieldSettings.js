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
// models/ProductFieldSettings.ts
const mongoose_1 = __importStar(require("mongoose"));
const fieldOptionSchema = new mongoose_1.Schema({
    value: { type: String, required: true },
    label: { type: String, required: true },
    colorValue: { type: String }, // ADD THIS for storing hex color values
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
});
const productFieldSettingsSchema = new mongoose_1.Schema({
    fieldKey: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    fieldName: {
        type: String,
        required: true,
        trim: true,
    },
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
            "color", // ADD THIS
            "images", // ADD THIS
            "highlights", // ADD THIS for Key Highlights
        ],
        required: true,
    },
    isRequired: {
        type: Boolean,
        default: false,
    },
    isEnabled: {
        type: Boolean,
        default: false,
    },
    allowMultiple: {
        type: Boolean,
        default: false,
    },
    options: [fieldOptionSchema],
    validation: {
        min: Number,
        max: Number,
        pattern: String,
        maxLength: Number,
    },
    placeholder: String,
    helpText: String,
    order: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});
// Index for sorting
productFieldSettingsSchema.index({ order: 1, fieldKey: 1 });
exports.default = mongoose_1.default.model("ProductFieldSettings", productFieldSettingsSchema);
