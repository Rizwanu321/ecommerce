// routes/product.routes.ts
import { Router } from "express";
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  permanentDeleteProduct,
  createProductReview,
  getProductReviews,
  getProductsByCategory,
  getProductStats,
  getProductDetails,
  getBrands,
  checkProductStock,
  checkBatchStock,
  getProductStockInfo,
  getProductsWithRealtimeStock,
  updateProductStock,
  getProductVariants,
  updateProductVariants,
  checkVariantStock,
  updateVariantStock,
  getStockConfiguration,
  getProductStockSummary,
  toggleVariantStatus,
  bulkUpdateVariantStatus,
  bulkUpdateVariantStock,
  getProductStockHistory,
  exportStockHistory,
} from "../controllers/product.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { uploadProductImages } from "../middleware/upload.middleware";

const router = Router();

// Public routes
router.get("/", getProducts);
router.get("/stats", getProductStats); // Can be called with includeDeleted query param
router.get("/:id", getProductById);
router.get("/:id/details", getProductDetails); // NEW: Get detailed view with only enabled fields
router.get("/:id/reviews", getProductReviews);
router.get("/category/:categoryId", getProductsByCategory);
router.post("/check-stock", checkProductStock);
router.post("/check-batch-stock", checkBatchStock);
router.get("/:id/stock-info", getProductStockInfo);
router.get("/:id/stock-summary", getProductStockSummary);

router.post("/check-stock", checkProductStock);
router.post("/check-batch-stock", checkBatchStock);
router.get("/:id/stock-info", getProductStockInfo);
router.post("/realtime-stock", getProductsWithRealtimeStock);
router.get("/:id/variants", getProductVariants);
router.put(
  "/:id/variants/:variantId/toggle",
  authenticate,
  authorizeRoles("admin"),
  toggleVariantStatus
);
router.put(
  "/:id/variants/bulk-status",
  authenticate,
  authorizeRoles("admin"),
  bulkUpdateVariantStatus
);
router.get("/configuration/stock", getStockConfiguration);

// Admin routes
router.put(
  "/:id/stock",
  authenticate,
  authorizeRoles("admin"),
  updateProductStock
);

// Admin routes for product management
router.post(
  "/",
  authenticate,
  authorizeRoles("admin"),
  uploadProductImages,
  createProduct
);

router.put(
  "/:id",
  authenticate,
  authorizeRoles("admin"),
  uploadProductImages,
  updateProduct
);

// Soft delete product
router.delete("/:id", authenticate, authorizeRoles("admin"), deleteProduct);

// NEW: Restore soft deleted product
router.put(
  "/:id/restore",
  authenticate,
  authorizeRoles("admin"),
  restoreProduct
);

// NEW: Permanent delete product (hard delete)
router.delete(
  "/:id/permanent",
  authenticate,
  authorizeRoles("admin"),
  permanentDeleteProduct
);

router.put(
  "/:id/variants",
  authenticate,
  authorizeRoles("admin"),
  updateProductVariants
);
router.post("/check-variant-stock", checkVariantStock);
router.put(
  "/:id/variants/stock",
  authenticate,
  authorizeRoles("admin"),
  updateVariantStock
);

router.put(
  "/:id/variants/bulk-stock",
  authenticate,
  authorizeRoles("admin"),
  bulkUpdateVariantStock
);

// User route for reviews
router.post("/:id/reviews", authenticate, createProductReview);

router.get("/brands/list", getBrands);

router.get(
  "/:id/stock-history",
  authenticate,
  authorizeRoles("admin"),
  getProductStockHistory
);

router.get(
  "/:id/stock-history/export",
  authenticate,
  authorizeRoles("admin"),
  exportStockHistory
);

export default router;
