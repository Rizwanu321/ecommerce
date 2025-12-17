"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/routes/order.routes.ts
const express_1 = require("express");
const order_controller_1 = require("../controllers/order.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// All routes require authentication
router.use(auth_1.authenticate);
// User routes
router.post("/", order_controller_1.createOrder);
router.post("/:orderId/confirm", order_controller_1.confirmOrder); // New route
router.get("/", order_controller_1.getOrders);
router.get("/:id", order_controller_1.getOrderById);
// Admin only route
router.put("/:id/status", (0, auth_1.authorizeRoles)("admin"), order_controller_1.updateOrderStatus);
router.get("/:id/details", auth_1.authenticate, order_controller_1.getOrderDetails);
exports.default = router;
