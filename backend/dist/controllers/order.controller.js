"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOrderById = exports.getOrders = exports.updateOrderStatus = exports.getOrderDetails = exports.confirmOrder = exports.createOrder = void 0;
const Product_1 = __importDefault(require("../models/Product"));
const Cart_1 = __importDefault(require("../models/Cart"));
const errorHandler_1 = require("../middleware/errorHandler");
const sendEmail_1 = require("../utils/sendEmail");
const Order_1 = __importDefault(require("../models/Order"));
const order_service_1 = require("../services/order.service");
// Helper function to get field value from product
const getProductFieldValue = (product, fieldKey) => {
    const field = product.customFields?.find((f) => f.fieldKey === fieldKey);
    return field?.value;
};
// Create a draft order (not yet confirmed)
exports.createOrder = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { orderItems, shippingAddress, paymentMethod, itemsPrice, taxPrice, shippingPrice, totalPrice, } = req.body;
    if (!orderItems || orderItems.length === 0) {
        throw new errorHandler_1.AppError("No order items", 400);
    }
    // Use OrderService to validate stock - Fixed version
    const stockValidation = await order_service_1.OrderService.validateOrderStock(orderItems.map((item) => ({
        productId: item.product,
        quantity: item.quantity,
        variant: item.variant,
    })));
    if (!stockValidation.isValid) {
        const messages = stockValidation.invalidItems
            .map((item) => item.message)
            .join(", ");
        throw new errorHandler_1.AppError(`Stock validation failed: ${messages}`, 400);
    }
    // Enhance order items with product details
    for (const item of orderItems) {
        const product = await Product_1.default.findById(item.product);
        if (!product) {
            throw new errorHandler_1.AppError(`Product not found: ${item.product}`, 404);
        }
        const productName = getProductFieldValue(product, "name") || "Unknown Product";
        const productImages = getProductFieldValue(product, "images") || [];
        // Ensure required fields
        if (!item.image && productImages.length > 0) {
            item.image = productImages[0];
        }
        if (!item.name) {
            item.name = productName;
        }
        if (!item.price) {
            item.price = getProductFieldValue(product, "price") || 0;
        }
    }
    // Generate order number
    const orderCount = await Order_1.default.countDocuments();
    const orderNumber = `ORD-${Date.now()}-${orderCount + 1}`;
    // Create order with draft status
    const order = await Order_1.default.create({
        user: req.user._id,
        orderNumber,
        orderItems,
        shippingAddress,
        paymentMethod,
        itemsPrice,
        taxPrice,
        shippingPrice,
        totalPrice,
        orderStatus: "draft",
    });
    res.status(201).json({
        success: true,
        order,
    });
});
exports.confirmOrder = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { orderId } = req.params;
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
    // For COD orders, update stock immediately
    if (order.paymentMethod === "cod") {
        order.isPaid = false; // COD orders are not paid yet
        order.orderStatus = "processing";
        // Use OrderService to update stock
        await order_service_1.OrderService.processOrderStock(order);
        await order.save();
        // Clear user's cart
        await Cart_1.default.findOneAndUpdate({ user: req.user._id }, { items: [] });
        // Send order confirmation email
        sendOrderConfirmationEmail(order, req.user);
        res.json({
            success: true,
            order,
        });
    }
    else {
        throw new errorHandler_1.AppError("This endpoint is only for COD orders", 400);
    }
});
exports.getOrderDetails = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const orderDetails = await order_service_1.OrderService.getOrderWithDetails(req.params.id);
    // Check authorization
    if (orderDetails.user._id.toString() !== req.user._id.toString() &&
        req.user.role !== "admin") {
        throw new errorHandler_1.AppError("Not authorized to view this order", 403);
    }
    res.json({
        success: true,
        order: orderDetails,
    });
});
// Update order status handler
exports.updateOrderStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const order = await Order_1.default.findById(req.params.id);
    if (!order) {
        throw new errorHandler_1.AppError("Order not found", 404);
    }
    const previousStatus = order.orderStatus;
    order.orderStatus = req.body.status;
    // Handle stock restoration for cancelled orders
    if (req.body.status === "cancelled" && previousStatus !== "cancelled") {
        if (order.isPaid || order.paymentMethod === "cod") {
            // Restore stock using OrderService
            await order_service_1.OrderService.restoreOrderStock(order, "order_cancelled");
        }
    }
    if (req.body.status === "shipped") {
        order.trackingNumber = req.body.trackingNumber;
    }
    if (req.body.status === "delivered") {
        order.isDelivered = true;
        order.deliveredAt = new Date();
    }
    await order.save();
    // Send status update email
    const populatedOrder = await order.populate("user", "email name");
    await (0, sendEmail_1.sendEmail)({
        email: populatedOrder.user.email,
        subject: "Order Status Update",
        template: "orderStatusUpdate",
        data: {
            name: populatedOrder.user.name,
            orderNumber: populatedOrder.orderNumber,
            status: populatedOrder.orderStatus,
            trackingNumber: populatedOrder.trackingNumber,
        },
    });
    res.json({
        success: true,
        order: populatedOrder,
    });
});
// Helper function to send email without blocking
async function sendOrderConfirmationEmail(order, user) {
    try {
        await (0, sendEmail_1.sendEmail)({
            email: order.shippingAddress.email || user.email,
            subject: "Order Confirmation",
            template: "orderConfirmation",
            data: {
                name: order.shippingAddress.fullName || user.name,
                orderNumber: order.orderNumber,
                totalPrice: order.totalPrice.toFixed(2),
                orderItems: order.orderItems,
            },
        });
    }
    catch (error) {
        console.error("Failed to send order confirmation email:", error);
        // Log to error tracking service (e.g., Sentry) in production
    }
}
// Get orders (exclude draft orders)
exports.getOrders = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const query = {
        user: req.user._id,
        orderStatus: { $ne: "draft" }, // Exclude draft orders
    };
    if (req.query.status && req.query.status !== "draft") {
        query.orderStatus = req.query.status;
    }
    const orders = await Order_1.default.find(query)
        .sort("-createdAt")
        .limit(limit)
        .skip(skip);
    const total = await Order_1.default.countDocuments(query);
    res.json({
        success: true,
        orders,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
    });
});
exports.getOrderById = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const order = (await Order_1.default.findById(req.params.id).populate("user", "name email"));
    if (!order) {
        throw new errorHandler_1.AppError("Order not found", 404);
    }
    // Now TypeScript knows that order.user is a full user object, not just an ObjectId
    if (order.user._id.toString() !== req.user._id.toString() &&
        req.user.role !== "admin") {
        throw new errorHandler_1.AppError("Not authorized to view this order", 403);
    }
    res.json({
        success: true,
        order,
    });
});
