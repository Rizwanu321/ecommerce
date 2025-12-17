// backend/routes/settings.routes.ts
import { Router } from "express";
import {
  getProductFields,
  updateFieldStatus,
  getFieldOptions,
  addFieldOption,
  updateFieldOption,
  deleteFieldOption,
  initializeDefaultFields,
} from "../controllers/settings.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import storeSettingsRoutes from "./store-settings.routes";

const router = Router();

// Mount store settings routes under /store
router.use("/store", storeSettingsRoutes);

// Product fields management routes (require auth)
router.use(authenticate);
router.use(authorizeRoles("admin"));

router.get("/product-fields", getProductFields);
router.post("/product-fields/initialize", initializeDefaultFields);
router.put("/product-fields/:fieldId/status", updateFieldStatus);

// Field options management
router.get("/product-fields/:fieldId/options", getFieldOptions);
router.post("/product-fields/:fieldId/options", addFieldOption);
router.put("/product-fields/:fieldId/options/:optionId", updateFieldOption);
router.delete("/product-fields/:fieldId/options/:optionId", deleteFieldOption);

export default router;
