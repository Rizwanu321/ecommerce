// backend/src/controllers/order.controller.ts
import { Request, Response } from "express";
import Product from "../models/Product";
import Cart from "../models/Cart";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { AuthRequest } from "../middleware/auth";
import { sendEmail } from "../utils/sendEmail";
import { IUser } from "../models/User";
import Order, { IOrder } from "../models/Order";
import { StockService } from "../services/stock.service";
import { OrderService } from "../services/order.service";

// Define populated order type
interface IOrderPopulated extends Omit<IOrder, "user"> {
  user: IUser;
}

// Helper function to get field value from product
const getProductFieldValue = (product: any, fieldKey: string) => {
  const field = product.customFields?.find((f: any) => f.fieldKey === fieldKey);
  return field?.value;
};

// Create a draft order (not yet confirmed)
export const createOrder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      orderItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
    } = req.body;

    if (!orderItems || orderItems.length === 0) {
      throw new AppError("No order items", 400);
    }

    // Use OrderService to validate stock - Fixed version
    const stockValidation = await OrderService.validateOrderStock(
      orderItems.map((item: any) => ({
        productId: item.product,
        quantity: item.quantity,
        variant: item.variant,
      }))
    );

    if (!stockValidation.isValid) {
      const messages = stockValidation.invalidItems
        .map((item) => item.message)
        .join(", ");
      throw new AppError(`Stock validation failed: ${messages}`, 400);
    }

    // Enhance order items with product details
    for (const item of orderItems) {
      const product = await Product.findById(item.product);
      if (!product) {
        throw new AppError(`Product not found: ${item.product}`, 404);
      }

      const productName =
        getProductFieldValue(product, "name") || "Unknown Product";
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
    const orderCount = await Order.countDocuments();
    const orderNumber = `ORD-${Date.now()}-${orderCount + 1}`;

    // Create order with draft status
    const order = await Order.create({
      user: req.user!._id,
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
  }
);

export const confirmOrder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { orderId } = req.params;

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

    // For COD orders, update stock immediately
    if (order.paymentMethod === "cod") {
      order.isPaid = false; // COD orders are not paid yet
      order.orderStatus = "processing";

      // Use OrderService to update stock
      await OrderService.processOrderStock(order);

      await order.save();

      // Clear user's cart
      await Cart.findOneAndUpdate({ user: req.user!._id }, { items: [] });

      // Send order confirmation email
      sendOrderConfirmationEmail(order, req.user!);

      res.json({
        success: true,
        order,
      });
    } else {
      throw new AppError("This endpoint is only for COD orders", 400);
    }
  }
);

export const getOrderDetails = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const orderDetails = await OrderService.getOrderWithDetails(req.params.id);

    // Check authorization
    if (
      orderDetails.user._id.toString() !== req.user!._id.toString() &&
      req.user!.role !== "admin"
    ) {
      throw new AppError("Not authorized to view this order", 403);
    }

    res.json({
      success: true,
      order: orderDetails,
    });
  }
);

// Update order status handler
export const updateOrderStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const order = await Order.findById(req.params.id);

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = req.body.status;

    // Handle stock restoration for cancelled orders
    if (req.body.status === "cancelled" && previousStatus !== "cancelled") {
      if (order.isPaid || order.paymentMethod === "cod") {
        // Restore stock using OrderService
        await OrderService.restoreOrderStock(order, "order_cancelled");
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

    await sendEmail({
      email: (populatedOrder.user as any).email,
      subject: "Order Status Update",
      template: "orderStatusUpdate",
      data: {
        name: (populatedOrder.user as any).name,
        orderNumber: populatedOrder.orderNumber,
        status: populatedOrder.orderStatus,
        trackingNumber: populatedOrder.trackingNumber,
      },
    });

    res.json({
      success: true,
      order: populatedOrder,
    });
  }
);

// Helper function to send email without blocking
async function sendOrderConfirmationEmail(order: IOrder, user: IUser) {
  try {
    await sendEmail({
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
  } catch (error) {
    console.error("Failed to send order confirmation email:", error);
    // Log to error tracking service (e.g., Sentry) in production
  }
}

// Get orders (exclude draft orders)
export const getOrders = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const query: any = {
      user: req.user!._id,
      orderStatus: { $ne: "draft" }, // Exclude draft orders
    };

    if (req.query.status && req.query.status !== "draft") {
      query.orderStatus = req.query.status;
    }

    const orders = await Order.find(query)
      .sort("-createdAt")
      .limit(limit)
      .skip(skip);

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      orders,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    });
  }
);

export const getOrderById = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const order = (await Order.findById(req.params.id).populate(
      "user",
      "name email"
    )) as IOrderPopulated | null;

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    // Now TypeScript knows that order.user is a full user object, not just an ObjectId
    if (
      order.user._id.toString() !== req.user!._id.toString() &&
      req.user!.role !== "admin"
    ) {
      throw new AppError("Not authorized to view this order", 403);
    }

    res.json({
      success: true,
      order,
    });
  }
);
