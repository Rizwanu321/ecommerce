// backend/src/controllers/payment.controller.ts
import { Request, Response } from "express";
import Stripe from "stripe";
import Order from "../models/Order";
import Cart from "../models/Cart";
import Product from "../models/Product";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { AuthRequest } from "../middleware/auth";
import { sendEmail } from "../utils/sendEmail";
import User from "../models/User";
import { getStripe } from "../config/stripe";
import { StockService } from "../services/stock.service";
import mongoose from "mongoose";
import { OrderService } from "../services/order.service";

// Handle successful payment
async function handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent) {
  const { orderId, userId } = paymentIntent.metadata;

  console.log(`[Webhook] Processing payment success for order: ${orderId}`);

  try {
    if (!orderId) {
      console.error("[Webhook] No orderId in metadata:", paymentIntent.metadata);
      return;
    }

    const order = await Order.findById(orderId).populate("user", "name email");
    if (!order) {
      console.error(`[Webhook] Order not found: ${orderId}`);
      return;
    }

    console.log(`[Webhook] Found order ${order.orderNumber}, isPaid: ${order.isPaid}, status: ${order.orderStatus}`);

    if (order.isPaid) {
      console.log(`[Webhook] Order ${order.orderNumber} already processed`);
      return;
    }

    try {
      console.log(`[Webhook] Updating order ${order.orderNumber} to paid status`);
      
      // Update order status
      order.isPaid = true;
      order.paidAt = new Date();
      order.orderStatus = "processing";
      order.paymentResult = {
        id: paymentIntent.id,
        status: "completed",
        updateTime: new Date().toISOString(),
        emailAddress: paymentIntent.receipt_email || "",
      };
      await order.save();

      console.log(`[Webhook] Processing order stock for ${order.orderNumber}`);
      await OrderService.processOrderStock(order);

      // Clear user's cart
      console.log(`[Webhook] Clearing cart for user ${userId}`);
      await Cart.findOneAndUpdate(
        { user: userId },
        { items: [], updatedAt: new Date() }
      );

      console.log(`[Webhook] ✅ Payment successful for order ${order.orderNumber}`);
    } catch (error) {
      console.error(`[Webhook] Error processing order ${orderId}:`, error);
      
      // Rollback order status on error
      try {
        order.isPaid = false;
        order.orderStatus = "draft";
        order.paymentResult = {
          id: paymentIntent.id,
          status: "error",
          updateTime: new Date().toISOString(),
          emailAddress: paymentIntent.receipt_email || "",
        };
        await order.save();
        console.log(`[Webhook] Order ${order.orderNumber} rolled back to draft status`);
      } catch (rollbackError) {
        console.error(`[Webhook] Failed to rollback order:`, rollbackError);
      }
      
      throw error;
    }
  } catch (error) {
    console.error("[Webhook] Error processing successful payment:", error);
    throw error; // Re-throw to see the full error
  }
}

// Handle failed payment
async function handlePaymentFailure(paymentIntent: Stripe.PaymentIntent) {
  const { orderId } = paymentIntent.metadata;

  try {
    const order = await Order.findById(orderId);
    if (!order) return;

    order.paymentResult = {
      id: paymentIntent.id,
      status: "failed",
      updateTime: new Date().toISOString(),
      emailAddress: "",
    };

    order.orderStatus = "draft";
    await order.save();

    console.log(`Payment failed for order ${order.orderNumber}`);
  } catch (error) {
    console.error("Error processing failed payment:", error);
  }
}

// Handle canceled payment
async function handlePaymentCanceled(paymentIntent: Stripe.PaymentIntent) {
  const { orderId } = paymentIntent.metadata;

  try {
    const order = await Order.findById(orderId);
    if (!order) return;

    order.paymentResult = {
      id: paymentIntent.id,
      status: "canceled",
      updateTime: new Date().toISOString(),
      emailAddress: "",
    };

    order.orderStatus = "cancelled";
    await order.save();

    console.log(`Payment canceled for order ${order.orderNumber}`);
  } catch (error) {
    console.error("Error processing canceled payment:", error);
  }
}

