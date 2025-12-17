// backend/src/routes/highlights.routes.ts
import express from "express";
import {
  getCategoryHighlights,
  getAllCategoryHighlights,
  upsertCategoryHighlights,
  addHighlightKey,
  updateHighlightKey,
  deleteHighlightKey,
  addHighlightOption,
  updateHighlightOption,
  deleteHighlightOption,
} from "../controllers/highlights.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";

const router = express.Router();

// Public routes
router.get("/category/:categoryId", getCategoryHighlights);

// Admin routes
router.get("/", authenticate, authorizeRoles("admin"), getAllCategoryHighlights);
router.post("/", authenticate, authorizeRoles("admin"), upsertCategoryHighlights);
router.post("/:categoryId/keys", authenticate, authorizeRoles("admin"), addHighlightKey);
router.put("/:categoryId/keys/:keyId", authenticate, authorizeRoles("admin"), updateHighlightKey);
router.delete("/:categoryId/keys/:keyId", authenticate, authorizeRoles("admin"), deleteHighlightKey);
router.post("/:categoryId/keys/:keyId/options", authenticate, authorizeRoles("admin"), addHighlightOption);
router.put("/:categoryId/keys/:keyId/options/:optionId", authenticate, authorizeRoles("admin"), updateHighlightOption);
router.delete("/:categoryId/keys/:keyId/options/:optionId", authenticate, authorizeRoles("admin"), deleteHighlightOption);

export default router;

