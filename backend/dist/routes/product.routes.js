"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// routes/product.routes.ts
const express_1 = require("express");
const product_controller_1 = require("../controllers/product.controller");
const auth_1 = require("../middleware/auth");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
// Public routes
router.get("/", product_controller_1.getProducts);
router.get("/stats", product_controller_1.getProductStats); // Can be called with includeDeleted query param
router.get("/:id", product_controller_1.getProductById);
router.get("/:id/details", product_controller_1.getProductDetails); // NEW: Get detailed view with only enabled fields
router.get("/:id/reviews", product_controller_1.getProductReviews);
router.get("/category/:categoryId", product_controller_1.getProductsByCategory);
router.post("/check-stock", product_controller_1.checkProductStock);
router.post("/check-batch-stock", product_controller_1.checkBatchStock);
router.get("/:id/stock-info", product_controller_1.getProductStockInfo);
router.get("/:id/stock-summary", product_controller_1.getProductStockSummary);
router.post("/check-stock", product_controller_1.checkProductStock);
router.post("/check-batch-stock", product_controller_1.checkBatchStock);
router.get("/:id/stock-info", product_controller_1.getProductStockInfo);
router.post("/realtime-stock", product_controller_1.getProductsWithRealtimeStock);
router.get("/:id/variants", product_controller_1.getProductVariants);
router.put("/:id/variants/:variantId/toggle", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.toggleVariantStatus);
router.put("/:id/variants/bulk-status", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.bulkUpdateVariantStatus);
router.get("/configuration/stock", product_controller_1.getStockConfiguration);
// Admin routes
router.put("/:id/stock", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.updateProductStock);
// Admin routes for product management
router.post("/", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), upload_middleware_1.uploadProductImages, product_controller_1.createProduct);
router.put("/:id", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), upload_middleware_1.uploadProductImages, product_controller_1.updateProduct);
// Soft delete product
router.delete("/:id", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.deleteProduct);
// NEW: Restore soft deleted product
router.put("/:id/restore", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.restoreProduct);
// NEW: Permanent delete product (hard delete)
router.delete("/:id/permanent", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.permanentDeleteProduct);
router.put("/:id/variants", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.updateProductVariants);
router.post("/check-variant-stock", product_controller_1.checkVariantStock);
router.put("/:id/variants/stock", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.updateVariantStock);
router.put("/:id/variants/bulk-stock", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.bulkUpdateVariantStock);
// User route for reviews
router.post("/:id/reviews", auth_1.authenticate, product_controller_1.createProductReview);
router.get("/brands/list", product_controller_1.getBrands);
router.get("/:id/stock-history", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.getProductStockHistory);
router.get("/:id/stock-history/export", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), product_controller_1.exportStockHistory);
exports.default = router;
