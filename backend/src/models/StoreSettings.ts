// models/StoreSettings.ts
import mongoose, { Document, Schema, Model } from "mongoose";

export interface IStoreSettings extends Document {
  _id: mongoose.Types.ObjectId;

  // General Store Settings
  storeName: string;
  storeDescription?: string;
  storeEmail?: string;
  storePhone?: string;
  storeAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };

  // Currency Settings
  currency: {
    code: string; // USD, EUR, INR, etc.
    symbol: string; // $, €, ₹, etc.
    position: "before" | "after"; // $100 or 100$
    decimalPlaces: number; // 2 for most currencies
  };

  // Tax Settings
  tax: {
    isEnabled: boolean;
    defaultTaxRate: number; // percentage (e.g., 18 for 18%)
    taxName: string; // GST, VAT, Sales Tax, etc.
    taxIncluded: boolean; // prices include tax or not
    displayTaxSeparately: boolean; // show tax breakdown
  };

  // Stock Management Settings
  stockManagement: {
    isEnabled: boolean;
    lowStockThreshold: number; // when to show low stock warning
    outOfStockBehavior: "hide" | "show" | "backorder"; // what to do when out of stock
    trackStockQuantity: boolean; // track individual product quantities
    allowBackorders: boolean; // allow ordering when out of stock
    stockReservationTime: number; // minutes to hold stock in cart
  };

  // Order Settings
  orderSettings: {
    orderNumberPrefix: string; // e.g., "ORD-"
    orderNumberLength: number; // minimum length
    autoApproveOrders: boolean;
    allowGuestCheckout: boolean;
  };

  // Shipping Settings
  shipping: {
    isEnabled: boolean;
    freeShippingThreshold?: number; // minimum order value for free shipping
    defaultShippingCost: number;
    shippingTaxable: boolean;
  };

  // Email Settings
  email: {
    orderConfirmationEnabled: boolean;
    orderStatusUpdateEnabled: boolean;
    lowStockAlertsEnabled: boolean;
    adminNotificationEmail?: string;
  };

  // Security Settings
  security: {
    requireEmailVerification: boolean;
    passwordMinLength: number;
    enableTwoFactor: boolean;
    sessionTimeout: number; // minutes
  };

  // Display Settings
  display: {
    productsPerPage: number;
    showOutOfStock: boolean;
    showStockCount: boolean;
    defaultSortBy: "name" | "price" | "date" | "popularity";
    enableReviews: boolean;
    enableWishlist: boolean;
  };

  // System Settings
  timezone: string;
  dateFormat: string;
  timeFormat: "12h" | "24h";

  createdAt: Date;
  updatedAt: Date;

  // Instance methods
  updateCategory(category: string, data: any): Promise<IStoreSettings>;
}

// Interface for static methods
interface IStoreSettingsModel extends Model<IStoreSettings> {
  getSettings(): Promise<IStoreSettings>;
}

const storeSettingsSchema = new Schema<IStoreSettings>(
  {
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
  },
  {
    timestamps: true,
  }
);

// Static method to get or create settings
storeSettingsSchema.statics.getSettings =
  async function (): Promise<IStoreSettings> {
    let settings = await this.findOne();
    if (!settings) {
      settings = await this.create({});
    }
    return settings;
  };

// Method to update specific setting category
storeSettingsSchema.methods.updateCategory = function (
  category: string,
  data: any
): Promise<IStoreSettings> {
  if (this[category]) {
    Object.assign(this[category], data);
  } else {
    this[category] = data;
  }
  return this.save();
};

export default mongoose.model<IStoreSettings, IStoreSettingsModel>(
  "StoreSettings",
  storeSettingsSchema
);
