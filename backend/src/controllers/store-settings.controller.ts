// controllers/store-settings.controller.ts
import { Response } from "express";
import StoreSettings from "../models/StoreSettings";
import ProductFieldSettings from "../models/ProductFieldSettings";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { AuthRequest } from "../middleware/auth";

// FIXED: Updated updateStockSettings function
export const updateStockSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      isEnabled,
      lowStockThreshold,
      outOfStockBehavior,
      trackStockQuantity,
      allowBackorders,
      stockReservationTime,
      enableStockField, // Field to enable/disable stock field independently
    } = req.body;

    const settings = await StoreSettings.getSettings();

    // Update Stock Management System settings
    if (isEnabled !== undefined) settings.stockManagement.isEnabled = isEnabled;
    if (lowStockThreshold !== undefined)
      settings.stockManagement.lowStockThreshold = lowStockThreshold;
    if (outOfStockBehavior)
      settings.stockManagement.outOfStockBehavior = outOfStockBehavior;
    if (trackStockQuantity !== undefined)
      settings.stockManagement.trackStockQuantity = trackStockQuantity;
    if (allowBackorders !== undefined)
      settings.stockManagement.allowBackorders = allowBackorders;
    if (stockReservationTime !== undefined)
      settings.stockManagement.stockReservationTime = stockReservationTime;

    // FIXED: Handle stock field independently
    if (enableStockField !== undefined) {
      await ProductFieldSettings.findOneAndUpdate(
        { fieldKey: "stock" },
        { isEnabled: enableStockField },
        { upsert: true }
      );
    }

    await settings.save();

    // FIXED: Get current stock field status for response
    const stockField = await ProductFieldSettings.findOne({
      fieldKey: "stock",
    });

    const responseSettings = {
      ...settings.toObject(),
      stockManagement: {
        ...settings.stockManagement,
        stockFieldEnabled: stockField?.isEnabled || false,
      },
    };

    res.json({
      success: true,
      settings: responseSettings,
      message: "Stock management settings updated successfully",
      // FIXED: Add explanation of current state
      stockStatus: {
        stockManagementEnabled: settings.stockManagement.isEnabled,
        stockFieldEnabled: stockField?.isEnabled || false,
        explanation: getStockStatusExplanation(
          settings.stockManagement.isEnabled,
          stockField?.isEnabled || false
        ),
      },
    });
  }
);

// FIXED: Updated getStoreSettings to show independent status
export const getStoreSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const settings = await StoreSettings.getSettings();

    // FIXED: Get stock field status independently
    const stockField = await ProductFieldSettings.findOne({
      fieldKey: "stock",
    });

    const response = {
      ...settings.toObject(),
      stockManagement: {
        ...settings.stockManagement,
        stockFieldEnabled: stockField?.isEnabled || false,
      },
    };

    res.json({
      success: true,
      settings: response,
      // FIXED: Add current stock status explanation
      stockStatus: {
        stockManagementEnabled: settings.stockManagement.isEnabled,
        stockFieldEnabled: stockField?.isEnabled || false,
        explanation: getStockStatusExplanation(
          settings.stockManagement.isEnabled,
          stockField?.isEnabled || false
        ),
      },
    });
  }
);

// FIXED: Helper function to explain stock status
function getStockStatusExplanation(
  stockManagementEnabled: boolean,
  stockFieldEnabled: boolean
): string {
  if (stockManagementEnabled && stockFieldEnabled) {
    return "Full stock management is active. You can track quantities and use all stock features.";
  } else if (stockManagementEnabled && !stockFieldEnabled) {
    return "Stock management is enabled but stock field is disabled. Enable stock field to track quantities.";
  } else if (!stockManagementEnabled && stockFieldEnabled) {
    return "Stock field is enabled but stock management features are disabled. You can add stock quantities but won't see analytics or behavior controls.";
  } else {
    return "Stock management is fully disabled. Products won't track quantities or show stock-related features.";
  }
}

// Update general store information
export const updateGeneralSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      storeName,
      storeDescription,
      storeEmail,
      storePhone,
      storeAddress,
    } = req.body;

    const settings = await StoreSettings.getSettings();

    if (storeName) settings.storeName = storeName;
    if (storeDescription !== undefined)
      settings.storeDescription = storeDescription;
    if (storeEmail) settings.storeEmail = storeEmail;
    if (storePhone) settings.storePhone = storePhone;
    if (storeAddress)
      settings.storeAddress = { ...settings.storeAddress, ...storeAddress };

    await settings.save();

    res.json({
      success: true,
      settings,
      message: "General settings updated successfully",
    });
  }
);

