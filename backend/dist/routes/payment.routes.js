"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/routes/payment.routes.ts
const express_1 = require("express");
const express_2 = __importDefault(require("express"));
const payment_controller_1 = require("../controllers/payment.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Webhook route needs raw body - MUST be before other middleware
router.post("/webhook", express_2.default.raw({ type: "application/json" }), payment_controller_1.stripeWebhook);
// Protected routes
router.use(auth_1.authenticate);
router.post("/create-intent", payment_controller_1.createPaymentIntent);
router.get("/status/:orderId", payment_controller_1.getPaymentStatus);
router.post("/cancel-intent", payment_controller_1.cancelPaymentIntent);
router.get("/methods", payment_controller_1.getPaymentMethods);
router.post("/methods", payment_controller_1.savePaymentMethod);
router.get("/config", payment_controller_1.checkPaymentConfig);
router.get("/debug/:orderId", payment_controller_1.debugOrderStatus);
exports.default = router;