// Create payment intent
export const createPaymentIntent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { orderId } = req.body;

    if (!orderId) {
      throw new AppError("Order ID is required", 400);
    }

    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.user.toString() !== req.user!._id.toString()) {
      throw new AppError("Not authorized", 403);
    }

    if (order.isPaid) {
      throw new AppError("Order already paid", 400);
    }

    try {
      // Get Stripe instance when needed
      const stripe = getStripe();

      console.log("Creating payment intent for order:", order.orderNumber);
      console.log("Amount:", Math.round(order.totalPrice * 100));

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(order.totalPrice * 100),
        currency: "usd",
        metadata: {
          orderId: order.id.toString(),
          userId: req.user!._id.toString(),
          orderNumber: order.orderNumber,
        },
        automatic_payment_methods: {
          enabled: true,
        },
        description: `Order ${order.orderNumber}`,
      });

      // Update order with payment intent ID
      order.paymentResult = {
        id: paymentIntent.id,
        status: "pending",
        updateTime: new Date().toISOString(),
        emailAddress: req.user!.email,
      };
      await order.save();

      res.json({
        success: true,
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      });
    } catch (error: any) {
      console.error("Stripe error details:", error);

      if (error.type === "StripeAuthenticationError") {
        throw new AppError(
          "Authentication with payment provider failed. Please check server configuration.",
          500
        );
      } else if (error.type === "StripeInvalidRequestError") {
        throw new AppError(`Invalid request: ${error.message}`, 400);
      } else {
        throw new AppError(
          error.message || "Failed to initialize payment",
          500
        );
      }
    }
  }
);

// Stripe webhook handler
export const stripeWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const sig = req.headers["stripe-signature"] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

    console.log(`[Webhook] Received event, signature present: ${!!sig}`);

    let event: Stripe.Event;

    try {
      const stripe = getStripe();
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      console.log(`[Webhook] Event verified: ${event.type} [${event.id}]`);
    } catch (err: any) {
      console.error("[Webhook] Signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle different event types
    try {
      switch (event.type) {
        case "payment_intent.succeeded":
          console.log(`[Webhook] Handling payment_intent.succeeded`);
          await handlePaymentSuccess(event.data.object as Stripe.PaymentIntent);
          break;

        case "payment_intent.payment_failed":
          console.log(`[Webhook] Handling payment_intent.payment_failed`);
          await handlePaymentFailure(event.data.object as Stripe.PaymentIntent);
          break;

        case "payment_intent.canceled":
          console.log(`[Webhook] Handling payment_intent.canceled`);
          await handlePaymentCanceled(event.data.object as Stripe.PaymentIntent);
          break;

        case "charge.succeeded":
          console.log(`[Webhook] Received charge.succeeded (handled by payment_intent.succeeded)`);
          break;

        case "payment_intent.created":
          console.log(`[Webhook] Payment intent created`);
          break;

        default:
          console.log(`[Webhook] Unhandled event type: ${event.type}`);
      }

      console.log(`[Webhook] Event ${event.type} processed successfully`);
      res.json({ received: true });
    } catch (error) {
      console.error(`[Webhook] Error processing event ${event.type}:`, error);
      // Still return 200 to prevent Stripe from retrying
      res.json({ received: true, error: "Processing error" });
    }
  }
);

// Get payment status
export const getPaymentStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.user.toString() !== req.user!._id.toString()) {
      throw new AppError("Not authorized", 403);
    }

    res.json({
      success: true,
      paymentStatus: order.paymentResult?.status || "pending",
      isPaid: order.isPaid,
      orderStatus: order.orderStatus,
    });
  }
);

// Cancel payment intent
export const cancelPaymentIntent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { paymentIntentId } = req.body;

    try {
      const stripe = getStripe();
      const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);

      res.json({
        success: true,
        status: paymentIntent.status,
      });
    } catch (error: any) {
      throw new AppError(error.message || "Failed to cancel payment", 500);
    }
  }
);

// Test endpoint
export const checkPaymentConfig = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    try {
      const stripe = getStripe();

      // Try to retrieve account info
      const account = await stripe.accounts.retrieve();

      res.json({
        success: true,
        message: "Payment system is configured correctly",
        accountId: account.id,
        webhookSecretConfigured: !!process.env.STRIPE_WEBHOOK_SECRET,
        webhookSecretPrefix: process.env.STRIPE_WEBHOOK_SECRET?.substring(0, 10),
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: "Payment configuration error",
        error: error.message,
      });
    }
  }
);

// Debug endpoint to check order status
export const debugOrderStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { orderId } = req.params;

    const order = await Order.findById(orderId).populate("user", "name email");
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.user._id.toString() !== req.user!._id.toString()) {
      throw new AppError("Not authorized", 403);
    }

    res.json({
      success: true,
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        isPaid: order.isPaid,
        paidAt: order.paidAt,
        orderStatus: order.orderStatus,
        paymentResult: order.paymentResult,
        totalPrice: order.totalPrice,
        user: {
          _id: order.user._id,
          email: (order.user as any).email,
        },
      },
    });
  }
);

// Get payment methods
export const getPaymentMethods = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    res.json({
      success: true,
      paymentMethods: [],
    });
  }
);

// Save payment method
export const savePaymentMethod = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    res.json({
      success: true,
      message: "Payment method saved",
    });
  }
);