// Update currency settings
export const updateCurrencySettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { code, symbol, position, decimalPlaces } = req.body;

    const settings = await StoreSettings.getSettings();

    if (code) settings.currency.code = code;
    if (symbol) settings.currency.symbol = symbol;
    if (position) settings.currency.position = position;
    if (decimalPlaces !== undefined)
      settings.currency.decimalPlaces = decimalPlaces;

    await settings.save();

    // Fetch the updated settings to ensure we return the latest data
    const updatedSettings = await StoreSettings.findById(settings._id);

    res.json({
      success: true,
      settings: updatedSettings,
      message: "Currency settings updated successfully",
    });
  }
);

// Update tax settings
export const updateTaxSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      isEnabled,
      defaultTaxRate,
      taxName,
      taxIncluded,
      displayTaxSeparately,
    } = req.body;

    const settings = await StoreSettings.getSettings();

    if (isEnabled !== undefined) settings.tax.isEnabled = isEnabled;
    if (defaultTaxRate !== undefined)
      settings.tax.defaultTaxRate = defaultTaxRate;
    if (taxName) settings.tax.taxName = taxName;
    if (taxIncluded !== undefined) settings.tax.taxIncluded = taxIncluded;
    if (displayTaxSeparately !== undefined)
      settings.tax.displayTaxSeparately = displayTaxSeparately;

    await settings.save();

    // Fetch the updated settings to ensure we return the latest data
    const updatedSettings = await StoreSettings.findById(settings._id);

    res.json({
      success: true,
      settings: updatedSettings,
      message: "Tax settings updated successfully",
    });
  }
);

// Update order settings
export const updateOrderSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      orderNumberPrefix,
      orderNumberLength,
      autoApproveOrders,
      allowGuestCheckout,
    } = req.body;

    const settings = await StoreSettings.getSettings();

    if (orderNumberPrefix)
      settings.orderSettings.orderNumberPrefix = orderNumberPrefix;
    if (orderNumberLength !== undefined)
      settings.orderSettings.orderNumberLength = orderNumberLength;
    if (autoApproveOrders !== undefined)
      settings.orderSettings.autoApproveOrders = autoApproveOrders;
    if (allowGuestCheckout !== undefined)
      settings.orderSettings.allowGuestCheckout = allowGuestCheckout;

    await settings.save();

    res.json({
      success: true,
      settings,
      message: "Order settings updated successfully",
    });
  }
);

// Update shipping settings
export const updateShippingSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      isEnabled,
      freeShippingThreshold,
      defaultShippingCost,
      shippingTaxable,
    } = req.body;

    const settings = await StoreSettings.getSettings();

    if (isEnabled !== undefined) settings.shipping.isEnabled = isEnabled;
    if (freeShippingThreshold !== undefined)
      settings.shipping.freeShippingThreshold = freeShippingThreshold;
    if (defaultShippingCost !== undefined)
      settings.shipping.defaultShippingCost = defaultShippingCost;
    if (shippingTaxable !== undefined)
      settings.shipping.shippingTaxable = shippingTaxable;

    await settings.save();

    res.json({
      success: true,
      settings,
      message: "Shipping settings updated successfully",
    });
  }
);

// Get currency list for dropdown
export const getCurrencies = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const currencies = [
      { code: "USD", symbol: "$", name: "US Dollar" },
      { code: "EUR", symbol: "€", name: "Euro" },
      { code: "INR", symbol: "₹", name: "Indian Rupee" },
      { code: "GBP", symbol: "£", name: "British Pound" },
      { code: "JPY", symbol: "¥", name: "Japanese Yen" },
      { code: "AUD", symbol: "A$", name: "Australian Dollar" },
      { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
      { code: "CHF", symbol: "Fr", name: "Swiss Franc" },
      { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
      { code: "SEK", symbol: "kr", name: "Swedish Krona" },
    ];

    res.json({
      success: true,
      currencies,
    });
  }
);

// Get timezone list for dropdown
export const getTimezones = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const timezones = [
      { value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
      { value: "America/New_York", label: "America/New_York (EST)" },
      { value: "America/Los_Angeles", label: "America/Los_Angeles (PST)" },
      { value: "Europe/London", label: "Europe/London (GMT)" },
      { value: "Europe/Berlin", label: "Europe/Berlin (CET)" },
      { value: "Asia/Tokyo", label: "Asia/Tokyo (JST)" },
      { value: "Australia/Sydney", label: "Australia/Sydney (AEDT)" },
      { value: "Pacific/Auckland", label: "Pacific/Auckland (NZDT)" },
      { value: "America/Chicago", label: "America/Chicago (CST)" },
      { value: "America/Denver", label: "America/Denver (MST)" },
    ];

    res.json({
      success: true,
      timezones,
    });
  }
);

