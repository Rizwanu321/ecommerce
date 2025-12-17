"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.savePaymentMethod = exports.getPaymentMethods = exports.debugOrderStatus = exports.checkPaymentConfig = exports.cancelPaymentIntent = exports.getPaymentStatus = exports.stripeWebhook = exports.createPaymentIntent = void 0;
const Order_1 = __importDefault(require("../models/Order"));
const Cart_1 = __importDefault(require("../models/Cart"));
const errorHandler_1 = require("../middleware/errorHandler");
const stripe_1 = require("../config/stripe");
const order_service_1 = require("../services/order.service");
// Handle successful payment
async function handlePaymentSuccess(paymentIntent) {
    const { orderId, userId } = paymentIntent.metadata;
    console.log(`[Webhook] Processing payment success for order: ${orderId}`);
    try {
        if (!orderId) {
            console.error("[Webhook] No orderId in metadata:", paymentIntent.metadata);
            return;
        }
        const order = await Order_1.default.findById(orderId).populate("user", "name email");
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
            await order_service_1.OrderService.processOrderStock(order);
            // Clear user's cart
            console.log(`[Webhook] Clearing cart for user ${userId}`);
            await Cart_1.default.findOneAndUpdate({ user: userId }, { items: [], updatedAt: new Date() });
            console.log(`[Webhook] ✅ Payment successful for order ${order.orderNumber}`);
        }
        catch (error) {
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
            }
            catch (rollbackError) {
                console.error(`[Webhook] Failed to rollback order:`, rollbackError);
            }
            throw error;
        }
    }
    catch (error) {
        console.error("[Webhook] Error processing successful payment:", error);
        throw error; // Re-throw to see the full error
    }
}
// Handle failed payment
async function handlePaymentFailure(paymentIntent) {
    const { orderId } = paymentIntent.metadata;
    try {
        const order = await Order_1.default.findById(orderId);
        if (!order)
            return;
        order.paymentResult = {
            id: paymentIntent.id,
            status: "failed",
            updateTime: new Date().toISOString(),
            emailAddress: "",
        };
        order.orderStatus = "draft";
        await order.save();
        console.log(`Payment failed for order ${order.orderNumber}`);
    }
    catch (error) {
        console.error("Error processing failed payment:", error);
    }
}
// Handle canceled payment
async function handlePaymentCanceled(paymentIntent) {
    const { orderId } = paymentIntent.metadata;
    try {
        const order = await Order_1.default.findById(orderId);
        if (!order)
            return;
        order.paymentResult = {
            id: paymentIntent.id,
            status: "canceled",
            updateTime: new Date().toISOString(),
            emailAddress: "",
        };
        order.orderStatus = "cancelled";
        await order.save();
        console.log(`Payment canceled for order ${order.orderNumber}`);
    }
    catch (error) {
        console.error("Error processing canceled payment:", error);
    }
}
// Create payment intent
exports.createPaymentIntent = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) {
        throw new errorHandler_1.AppError("Order ID is required", 400);
    }
    const order = await Order_1.default.findById(orderId);
    if (!order) {
        throw new errorHandler_1.AppError("Order not found", 404);
    }
    if (order.user.toString() !== req.user._id.toString()) {
        throw new errorHandler_1.AppError("Not authorized", 403);
    }
    if (order.isPaid) {
        throw new errorHandler_1.AppError("Order already paid", 400);
    }
    try {
        // Get Stripe instance when needed
        const stripe = (0, stripe_1.getStripe)();
        console.log("Creating payment intent for order:", order.orderNumber);
        console.log("Amount:", Math.round(order.totalPrice * 100));
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(order.totalPrice * 100),
            currency: "usd",
            metadata: {
                orderId: order.id.toString(),
                userId: req.user._id.toString(),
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
            emailAddress: req.user.email,
        };
        await order.save();
        res.json({
            success: true,
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
        });
    }
    catch (error) {
        console.error("Stripe error details:", error);
        if (error.type === "StripeAuthenticationError") {
            throw new errorHandler_1.AppError("Authentication with payment provider failed. Please check server configuration.", 500);
        }
        else if (error.type === "StripeInvalidRequestError") {
            throw new errorHandler_1.AppError(`Invalid request: ${error.message}`, 400);
        }
        else {
            throw new errorHandler_1.AppError(error.message || "Failed to initialize payment", 500);
        }
    }
});
// Stripe webhook handler
exports.stripeWebhook = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    console.log(`[Webhook] Received event, signature present: ${!!sig}`);
    let event;
    try {
        const stripe = (0, stripe_1.getStripe)();
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        console.log(`[Webhook] Event verified: ${event.type} [${event.id}]`);
    }
    catch (err) {
        console.error("[Webhook] Signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    // Handle different event types
    try {
        switch (event.type) {
            case "payment_intent.succeeded":
                console.log(`[Webhook] Handling payment_intent.succeeded`);
                await handlePaymentSuccess(event.data.object);
                break;
            case "payment_intent.payment_failed":
                console.log(`[Webhook] Handling payment_intent.payment_failed`);
                await handlePaymentFailure(event.data.object);
                break;
            case "payment_intent.canceled":
                console.log(`[Webhook] Handling payment_intent.canceled`);
                await handlePaymentCanceled(event.data.object);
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
    }
    catch (error) {
        console.error(`[Webhook] Error processing event ${event.type}:`, error);
        // Still return 200 to prevent Stripe from retrying
        res.json({ received: true, error: "Processing error" });
    }
});
// Get payment status
exports.getPaymentStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { orderId } = req.params;
    const order = await Order_1.default.findById(orderId);
    if (!order) {
        throw new errorHandler_1.AppError("Order not found", 404);
    }
    if (order.user.toString() !== req.user._id.toString()) {
        throw new errorHandler_1.AppError("Not authorized", 403);
    }
    res.json({
        success: true,
        paymentStatus: order.paymentResult?.status || "pending",
        isPaid: order.isPaid,
        orderStatus: order.orderStatus,
    });
});
// Cancel payment intent
exports.cancelPaymentIntent = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { paymentIntentId } = req.body;
    try {
        const stripe = (0, stripe_1.getStripe)();
        const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);
        res.json({
            success: true,
            status: paymentIntent.status,
        });
    }
    catch (error) {
        throw new errorHandler_1.AppError(error.message || "Failed to cancel payment", 500);
    }
});
// Test endpoint
exports.checkPaymentConfig = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const stripe = (0, stripe_1.getStripe)();
        // Try to retrieve account info
        const account = await stripe.accounts.retrieve();
        res.json({
            success: true,
            message: "Payment system is configured correctly",
            accountId: account.id,
            webhookSecretConfigured: !!process.env.STRIPE_WEBHOOK_SECRET,
            webhookSecretPrefix: process.env.STRIPE_WEBHOOK_SECRET?.substring(0, 10),
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Payment configuration error",
            error: error.message,
        });
    }
});
// Debug endpoint to check order status
exports.debugOrderStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { orderId } = req.params;
    const order = await Order_1.default.findById(orderId).populate("user", "name email");
    if (!order) {
        throw new errorHandler_1.AppError("Order not found", 404);
    }
    if (order.user._id.toString() !== req.user._id.toString()) {
        throw new errorHandler_1.AppError("Not authorized", 403);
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
                email: order.user.email,
            },
        },
    });
});
// Get payment methods
exports.getPaymentMethods = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({
        success: true,
        paymentMethods: [],
    });
});
// Save payment method
exports.savePaymentMethod = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({
        success: true,
        message: "Payment method saved",
    });
});
