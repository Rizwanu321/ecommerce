"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/routes/carousel.routes.ts
const express_1 = require("express");
const carousel_controller_1 = require("../controllers/carousel.controller");
const auth_1 = require("../middleware/auth");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
// Public routes - no authentication required
router.get("/", carousel_controller_1.getCarouselImages);
// Admin routes - require authentication and admin role
router.use(auth_1.authenticate);
router.use((0, auth_1.authorizeRoles)("admin"));
// Admin management routes
router.get("/admin", carousel_controller_1.getCarouselImagesAdmin);
router.get("/stats", carousel_controller_1.getCarouselStats);
router.get("/:id", carousel_controller_1.getCarouselImageById);
// Create with responsive images (primary method)
router.post("/", upload_middleware_1.uploadResponsiveCarouselImages, carousel_controller_1.createCarouselImage);
// Create with single image (backward compatibility)
router.post("/single", upload_middleware_1.uploadCarouselImage, carousel_controller_1.createCarouselImage);
// Update with responsive images (primary method)
router.put("/:id", upload_middleware_1.uploadResponsiveCarouselImages, carousel_controller_1.updateCarouselImage);
// Update with single image (backward compatibility)
router.put("/:id/single", upload_middleware_1.uploadCarouselImage, carousel_controller_1.updateCarouselImage);
// Other management routes (no uploads needed)
router.delete("/:id", carousel_controller_1.deleteCarouselImage);
router.put("/:id/toggle", carousel_controller_1.toggleCarouselStatus);
router.put("/reorder", carousel_controller_1.updateCarouselOrder);
// Utility routes
router.post("/migrate-responsive", carousel_controller_1.migrateToResponsive);
exports.default = router;