// Initialize default settings
export const initializeStoreSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const settings = await StoreSettings.getSettings();

    res.json({
      success: true,
      settings,
      message: "Store settings initialized successfully",
    });
  }
);

export const getPublicStoreSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const settings = await StoreSettings.getSettings();

    // Return only the necessary public settings
    const publicSettings = {
      storeName: settings.storeName,
      storeDescription: settings.storeDescription,
      storeEmail: settings.storeEmail,
      storePhone: settings.storePhone,
      currency: settings.currency,
      tax: settings.tax,
      shipping: settings.shipping,
      display: settings.display,
      orderSettings: {
        allowGuestCheckout: settings.orderSettings.allowGuestCheckout,
        // Don't expose other order settings publicly
      },
      stockManagement: {
        showOutOfStock: settings.stockManagement.outOfStockBehavior !== "hide",
        lowStockThreshold: settings.stockManagement.lowStockThreshold,
        // Don't expose other stock management settings publicly
      },
      timezone: settings.timezone,
      dateFormat: settings.dateFormat,
      timeFormat: settings.timeFormat,
    };

    res.json({
      success: true,
      settings: publicSettings,
    });
  }
);

// Also add these missing controller functions
export const updateEmailSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      orderConfirmationEnabled,
      orderStatusUpdateEnabled,
      lowStockAlertsEnabled,
      adminNotificationEmail,
    } = req.body;

    const settings = await StoreSettings.getSettings();

    if (orderConfirmationEnabled !== undefined)
      settings.email.orderConfirmationEnabled = orderConfirmationEnabled;
    if (orderStatusUpdateEnabled !== undefined)
      settings.email.orderStatusUpdateEnabled = orderStatusUpdateEnabled;
    if (lowStockAlertsEnabled !== undefined)
      settings.email.lowStockAlertsEnabled = lowStockAlertsEnabled;
    if (adminNotificationEmail)
      settings.email.adminNotificationEmail = adminNotificationEmail;

    await settings.save();

    res.json({
      success: true,
      settings,
      message: "Email settings updated successfully",
    });
  }
);

export const updateSecuritySettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      requireEmailVerification,
      passwordMinLength,
      enableTwoFactor,
      sessionTimeout,
    } = req.body;

    const settings = await StoreSettings.getSettings();

    if (requireEmailVerification !== undefined)
      settings.security.requireEmailVerification = requireEmailVerification;
    if (passwordMinLength !== undefined)
      settings.security.passwordMinLength = passwordMinLength;
    if (enableTwoFactor !== undefined)
      settings.security.enableTwoFactor = enableTwoFactor;
    if (sessionTimeout !== undefined)
      settings.security.sessionTimeout = sessionTimeout;

    await settings.save();

    res.json({
      success: true,
      settings,
      message: "Security settings updated successfully",
    });
  }
);

export const updateDisplaySettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      productsPerPage,
      showOutOfStock,
      showStockCount,
      defaultSortBy,
      enableReviews,
      enableWishlist,
    } = req.body;

    const settings = await StoreSettings.getSettings();

    if (productsPerPage !== undefined)
      settings.display.productsPerPage = productsPerPage;
    if (showOutOfStock !== undefined)
      settings.display.showOutOfStock = showOutOfStock;
    if (showStockCount !== undefined)
      settings.display.showStockCount = showStockCount;
    if (defaultSortBy) settings.display.defaultSortBy = defaultSortBy;
    if (enableReviews !== undefined)
      settings.display.enableReviews = enableReviews;
    if (enableWishlist !== undefined)
      settings.display.enableWishlist = enableWishlist;

    await settings.save();

    res.json({
      success: true,
      settings,
      message: "Display settings updated successfully",
    });
  }
);

export const updateSystemSettings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { timezone, dateFormat, timeFormat } = req.body;

    const settings = await StoreSettings.getSettings();

    if (timezone) settings.timezone = timezone;
    if (dateFormat) settings.dateFormat = dateFormat;
    if (timeFormat) settings.timeFormat = timeFormat;

    await settings.save();

    res.json({
      success: true,
      settings,
      message: "System settings updated successfully",
    });
  }
);
