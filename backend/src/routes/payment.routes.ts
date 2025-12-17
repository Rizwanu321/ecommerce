// backend/src/routes/payment.routes.ts
import { Router } from "express";
import express from "express";
import {
  createPaymentIntent,
  stripeWebhook,
  getPaymentMethods,
  savePaymentMethod,
  getPaymentStatus,
  cancelPaymentIntent,
  checkPaymentConfig,
  debugOrderStatus,
} from "../controllers/payment.controller";
import { authenticate } from "../middleware/auth";

const router = Router();

// Webhook route needs raw body - MUST be before other middleware
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

// Protected routes
router.use(authenticate);
router.post("/create-intent", createPaymentIntent);
router.get("/status/:orderId", getPaymentStatus);
router.post("/cancel-intent", cancelPaymentIntent);
router.get("/methods", getPaymentMethods);
router.post("/methods", savePaymentMethod);
router.get("/config", checkPaymentConfig);
router.get("/debug/:orderId", debugOrderStatus);

export default router;
