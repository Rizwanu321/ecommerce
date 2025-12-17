"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const category_controller_1 = require("../controllers/category.controller");
const auth_1 = require("../middleware/auth");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = express_1.default.Router();
// Public routes
router.get("/", category_controller_1.getCategories);
router.get("/:id", category_controller_1.getCategoryById);
// Admin only routes
router.use(auth_1.authenticate);
router.use((0, auth_1.authorizeRoles)("admin"));
// Main category management
router.post("/", upload_middleware_1.uploadCategoryImage, category_controller_1.createCategory);
router.put("/:id", upload_middleware_1.uploadCategoryImage, category_controller_1.updateCategory);
// Soft delete category
router.delete("/:id", category_controller_1.deleteCategory);
// NEW: Permanent delete category (only if already soft deleted)
router.delete("/:id/permanent", category_controller_1.permanentDeleteCategory);
// Restore soft deleted category
router.put("/:id/restore", category_controller_1.restoreCategory);
// Subcategory management
router.post("/:id/subcategories", upload_middleware_1.uploadCategoryImage, category_controller_1.addSubcategory);
router.put("/:id/subcategories/:path", category_controller_1.updateSubcategory);
// Soft delete subcategory
router.delete("/:id/subcategories/:path", category_controller_1.deleteSubcategory);
// NEW: Permanent delete subcategory (only if already soft deleted)
router.delete("/:id/subcategories/:path/permanent", category_controller_1.permanentDeleteSubcategory);
// Restore soft deleted subcategory
router.put("/:id/subcategories/:path/restore", category_controller_1.restoreSubcategory);
// Toggle subcategory status
router.patch("/:id/subcategories/:path/toggle", category_controller_1.toggleSubcategoryStatus);
// Admin specific routes
router.get("/admin/all", category_controller_1.getAllCategoriesAdmin);
// NEW: Get deletion statistics
router.get("/admin/deletion-stats", category_controller_1.getDeletionStats);
exports.default = router;
