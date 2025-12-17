import express from "express";
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  addSubcategory,
  updateSubcategory,
  deleteCategory,
  permanentDeleteCategory, // NEW
  deleteSubcategory,
  permanentDeleteSubcategory, // NEW
  getAllCategoriesAdmin,
  restoreCategory,
  restoreSubcategory,
  toggleSubcategoryStatus,
  getDeletionStats, // NEW
} from "../controllers/category.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { uploadCategoryImage } from "../middleware/upload.middleware";

const router = express.Router();

// Public routes
router.get("/", getCategories);
router.get("/:id", getCategoryById);

// Admin only routes
router.use(authenticate);
router.use(authorizeRoles("admin"));

// Main category management
router.post("/", uploadCategoryImage, createCategory);
router.put("/:id", uploadCategoryImage, updateCategory);

// Soft delete category
router.delete("/:id", deleteCategory);

// NEW: Permanent delete category (only if already soft deleted)
router.delete("/:id/permanent", permanentDeleteCategory);

// Restore soft deleted category
router.put("/:id/restore", restoreCategory);

// Subcategory management
router.post("/:id/subcategories", uploadCategoryImage, addSubcategory);
router.put("/:id/subcategories/:path", updateSubcategory);

// Soft delete subcategory
router.delete("/:id/subcategories/:path", deleteSubcategory);

// NEW: Permanent delete subcategory (only if already soft deleted)
router.delete("/:id/subcategories/:path/permanent", permanentDeleteSubcategory);

// Restore soft deleted subcategory
router.put("/:id/subcategories/:path/restore", restoreSubcategory);

// Toggle subcategory status
router.patch("/:id/subcategories/:path/toggle", toggleSubcategoryStatus);

// Admin specific routes
router.get("/admin/all", getAllCategoriesAdmin);

// NEW: Get deletion statistics
router.get("/admin/deletion-stats", getDeletionStats);

export default router;
