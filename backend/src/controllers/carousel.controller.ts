// backend/controllers/carousel.controller.ts
import { Request, Response } from "express";
import CarouselImage from "../models/CarouselImage";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { AuthRequest } from "../middleware/auth";
import { v2 as cloudinary } from "cloudinary";

// Extended AuthRequest to include uploadedFiles
interface CarouselRequest extends AuthRequest {
  uploadedFiles?: {
    desktopImage?: any;
    tabletImage?: any;
    mobileImage?: any;
  };
}

// Get all carousel images (public endpoint)
export const getCarouselImages = asyncHandler(
  async (req: Request, res: Response) => {
    const activeOnly = req.query.activeOnly !== "false";

    const filter: any = {};
    if (activeOnly) {
      filter.isActive = true;
    }

    const carouselImages = await CarouselImage.find(filter)
      .sort({ order: 1, createdAt: -1 })
      .select("-createdBy");

    res.json({
      success: true,
      carouselImages,
      total: carouselImages.length,
    });
  }
);

// Get carousel images for admin (includes inactive)
export const getCarouselImagesAdmin = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (req.query.status && req.query.status !== "all") {
      filter.isActive = req.query.status === "active";
    }

    const total = await CarouselImage.countDocuments(filter);
    const carouselImages = await CarouselImage.find(filter)
      .populate("createdBy", "name email")
      .sort({ order: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      carouselImages,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    });
  }
);

// Helper function to delete image from Cloudinary
const deleteCloudinaryImage = async (imageUrl: string): Promise<void> => {
  try {
    if (!imageUrl) return;

    // Extract public_id from Cloudinary URL
    const urlParts = imageUrl.split("/");
    const versionIndex = urlParts.findIndex((part) => part.startsWith("v"));

    if (versionIndex !== -1 && versionIndex + 1 < urlParts.length) {
      // Get everything after version number
      const pathAfterVersion = urlParts.slice(versionIndex + 1).join("/");
      const publicId = pathAfterVersion.split(".")[0]; // Remove file extension

      await cloudinary.uploader.destroy(publicId);
      console.log(`Deleted image with public_id: ${publicId}`);
    }
  } catch (error) {
    console.error("Error deleting image from Cloudinary:", error);
    // Don't throw error - continue with database operations
  }
};

// Create carousel image with responsive images
export const createCarouselImage = asyncHandler(
  async (req: CarouselRequest, res: Response) => {
    const { title, description, order } = req.body;

    if (!title?.trim()) {
      throw new AppError("Title is required", 400);
    }

    // Check if using new responsive upload or old single upload
    if (req.uploadedFiles) {
      // New responsive upload system
      const { desktopImage, tabletImage, mobileImage } = req.uploadedFiles;

      if (!desktopImage) {
        throw new AppError("Desktop image is required", 400);
      }

      if (!mobileImage) {
        throw new AppError("Mobile image is required", 400);
      }

      // Get the highest order if no order is specified
      let imageOrder = order;
      if (!imageOrder) {
        const lastImage = await CarouselImage.findOne().sort({ order: -1 });
        imageOrder = lastImage ? lastImage.order + 1 : 1;
      }

      // Create responsive images object
      const responsiveImages = {
        desktop: desktopImage.path,
        mobile: mobileImage.path,
        ...(tabletImage && { tablet: tabletImage.path }),
      };

      const carouselImage = await CarouselImage.create({
        title: title.trim(),
        description: description?.trim(),
        imageUrl: desktopImage.path, // Keep for backward compatibility
        responsiveImages,
        order: imageOrder,
        createdBy: req.user!._id,
      });

      const populatedImage = await CarouselImage.findById(
        carouselImage._id
      ).populate("createdBy", "name email");

      res.status(201).json({
        success: true,
        carouselImage: populatedImage,
        message: "Responsive carousel image created successfully",
      });
    } else if (req.file) {
      // Fallback to old single image upload
      let imageOrder = order;
      if (!imageOrder) {
        const lastImage = await CarouselImage.findOne().sort({ order: -1 });
        imageOrder = lastImage ? lastImage.order + 1 : 1;
      }

      // For backward compatibility, use single image for all devices
      const responsiveImages = {
        desktop: req.file.path,
        mobile: req.file.path, // Use same image for mobile
      };

      const carouselImage = await CarouselImage.create({
        title: title.trim(),
        description: description?.trim(),
        imageUrl: req.file.path,
        responsiveImages,
        order: imageOrder,
        createdBy: req.user!._id,
      });

      const populatedImage = await CarouselImage.findById(
        carouselImage._id
      ).populate("createdBy", "name email");

      res.status(201).json({
        success: true,
        carouselImage: populatedImage,
        message: "Carousel image created successfully",
      });
    } else {
      throw new AppError("At least a desktop image is required", 400);
    }
  }
);

