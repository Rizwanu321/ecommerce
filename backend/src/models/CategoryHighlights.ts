// backend/src/models/CategoryHighlights.ts
import mongoose, { Document, Schema } from "mongoose";

export interface IHighlightOption {
  _id: mongoose.Types.ObjectId;
  value: string;
  label: string;
  order: number;
  isActive: boolean;
}

export interface IHighlightKey {
  _id: mongoose.Types.ObjectId;
  key: string; // e.g., "fit", "fabric", "pattern"
  label: string; // e.g., "Fit", "Fabric", "Pattern"
  fieldType: "select" | "multiselect" | "text"; // Type of input
  options: IHighlightOption[]; // Predefined options for select/multiselect
  allowCustomValue: boolean; // Allow users to enter custom values
  isRequired: boolean;
  order: number;
  isActive: boolean;
}

export interface ICategoryHighlights extends Document {
  _id: mongoose.Types.ObjectId;
  category: mongoose.Types.ObjectId; // Reference to Category
  categoryName: string; // Cached for performance
  highlightKeys: IHighlightKey[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const highlightOptionSchema = new Schema<IHighlightOption>({
  value: { type: String, required: true },
  label: { type: String, required: true },
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
});

const highlightKeySchema = new Schema<IHighlightKey>({
  key: { type: String, required: true }, // snake_case key
  label: { type: String, required: true }, // Display label
  fieldType: {
    type: String,
    enum: ["select", "multiselect", "text"],
    default: "select",
  },
  options: [highlightOptionSchema],
  allowCustomValue: { type: Boolean, default: false },
  isRequired: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
});

const categoryHighlightsSchema = new Schema<ICategoryHighlights>(
  {
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      unique: true, // One highlight config per category
    },
    categoryName: {
      type: String,
      required: true,
    },
    highlightKeys: [highlightKeySchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes - category already has unique index from schema definition
// Only add additional indexes needed
categoryHighlightsSchema.index({ isActive: 1 });
categoryHighlightsSchema.index({ categoryName: 1 });

export default mongoose.model<ICategoryHighlights>(
  "CategoryHighlights",
  categoryHighlightsSchema
);

