// models/ProductFieldSettings.ts
import mongoose, { Document, Schema } from "mongoose";

export interface IFieldOption {
  _id: mongoose.Types.ObjectId;
  value: string;
  label: string;
  colorValue?: string; // ADD THIS for color options
  isActive: boolean;
  order: number;
}

export interface IProductFieldSettings extends Document {
  _id: mongoose.Types.ObjectId;
  fieldKey: string;
  fieldName: string;
  fieldType:
    | "text"
    | "number"
    | "select"
    | "multiselect"
    | "textarea"
    | "date"
    | "boolean"
    | "color" // ADD THIS
    | "images" // ADD THIS (missing from your current model)
    | "highlights"; // ADD THIS for Key Highlights
  isRequired: boolean;
  isEnabled: boolean;
  allowMultiple: boolean;
  options: IFieldOption[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    maxLength?: number;
  };
  placeholder?: string;
  helpText?: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const fieldOptionSchema = new Schema<IFieldOption>({
  value: { type: String, required: true },
  label: { type: String, required: true },
  colorValue: { type: String }, // ADD THIS for storing hex color values
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
});

const productFieldSettingsSchema = new Schema<IProductFieldSettings>(
  {
    fieldKey: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    fieldName: {
      type: String,
      required: true,
      trim: true,
    },
    fieldType: {
      type: String,
      enum: [
        "text",
        "number",
        "select",
        "multiselect",
        "textarea",
        "date",
        "boolean",
        "color", // ADD THIS
        "images", // ADD THIS
        "highlights", // ADD THIS for Key Highlights
      ],
      required: true,
    },
    isRequired: {
      type: Boolean,
      default: false,
    },
    isEnabled: {
      type: Boolean,
      default: false,
    },
    allowMultiple: {
      type: Boolean,
      default: false,
    },
    options: [fieldOptionSchema],
    validation: {
      min: Number,
      max: Number,
      pattern: String,
      maxLength: Number,
    },
    placeholder: String,
    helpText: String,
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Index for sorting
productFieldSettingsSchema.index({ order: 1, fieldKey: 1 });

export default mongoose.model<IProductFieldSettings>(
  "ProductFieldSettings",
  productFieldSettingsSchema
);