// Update carousel image with responsive images
export const updateCarouselImage = asyncHandler(
  async (req: CarouselRequest, res: Response) => {
    const { title, description, order, isActive } = req.body;

    let carouselImage = await CarouselImage.findById(req.params.id);
    if (!carouselImage) {
      throw new AppError("Carousel image not found", 404);
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description?.trim();
    if (order !== undefined) updateData.order = parseInt(order);
    if (isActive !== undefined)
      updateData.isActive = isActive === "true" || isActive === true;

    // Handle responsive image updates
    if (req.uploadedFiles) {
      const { desktopImage, tabletImage, mobileImage } = req.uploadedFiles;

      // Initialize responsive images from existing data
      const updatedResponsiveImages = {
        desktop:
          carouselImage.responsiveImages?.desktop || carouselImage.imageUrl,
        mobile:
          carouselImage.responsiveImages?.mobile || carouselImage.imageUrl,
        ...(carouselImage.responsiveImages?.tablet && {
          tablet: carouselImage.responsiveImages.tablet,
        }),
      };

      // Update desktop image
      if (desktopImage) {
        // Delete old desktop image
        await deleteCloudinaryImage(updatedResponsiveImages.desktop);
        updatedResponsiveImages.desktop = desktopImage.path;
        updateData.imageUrl = desktopImage.path; // Update main imageUrl for backward compatibility
      }

      // Update tablet image
      if (tabletImage) {
        if (updatedResponsiveImages.tablet) {
          await deleteCloudinaryImage(updatedResponsiveImages.tablet);
        }
        updatedResponsiveImages.tablet = tabletImage.path;
      }

      // Update mobile image
      if (mobileImage) {
        await deleteCloudinaryImage(updatedResponsiveImages.mobile);
        updatedResponsiveImages.mobile = mobileImage.path;
      }

      updateData.responsiveImages = updatedResponsiveImages;
    } else if (req.file) {
      // Fallback to old single image upload
      try {
        // Delete old images from all responsive versions
        if (carouselImage.responsiveImages) {
          await deleteCloudinaryImage(carouselImage.responsiveImages.desktop);
          if (carouselImage.responsiveImages.tablet) {
            await deleteCloudinaryImage(carouselImage.responsiveImages.tablet);
          }
          await deleteCloudinaryImage(carouselImage.responsiveImages.mobile);
        } else {
          // Fallback to old imageUrl field
          await deleteCloudinaryImage(carouselImage.imageUrl);
        }
      } catch (error) {
        console.error("Error deleting old images:", error);
      }

      // Update with new single image for all devices
      updateData.imageUrl = req.file.path;
      updateData.responsiveImages = {
        desktop: req.file.path,
        mobile: req.file.path,
      };
    }

    carouselImage = await CarouselImage.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate("createdBy", "name email");

    res.json({
      success: true,
      carouselImage,
      message: "Carousel image updated successfully",
    });
  }
);

// Delete carousel image and all its responsive versions
export const deleteCarouselImage = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const carouselImage = await CarouselImage.findById(req.params.id);

    if (!carouselImage) {
      throw new AppError("Carousel image not found", 404);
    }

    try {
      // Delete all responsive images from Cloudinary
      if (carouselImage.responsiveImages) {
        await deleteCloudinaryImage(carouselImage.responsiveImages.desktop);
        if (carouselImage.responsiveImages.tablet) {
          await deleteCloudinaryImage(carouselImage.responsiveImages.tablet);
        }
        await deleteCloudinaryImage(carouselImage.responsiveImages.mobile);
      } else {
        // Fallback for old single image format
        await deleteCloudinaryImage(carouselImage.imageUrl);
      }
    } catch (error) {
      console.error("Error deleting images from Cloudinary:", error);
      // Continue with database deletion even if Cloudinary deletion fails
    }

    await CarouselImage.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message:
        "Carousel image and all responsive versions deleted successfully",
    });
  }
);

