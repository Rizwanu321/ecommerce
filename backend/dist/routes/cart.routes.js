"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/routes/cart.routes.ts
const express_1 = require("express");
const cart_controller_1 = require("../controllers/cart.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Use optionalAuth for cart routes - allows both authenticated and guest users
router.get("/", auth_1.optionalAuth, cart_controller_1.getCart);
router.post("/add", auth_1.optionalAuth, cart_controller_1.addToCart);
router.put("/items/:itemId", auth_1.optionalAuth, cart_controller_1.updateCartItem);
router.delete("/items/:itemId", auth_1.optionalAuth, cart_controller_1.removeFromCart);
router.post("/check-stock", auth_1.optionalAuth, cart_controller_1.checkStockAvailability);
// These routes still require authentication
router.post("/save-for-later/:itemId", auth_1.authenticate, cart_controller_1.saveForLater);
router.post("/move-to-cart/:itemId", auth_1.authenticate, cart_controller_1.moveToCart);
router.delete("/clear", auth_1.optionalAuth, cart_controller_1.clearCart);
exports.default = router;
