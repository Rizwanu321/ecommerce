// backend/src/routes/cart.routes.ts
import { Router } from "express";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  saveForLater,
  moveToCart,
  clearCart,
  checkStockAvailability,
} from "../controllers/cart.controller";
import { authenticate, optionalAuth } from "../middleware/auth";

const router = Router();

// Use optionalAuth for cart routes - allows both authenticated and guest users
router.get("/", optionalAuth, getCart);
router.post("/add", optionalAuth, addToCart);
router.put("/items/:itemId", optionalAuth, updateCartItem);
router.delete("/items/:itemId", optionalAuth, removeFromCart);
router.post("/check-stock", optionalAuth, checkStockAvailability);

// These routes still require authentication
router.post("/save-for-later/:itemId", authenticate, saveForLater);
router.post("/move-to-cart/:itemId", authenticate, moveToCart);
router.delete("/clear", optionalAuth, clearCart);

export default router;