// Update carousel image order
export const updateCarouselOrder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { images } = req.body; // Array of { id, order }

    if (!Array.isArray(images)) {
      throw new AppError("Images array is required", 400);
    }

    // Validate all images exist
    const imageIds = images.map((img) => img.id);
    const existingImages = await CarouselImage.find({
      _id: { $in: imageIds },
    });

    if (existingImages.length !== images.length) {
      throw new AppError("Some carousel images were not found", 404);
    }

    // Update all images with their new order
    const updatePromises = images.map(({ id, order }) =>
      CarouselImage.findByIdAndUpdate(
        id,
        { order: parseInt(order) },
        { new: true }
      )
    );

    await Promise.all(updatePromises);

    const updatedImages = await CarouselImage.find()
      .populate("createdBy", "name email")
      .sort({ order: 1, createdAt: -1 });

    res.json({
      success: true,
      carouselImages: updatedImages,
      message: "Carousel order updated successfully",
    });
  }
);

// Toggle carousel image status
export const toggleCarouselStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const carouselImage = await CarouselImage.findById(req.params.id);

    if (!carouselImage) {
      throw new AppError("Carousel image not found", 404);
    }

    carouselImage.isActive = !carouselImage.isActive;
    await carouselImage.save();

    const populatedImage = await CarouselImage.findById(
      carouselImage._id
    ).populate("createdBy", "name email");

    res.json({
      success: true,
      carouselImage: populatedImage,
      message: `Carousel image ${
        carouselImage.isActive ? "activated" : "deactivated"
      } successfully`,
    });
  }
);

// Get carousel statistics
export const getCarouselStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const [total, active, inactive, withResponsiveImages] = await Promise.all([
      CarouselImage.countDocuments(),
      CarouselImage.countDocuments({ isActive: true }),
      CarouselImage.countDocuments({ isActive: false }),
      CarouselImage.countDocuments({
        "responsiveImages.mobile": { $exists: true },
      }),
    ]);

    res.json({
      success: true,
      stats: {
        total,
        active,
        inactive,
        withResponsiveImages,
        responsivePercentage:
          total > 0 ? Math.round((withResponsiveImages / total) * 100) : 0,
      },
    });
  }
);

// Get carousel image by ID (for debugging)
export const getCarouselImageById = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const carouselImage = await CarouselImage.findById(req.params.id).populate(
      "createdBy",
      "name email"
    );

    if (!carouselImage) {
      throw new AppError("Carousel image not found", 404);
    }

    res.json({
      success: true,
      carouselImage,
    });
  }
);

// Migrate old carousel images to responsive format (utility endpoint)
export const migrateToResponsive = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const oldImages = await CarouselImage.find({
      "responsiveImages.desktop": { $exists: false },
    });

    let migratedCount = 0;

    for (const image of oldImages) {
      try {
        // Create responsive images object using the existing imageUrl
        const responsiveImages = {
          desktop: image.imageUrl,
          mobile: image.imageUrl, // Use same image for both initially
        };

        await CarouselImage.findByIdAndUpdate(image._id, {
          responsiveImages,
        });

        migratedCount++;
      } catch (error) {
        console.error(`Failed to migrate image ${image._id}:`, error);
      }
    }

    res.json({
      success: true,
      message: `Migrated ${migratedCount} images to responsive format`,
      migratedCount,
      totalOldImages: oldImages.length,
    });
  }
);
