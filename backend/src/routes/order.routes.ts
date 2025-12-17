// backend/src/routes/order.routes.ts
import { Router } from "express";
import {
  createOrder,
  confirmOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getOrderDetails,
} from "../controllers/order.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";

const router = Router();

// All routes require authentication
router.use(authenticate);

// User routes
router.post("/", createOrder);
router.post("/:orderId/confirm", confirmOrder); // New route
router.get("/", getOrders);
router.get("/:id", getOrderById);

// Admin only route
router.put("/:id/status", authorizeRoles("admin"), updateOrderStatus);

router.get("/:id/details", authenticate, getOrderDetails);

export default router;
