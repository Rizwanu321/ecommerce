"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/routes/store-settings.routes.ts
const express_1 = require("express");
const store_settings_controller_1 = require("../controllers/store-settings.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Public routes - no authentication required
router.get("/public", store_settings_controller_1.getPublicStoreSettings);
// Currency and timezone lists - public
router.get("/currencies", store_settings_controller_1.getCurrencies);
router.get("/timezones", store_settings_controller_1.getTimezones);
// Admin routes - require authentication
router.use(auth_1.authenticate);
router.use((0, auth_1.authorizeRoles)("admin"));
// Main settings routes
router.get("/", store_settings_controller_1.getStoreSettings);
router.post("/initialize", store_settings_controller_1.initializeStoreSettings);
// Individual settings categories
router.put("/general", store_settings_controller_1.updateGeneralSettings);
router.put("/currency", store_settings_controller_1.updateCurrencySettings);
router.put("/tax", store_settings_controller_1.updateTaxSettings);
router.put("/stock", store_settings_controller_1.updateStockSettings);
router.put("/orders", store_settings_controller_1.updateOrderSettings);
router.put("/shipping", store_settings_controller_1.updateShippingSettings);
router.put("/email", store_settings_controller_1.updateEmailSettings);
router.put("/security", store_settings_controller_1.updateSecuritySettings);
router.put("/display", store_settings_controller_1.updateDisplaySettings);
router.put("/system", store_settings_controller_1.updateSystemSettings);
exports.default = router;
