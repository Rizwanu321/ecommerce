// backend/routes/analytics.routes.ts
import { Router } from "express";
import {
  getProductAnalytics,
  getStockReport,
  getStockTrends,
  getVariantAnalytics,
} from "../controllers/analytics.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("admin"));
router.get("/products", getProductAnalytics);
router.get("/stock-report", getStockReport);
router.get("/stock-trends", getStockTrends);
router.get("/variants", getVariantAnalytics);

export default router;
