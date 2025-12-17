// backend/models/Cart.ts
import mongoose, { Document, Schema } from "mongoose";

export interface ICartItemVariant {
  variantId: string;
  attributes: Record<string, string>; // This is the key - attributes as key-value pairs
  sku: string;
  price?: number;
  comparePrice?: number;
}

export interface ICartItem {
  _id?: mongoose.Types.ObjectId;
  product: mongoose.Types.ObjectId;
  quantity: number;
  variant?: ICartItemVariant; // Optional variant info
}

export interface ICart extends Document {
  _id: mongoose.Types.ObjectId;
  user?: mongoose.Types.ObjectId;
  sessionId?: string; // Add sessionId for guest carts
  items: ICartItem[];
  savedForLater: ICartItem[];
  createdAt: Date;
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>({
  product: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  variant: {
    variantId: { type: String, required: false },
    attributes: { type: Map, of: String, required: false },
    sku: { type: String, required: false },
    price: { type: Number, required: false },
    comparePrice: { type: Number, required: false },
  },
});

const cartSchema = new Schema<ICart>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false, // Make optional for guest carts
    },
    sessionId: {
      type: String,
      required: false,
    },
    items: [cartItemSchema],
    savedForLater: [cartItemSchema],
  },
  {
    timestamps: true,
  }
);

// Create compound index for user/sessionId uniqueness
cartSchema.index({ user: 1 }, { unique: true, sparse: true });
cartSchema.index({ sessionId: 1 }, { unique: true, sparse: true });

// Add validation to ensure either user or sessionId is present
cartSchema.pre("save", function (next) {
  if (!this.user && !this.sessionId) {
    next(new Error("Either user or sessionId must be present"));
  } else {
    next();
  }
});

export default mongoose.model<ICart>("Cart", cartSchema);
