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
// models/StoreSettings.ts
const mongoose_1 = __importStar(require("mongoose"));
const storeSettingsSchema = new mongoose_1.Schema({
    // General Store Settings
    storeName: {
        type: String,
        required: true,
        trim: true,
        default: "My Store",
    },
    storeDescription: {
        type: String,
        trim: true,
    },
    storeEmail: {
        type: String,
        trim: true,
        lowercase: true,
    },
    storePhone: {
        type: String,
        trim: true,
    },
    storeAddress: {
        street: { type: String, trim: true },
        city: { type: String, trim: true },
        state: { type: String, trim: true },
        zipCode: { type: String, trim: true },
        country: { type: String, trim: true, default: "India" },
    },
    // Currency Settings
    currency: {
        code: { type: String, required: true, default: "INR" },
        symbol: { type: String, required: true, default: "₹" },
        position: { type: String, enum: ["before", "after"], default: "before" },
        decimalPlaces: { type: Number, default: 2, min: 0, max: 4 },
    },
    // Tax Settings
    tax: {
        isEnabled: { type: Boolean, default: false },
        defaultTaxRate: { type: Number, default: 18, min: 0, max: 100 },
        taxName: { type: String, default: "GST" },
        taxIncluded: { type: Boolean, default: false },
        displayTaxSeparately: { type: Boolean, default: true },
    },
    // Stock Management Settings
    stockManagement: {
        isEnabled: { type: Boolean, default: true },
        lowStockThreshold: { type: Number, default: 10, min: 0 },
        outOfStockBehavior: {
            type: String,
            enum: ["hide", "show", "backorder"],
            default: "show",
        },
        trackStockQuantity: { type: Boolean, default: true },
        allowBackorders: { type: Boolean, default: false },
        stockReservationTime: { type: Number, default: 15, min: 5, max: 120 },
    },
    // Order Settings
    orderSettings: {
        orderNumberPrefix: { type: String, default: "ORD-" },
        orderNumberLength: { type: Number, default: 6, min: 4, max: 12 },
        autoApproveOrders: { type: Boolean, default: true },
        allowGuestCheckout: { type: Boolean, default: true },
    },
    // Shipping Settings
    shipping: {
        isEnabled: { type: Boolean, default: true },
        freeShippingThreshold: { type: Number, min: 0, default: 500 }, // Set default
        defaultShippingCost: { type: Number, default: 50, min: 0 }, // Set default
        shippingTaxable: { type: Boolean, default: false },
    },
    // Email Settings
    email: {
        orderConfirmationEnabled: { type: Boolean, default: true },
        orderStatusUpdateEnabled: { type: Boolean, default: true },
        lowStockAlertsEnabled: { type: Boolean, default: true },
        adminNotificationEmail: { type: String, trim: true, lowercase: true },
    },
    // Security Settings
    security: {
        requireEmailVerification: { type: Boolean, default: false },
        passwordMinLength: { type: Number, default: 6, min: 4, max: 20 },
        enableTwoFactor: { type: Boolean, default: false },
        sessionTimeout: { type: Number, default: 60, min: 15, max: 480 },
    },
    // Display Settings
    display: {
        productsPerPage: { type: Number, default: 12, min: 6, max: 100 },
        showOutOfStock: { type: Boolean, default: true },
        showStockCount: { type: Boolean, default: true },
        defaultSortBy: {
            type: String,
            enum: ["name", "price", "date", "popularity"],
            default: "date",
        },
        enableReviews: { type: Boolean, default: true },
        enableWishlist: { type: Boolean, default: true },
    },
    // System Settings
    timezone: { type: String, default: "Asia/Kolkata" },
    dateFormat: { type: String, default: "DD/MM/YYYY" },
    timeFormat: { type: String, enum: ["12h", "24h"], default: "12h" },
}, {
    timestamps: true,
});
// Static method to get or create settings
storeSettingsSchema.statics.getSettings =
    async function () {
        let settings = await this.findOne();
        if (!settings) {
            settings = await this.create({});
        }
        return settings;
    };
// Method to update specific setting category
storeSettingsSchema.methods.updateCategory = function (category, data) {
    if (this[category]) {
        Object.assign(this[category], data);
    }
    else {
        this[category] = data;
    }
    return this.save();
};
exports.default = mongoose_1.default.model("StoreSettings", storeSettingsSchema);
