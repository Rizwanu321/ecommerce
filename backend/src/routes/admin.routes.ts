import { Router } from "express";
import {
  getDashboardStats,
  getAllOrders,
  updateOrderStatus,
  getAllUsers,
  updateUserRole,
  deleteUser,
  getProductAnalytics,
  getOrderStats,
} from "../controllers/admin.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductStats,
} from "../controllers/product.controller";

import { uploadProductImages } from "../middleware/upload.middleware";

const router = Router();

router.use(authenticate);
router.use(authorizeRoles("admin"));

router.get("/dashboard", getDashboardStats);

router.get("/orders", getAllOrders);
router.put("/orders/:id/status", updateOrderStatus);

router.get("/users", getAllUsers);
router.put("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);

router.get("/analytics/products", getProductStats);

router.get("/products", getProducts);
router.post("/products", uploadProductImages, createProduct);
router.put("/products/:id", uploadProductImages, updateProduct);
router.delete("/products/:id", deleteProduct);

router.get("/orders/stats", getOrderStats);

export default router;
