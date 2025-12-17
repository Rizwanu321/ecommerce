"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.migrateToResponsive = exports.getCarouselImageById = exports.getCarouselStats = exports.toggleCarouselStatus = exports.updateCarouselOrder = exports.deleteCarouselImage = exports.updateCarouselImage = exports.createCarouselImage = exports.getCarouselImagesAdmin = exports.getCarouselImages = void 0;
const CarouselImage_1 = __importDefault(require("../models/CarouselImage"));
const errorHandler_1 = require("../middleware/errorHandler");
const cloudinary_1 = require("cloudinary");
// Get all carousel images (public endpoint)
exports.getCarouselImages = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const activeOnly = req.query.activeOnly !== "false";
    const filter = {};
    if (activeOnly) {
        filter.isActive = true;
    }
    const carouselImages = await CarouselImage_1.default.find(filter)
        .sort({ order: 1, createdAt: -1 })
        .select("-createdBy");
    res.json({
        success: true,
        carouselImages,
        total: carouselImages.length,
    });
});
// Get carousel images for admin (includes inactive)
exports.getCarouselImagesAdmin = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.status && req.query.status !== "all") {
        filter.isActive = req.query.status === "active";
    }
    const total = await CarouselImage_1.default.countDocuments(filter);
    const carouselImages = await CarouselImage_1.default.find(filter)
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
});
// Helper function to delete image from Cloudinary
const deleteCloudinaryImage = async (imageUrl) => {
    try {
        if (!imageUrl)
            return;
        // Extract public_id from Cloudinary URL
        const urlParts = imageUrl.split("/");
        const versionIndex = urlParts.findIndex((part) => part.startsWith("v"));
        if (versionIndex !== -1 && versionIndex + 1 < urlParts.length) {
            // Get everything after version number
            const pathAfterVersion = urlParts.slice(versionIndex + 1).join("/");
            const publicId = pathAfterVersion.split(".")[0]; // Remove file extension
            await cloudinary_1.v2.uploader.destroy(publicId);
            console.log(`Deleted image with public_id: ${publicId}`);
        }
    }
    catch (error) {
        console.error("Error deleting image from Cloudinary:", error);
        // Don't throw error - continue with database operations
    }
};
// Create carousel image with responsive images
exports.createCarouselImage = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { title, description, order } = req.body;
    if (!title?.trim()) {
        throw new errorHandler_1.AppError("Title is required", 400);
    }
    // Check if using new responsive upload or old single upload
    if (req.uploadedFiles) {
        // New responsive upload system
        const { desktopImage, tabletImage, mobileImage } = req.uploadedFiles;
        if (!desktopImage) {
            throw new errorHandler_1.AppError("Desktop image is required", 400);
        }
        if (!mobileImage) {
            throw new errorHandler_1.AppError("Mobile image is required", 400);
        }
        // Get the highest order if no order is specified
        let imageOrder = order;
        if (!imageOrder) {
            const lastImage = await CarouselImage_1.default.findOne().sort({ order: -1 });
            imageOrder = lastImage ? lastImage.order + 1 : 1;
        }
        // Create responsive images object
        const responsiveImages = {
            desktop: desktopImage.path,
            mobile: mobileImage.path,
            ...(tabletImage && { tablet: tabletImage.path }),
        };
        const carouselImage = await CarouselImage_1.default.create({
            title: title.trim(),
            description: description?.trim(),
            imageUrl: desktopImage.path, // Keep for backward compatibility
            responsiveImages,
            order: imageOrder,
            createdBy: req.user._id,
        });
        const populatedImage = await CarouselImage_1.default.findById(carouselImage._id).populate("createdBy", "name email");
        res.status(201).json({
            success: true,
            carouselImage: populatedImage,
            message: "Responsive carousel image created successfully",
        });
    }
    else if (req.file) {
        // Fallback to old single image upload
        let imageOrder = order;
        if (!imageOrder) {
            const lastImage = await CarouselImage_1.default.findOne().sort({ order: -1 });
            imageOrder = lastImage ? lastImage.order + 1 : 1;
        }
        // For backward compatibility, use single image for all devices
        const responsiveImages = {
            desktop: req.file.path,
            mobile: req.file.path, // Use same image for mobile
        };
        const carouselImage = await CarouselImage_1.default.create({
            title: title.trim(),
            description: description?.trim(),
            imageUrl: req.file.path,
            responsiveImages,
            order: imageOrder,
            createdBy: req.user._id,
        });
        const populatedImage = await CarouselImage_1.default.findById(carouselImage._id).populate("createdBy", "name email");
        res.status(201).json({
            success: true,
            carouselImage: populatedImage,
            message: "Carousel image created successfully",
        });
    }
    else {
        throw new errorHandler_1.AppError("At least a desktop image is required", 400);
    }
});
// Update carousel image with responsive images
exports.updateCarouselImage = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { title, description, order, isActive } = req.body;
    let carouselImage = await CarouselImage_1.default.findById(req.params.id);
    if (!carouselImage) {
        throw new errorHandler_1.AppError("Carousel image not found", 404);
    }
    const updateData = {};
    if (title !== undefined)
        updateData.title = title.trim();
    if (description !== undefined)
        updateData.description = description?.trim();
    if (order !== undefined)
        updateData.order = parseInt(order);
    if (isActive !== undefined)
        updateData.isActive = isActive === "true" || isActive === true;
    // Handle responsive image updates
    if (req.uploadedFiles) {
        const { desktopImage, tabletImage, mobileImage } = req.uploadedFiles;
        // Initialize responsive images from existing data
        const updatedResponsiveImages = {
            desktop: carouselImage.responsiveImages?.desktop || carouselImage.imageUrl,
            mobile: carouselImage.responsiveImages?.mobile || carouselImage.imageUrl,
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
    }
    else if (req.file) {
        // Fallback to old single image upload
        try {
            // Delete old images from all responsive versions
            if (carouselImage.responsiveImages) {
                await deleteCloudinaryImage(carouselImage.responsiveImages.desktop);
                if (carouselImage.responsiveImages.tablet) {
                    await deleteCloudinaryImage(carouselImage.responsiveImages.tablet);
                }
                await deleteCloudinaryImage(carouselImage.responsiveImages.mobile);
            }
            else {
                // Fallback to old imageUrl field
                await deleteCloudinaryImage(carouselImage.imageUrl);
            }
        }
        catch (error) {
            console.error("Error deleting old images:", error);
        }
        // Update with new single image for all devices
        updateData.imageUrl = req.file.path;
        updateData.responsiveImages = {
            desktop: req.file.path,
            mobile: req.file.path,
        };
    }
    carouselImage = await CarouselImage_1.default.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true }).populate("createdBy", "name email");
    res.json({
        success: true,
        carouselImage,
        message: "Carousel image updated successfully",
    });
});
// Delete carousel image and all its responsive versions
exports.deleteCarouselImage = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const carouselImage = await CarouselImage_1.default.findById(req.params.id);
    if (!carouselImage) {
        throw new errorHandler_1.AppError("Carousel image not found", 404);
    }
    try {
        // Delete all responsive images from Cloudinary
        if (carouselImage.responsiveImages) {
            await deleteCloudinaryImage(carouselImage.responsiveImages.desktop);
            if (carouselImage.responsiveImages.tablet) {
                await deleteCloudinaryImage(carouselImage.responsiveImages.tablet);
            }
            await deleteCloudinaryImage(carouselImage.responsiveImages.mobile);
        }
        else {
            // Fallback for old single image format
            await deleteCloudinaryImage(carouselImage.imageUrl);
        }
    }
    catch (error) {
        console.error("Error deleting images from Cloudinary:", error);
        // Continue with database deletion even if Cloudinary deletion fails
    }
    await CarouselImage_1.default.findByIdAndDelete(req.params.id);
    res.json({
        success: true,
        message: "Carousel image and all responsive versions deleted successfully",
    });
});
// Update carousel image order
exports.updateCarouselOrder = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { images } = req.body; // Array of { id, order }
    if (!Array.isArray(images)) {
        throw new errorHandler_1.AppError("Images array is required", 400);
    }
    // Validate all images exist
    const imageIds = images.map((img) => img.id);
    const existingImages = await CarouselImage_1.default.find({
        _id: { $in: imageIds },
    });
    if (existingImages.length !== images.length) {
        throw new errorHandler_1.AppError("Some carousel images were not found", 404);
    }
    // Update all images with their new order
    const updatePromises = images.map(({ id, order }) => CarouselImage_1.default.findByIdAndUpdate(id, { order: parseInt(order) }, { new: true }));
    await Promise.all(updatePromises);
    const updatedImages = await CarouselImage_1.default.find()
        .populate("createdBy", "name email")
        .sort({ order: 1, createdAt: -1 });
    res.json({
        success: true,
        carouselImages: updatedImages,
        message: "Carousel order updated successfully",
    });
});
// Toggle carousel image status
exports.toggleCarouselStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const carouselImage = await CarouselImage_1.default.findById(req.params.id);
    if (!carouselImage) {
        throw new errorHandler_1.AppError("Carousel image not found", 404);
    }
    carouselImage.isActive = !carouselImage.isActive;
    await carouselImage.save();
    const populatedImage = await CarouselImage_1.default.findById(carouselImage._id).populate("createdBy", "name email");
    res.json({
        success: true,
        carouselImage: populatedImage,
        message: `Carousel image ${carouselImage.isActive ? "activated" : "deactivated"} successfully`,
    });
});
// Get carousel statistics
exports.getCarouselStats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const [total, active, inactive, withResponsiveImages] = await Promise.all([
        CarouselImage_1.default.countDocuments(),
        CarouselImage_1.default.countDocuments({ isActive: true }),
        CarouselImage_1.default.countDocuments({ isActive: false }),
        CarouselImage_1.default.countDocuments({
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
            responsivePercentage: total > 0 ? Math.round((withResponsiveImages / total) * 100) : 0,
        },
    });
});
// Get carousel image by ID (for debugging)
exports.getCarouselImageById = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const carouselImage = await CarouselImage_1.default.findById(req.params.id).populate("createdBy", "name email");
    if (!carouselImage) {
        throw new errorHandler_1.AppError("Carousel image not found", 404);
    }
    res.json({
        success: true,
        carouselImage,
    });
});
// Migrate old carousel images to responsive format (utility endpoint)
exports.migrateToResponsive = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const oldImages = await CarouselImage_1.default.find({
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
            await CarouselImage_1.default.findByIdAndUpdate(image._id, {
                responsiveImages,
            });
            migratedCount++;
        }
        catch (error) {
            console.error(`Failed to migrate image ${image._id}:`, error);
        }
    }
    res.json({
        success: true,
        message: `Migrated ${migratedCount} images to responsive format`,
        migratedCount,
        totalOldImages: oldImages.length,
    });
});
