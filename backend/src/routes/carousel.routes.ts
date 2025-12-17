// backend/routes/carousel.routes.ts
import { Router } from "express";
import {
  getCarouselImages,
  getCarouselImagesAdmin,
  createCarouselImage,
  updateCarouselImage,
  deleteCarouselImage,
  updateCarouselOrder,
  toggleCarouselStatus,
  getCarouselStats,
  getCarouselImageById,
  migrateToResponsive,
} from "../controllers/carousel.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import {
  uploadResponsiveCarouselImages,
  uploadCarouselImage, // Keep for backward compatibility
} from "../middleware/upload.middleware";

const router = Router();

// Public routes - no authentication required
router.get("/", getCarouselImages);

// Admin routes - require authentication and admin role
router.use(authenticate);
router.use(authorizeRoles("admin"));

// Admin management routes
router.get("/admin", getCarouselImagesAdmin);
router.get("/stats", getCarouselStats);
router.get("/:id", getCarouselImageById);

// Create with responsive images (primary method)
router.post("/", uploadResponsiveCarouselImages, createCarouselImage);

// Create with single image (backward compatibility)
router.post("/single", uploadCarouselImage, createCarouselImage);

// Update with responsive images (primary method)
router.put("/:id", uploadResponsiveCarouselImages, updateCarouselImage);

// Update with single image (backward compatibility)
router.put("/:id/single", uploadCarouselImage, updateCarouselImage);

// Other management routes (no uploads needed)
router.delete("/:id", deleteCarouselImage);
router.put("/:id/toggle", toggleCarouselStatus);
router.put("/reorder", updateCarouselOrder);

// Utility routes
router.post("/migrate-responsive", migrateToResponsive);

export default router;
