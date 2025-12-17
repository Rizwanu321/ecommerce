"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/routes/analytics.routes.ts
const express_1 = require("express");
const analytics_controller_1 = require("../controllers/analytics.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.use((0, auth_1.authorizeRoles)("admin"));
router.get("/products", analytics_controller_1.getProductAnalytics);
router.get("/stock-report", analytics_controller_1.getStockReport);
router.get("/stock-trends", analytics_controller_1.getStockTrends);
router.get("/variants", analytics_controller_1.getVariantAnalytics);
exports.default = router;
