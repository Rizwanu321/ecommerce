// backend/routes/store-settings.routes.ts
import { Router } from "express";
import {
  getStoreSettings,
  getPublicStoreSettings,
  updateGeneralSettings,
  updateCurrencySettings,
  updateTaxSettings,
  updateStockSettings,
  updateOrderSettings,
  updateShippingSettings,
  updateEmailSettings,
  updateSecuritySettings,
  updateDisplaySettings,
  updateSystemSettings,
  getCurrencies,
  getTimezones,
  initializeStoreSettings,
} from "../controllers/store-settings.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";

const router = Router();

// Public routes - no authentication required
router.get("/public", getPublicStoreSettings);

// Currency and timezone lists - public
router.get("/currencies", getCurrencies);
router.get("/timezones", getTimezones);

// Admin routes - require authentication
router.use(authenticate);
router.use(authorizeRoles("admin"));

// Main settings routes
router.get("/", getStoreSettings);
router.post("/initialize", initializeStoreSettings);

// Individual settings categories
router.put("/general", updateGeneralSettings);
router.put("/currency", updateCurrencySettings);
router.put("/tax", updateTaxSettings);
router.put("/stock", updateStockSettings);
router.put("/orders", updateOrderSettings);
router.put("/shipping", updateShippingSettings);
router.put("/email", updateEmailSettings);
router.put("/security", updateSecuritySettings);
router.put("/display", updateDisplaySettings);
router.put("/system", updateSystemSettings);

export default router;
