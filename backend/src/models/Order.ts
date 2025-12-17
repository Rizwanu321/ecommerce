// backend/src/models/Order.ts
import mongoose, { Document, Schema, Model } from "mongoose";

export interface IOrderItemVariant {
  variantId: string;
  attributes: Map<string, string> | Record<string, string>; // Can be either Map or plain object
  sku: string;
  price?: number;
}

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  variant?: IOrderItemVariant;
  quantity: number;
  price: number;
  name: string;
  image?: string;
}

export interface IShippingAddress {
  fullName: string;
  email?: string;
  address: string; // Changed from street
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone: string;
}

export interface IOrder extends Document {
  user: mongoose.Types.ObjectId;
  orderNumber: string;
  orderItems: IOrderItem[];
  shippingAddress: IShippingAddress;
  paymentMethod: string;
  paymentResult?: {
    id: string;
    status: string;
    updateTime: string;
    emailAddress: string;
  };
  itemsPrice: number;
  taxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  isPaid: boolean;
  paidAt?: Date;
  isDelivered: boolean;
  deliveredAt?: Date;
  orderStatus:
    | "draft"
    | "pending"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled";
  trackingNumber?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderModel extends Model<IOrder> {
  cleanupDraftOrders(): Promise<any>;
}

const orderItemSchema = new Schema({
  product: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  variant: {
    variantId: String,
    attributes: {
      type: Map,
      of: String,
    },
    sku: String,
    price: Number,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  price: {
    type: Number,
    required: true,
  },
  name: String,
  image: String,
});
const shippingAddressSchema = new Schema({
  fullName: { type: String, required: true },
  email: { type: String },
  address: { type: String, required: true }, // Changed from street
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  country: { type: String, required: true },
  phone: { type: String, required: true },
});

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    orderNumber: { type: String, required: true, unique: true },
    orderItems: [orderItemSchema],
    shippingAddress: shippingAddressSchema,
    paymentMethod: { type: String, required: true },
    paymentResult: {
      id: String,
      status: String,
      updateTime: String,
      emailAddress: String,
    },
    itemsPrice: { type: Number, required: true, default: 0 },
    taxPrice: { type: Number, required: true, default: 0 },
    shippingPrice: { type: Number, required: true, default: 0 },
    totalPrice: { type: Number, required: true, default: 0 },
    isPaid: { type: Boolean, required: true, default: false },
    paidAt: Date,
    isDelivered: { type: Boolean, required: true, default: false },
    deliveredAt: Date,
    orderStatus: {
      type: String,
      enum: [
        "draft",
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "draft",
    },
    trackingNumber: String,
  },
  {
    timestamps: true,
  }
);

// Add index for draft cleanup
orderSchema.index({ orderStatus: 1, createdAt: 1 });

// Static method to clean up old draft orders
orderSchema.statics.cleanupDraftOrders = async function () {
  const cutoffDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours
  return this.deleteMany({
    orderStatus: "draft",
    createdAt: { $lt: cutoffDate },
  });
};

export default mongoose.model<IOrder, IOrderModel>("Order", orderSchema);
