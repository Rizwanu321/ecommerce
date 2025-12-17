// backend/models/CarouselImage.ts - Updated Schema
import mongoose, { Document, Schema } from "mongoose";

export interface IResponsiveImages {
  desktop: string;
  tablet?: string;
  mobile: string;
}

export interface ICarouselImage extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  imageUrl: string; // Keep for backward compatibility
  responsiveImages?: IResponsiveImages; // Made optional for backward compatibility
  isActive: boolean;
  order: number;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const responsiveImagesSchema = new Schema({
  desktop: {
    type: String,
    required: true,
  },
  tablet: {
    type: String,
    required: false, // Optional - will fallback to desktop
  },
  mobile: {
    type: String,
    required: true,
  },
});

const carouselImageSchema = new Schema<ICarouselImage>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      maxLength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      maxLength: [200, "Description cannot exceed 200 characters"],
      default: "",
    },
    imageUrl: {
      type: String,
      required: true, // Keep for backward compatibility
    },
    responsiveImages: {
      type: responsiveImagesSchema,
      required: false, // Made optional for backward compatibility
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Add a virtual getter to ensure responsiveImages always exists
carouselImageSchema.virtual("getResponsiveImages").get(function () {
  if (this.responsiveImages) {
    return this.responsiveImages;
  }
  // Fallback for old records
  return {
    desktop: this.imageUrl,
    mobile: this.imageUrl,
  };
});

// Pre-save middleware to ensure responsiveImages exists
carouselImageSchema.pre("save", function (next) {
  // If responsiveImages doesn't exist, create it from imageUrl
  if (!this.responsiveImages && this.imageUrl) {
    this.responsiveImages = {
      desktop: this.imageUrl,
      mobile: this.imageUrl,
    };
  }
  next();
});

// Index for efficient ordering and filtering
carouselImageSchema.index({ order: 1, isActive: 1 });
carouselImageSchema.index({ createdAt: -1 });

export default mongoose.model<ICarouselImage>(
  "CarouselImage",
  carouselImageSchema
);
