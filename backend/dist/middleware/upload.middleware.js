"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadCategoryImage = exports.uploadProductImages = exports.uploadCarouselImage = exports.uploadResponsiveCarouselImages = void 0;
const multer_1 = __importDefault(require("multer"));
const cloudinary_1 = require("cloudinary");
const multer_storage_cloudinary_1 = require("multer-storage-cloudinary");
const configureCloudinary = () => {
    if (!cloudinary_1.v2.config().cloud_name) {
        cloudinary_1.v2.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: process.env.CLOUDINARY_API_SECRET,
        });
    }
};
// Enhanced carousel upload middleware for multiple device images
const uploadResponsiveCarouselImages = (req, res, next) => {
    configureCloudinary();
    // Create device-specific storage configurations
    const createResponsiveCloudinaryStorage = (device) => {
        const transformations = {
            desktop: {
                width: 1920,
                height: 800,
                crop: "fill",
                gravity: "center",
                quality: "auto:good",
            },
            tablet: {
                width: 1024,
                height: 600,
                crop: "fill",
                gravity: "center",
                quality: "auto:good",
            },
            mobile: {
                width: 750,
                height: 600,
                crop: "fill",
                gravity: "center",
                quality: "auto:good",
            },
        };
        return new multer_storage_cloudinary_1.CloudinaryStorage({
            cloudinary: cloudinary_1.v2,
            params: {
                folder: `ecommerce/carousel/${device}`,
                allowed_formats: ["jpg", "jpeg", "png", "webp"],
                transformation: [transformations[device]],
                public_id: (req, file) => {
                    const timestamp = Date.now();
                    const random = Math.random().toString(36).substring(2, 8);
                    return `carousel_${device}_${timestamp}_${random}`;
                },
            },
        });
    };
    // Create a single multer upload instance that handles all three fields
    const upload = (0, multer_1.default)({
        storage: multer_1.default.memoryStorage(), // Use memory storage temporarily
        limits: {
            fileSize: 10 * 1024 * 1024, // 10MB max
            files: 3, // Max 3 files (desktop, tablet, mobile)
        },
        fileFilter: (req, file, cb) => {
            const allowedTypes = [
                "image/jpeg",
                "image/jpg",
                "image/png",
                "image/webp",
            ];
            // Check if field name is one of our expected fields
            const allowedFields = ["desktopImage", "tabletImage", "mobileImage"];
            if (!allowedFields.includes(file.fieldname)) {
                return cb(new Error(`Unexpected field: ${file.fieldname}. Expected one of: ${allowedFields.join(", ")}`));
            }
            if (allowedTypes.includes(file.mimetype)) {
                cb(null, true);
            }
            else {
                cb(new Error("Only image files (JPEG, PNG, WebP) are allowed"));
            }
        },
    }).fields([
        { name: "desktopImage", maxCount: 1 },
        { name: "tabletImage", maxCount: 1 },
        { name: "mobileImage", maxCount: 1 },
    ]);
    upload(req, res, async (err) => {
        if (err) {
            if (err instanceof multer_1.default.MulterError) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        success: false,
                        message: "File size too large. Maximum size is 10MB per image.",
                    });
                }
                if (err.code === "LIMIT_UNEXPECTED_FILE") {
                    return res.status(400).json({
                        success: false,
                        message: `Unexpected field. Expected: desktopImage, tabletImage, or mobileImage`,
                    });
                }
            }
            return res.status(400).json({
                success: false,
                message: err.message || "Image upload failed",
            });
        }
        try {
            const files = req.files;
            const uploadedFiles = {};
            // Process each uploaded file
            for (const [fieldName, fileArray] of Object.entries(files)) {
                if (fileArray && fileArray.length > 0) {
                    const file = fileArray[0];
                    let device;
                    // Map field names to device types
                    switch (fieldName) {
                        case "desktopImage":
                            device = "desktop";
                            break;
                        case "tabletImage":
                            device = "tablet";
                            break;
                        case "mobileImage":
                            device = "mobile";
                            break;
                        default:
                            continue; // Skip unknown fields
                    }
                    // Upload to Cloudinary with device-specific settings
                    const storage = createResponsiveCloudinaryStorage(device);
                    // Create a promise to upload the file
                    const uploadPromise = new Promise((resolve, reject) => {
                        const uploadStream = cloudinary_1.v2.uploader.upload_stream({
                            folder: `ecommerce/carousel/${device}`,
                            allowed_formats: ["jpg", "jpeg", "png", "webp"],
                            transformation: [
                                device === "desktop"
                                    ? {
                                        width: 1920,
                                        height: 800,
                                        crop: "fill",
                                        gravity: "center",
                                        quality: "auto:good",
                                    }
                                    : device === "tablet"
                                        ? {
                                            width: 1024,
                                            height: 600,
                                            crop: "fill",
                                            gravity: "center",
                                            quality: "auto:good",
                                        }
                                        : {
                                            width: 750,
                                            height: 600,
                                            crop: "fill",
                                            gravity: "center",
                                            quality: "auto:good",
                                        },
                            ],
                            public_id: `carousel_${device}_${Date.now()}_${Math.random()
                                .toString(36)
                                .substring(2, 8)}`,
                        }, (error, result) => {
                            if (error) {
                                reject(error);
                            }
                            else {
                                resolve(result);
                            }
                        });
                        uploadStream.end(file.buffer);
                    });
                    try {
                        const result = (await uploadPromise);
                        uploadedFiles[fieldName] = {
                            path: result.secure_url,
                            public_id: result.public_id,
                            originalname: file.originalname,
                            mimetype: file.mimetype,
                            size: file.size,
                        };
                    }
                    catch (uploadError) {
                        return res.status(400).json({
                            success: false,
                            message: `Failed to upload ${device} image: ${uploadError}`,
                        });
                    }
                }
            }
            // Validate required images for new carousel items
            if (!req.params.id) {
                // This is a new carousel item
                if (!uploadedFiles.desktopImage) {
                    return res.status(400).json({
                        success: false,
                        message: "Desktop image is required for new carousel items",
                    });
                }
                if (!uploadedFiles.mobileImage) {
                    return res.status(400).json({
                        success: false,
                        message: "Mobile image is required for new carousel items",
                    });
                }
            }
            // Attach uploaded files to request
            req.uploadedFiles = uploadedFiles;
            next();
        }
        catch (error) {
            console.error("Upload processing error:", error);
            return res.status(500).json({
                success: false,
                message: "Error processing uploaded images",
            });
        }
    });
};
exports.uploadResponsiveCarouselImages = uploadResponsiveCarouselImages;
// Keep the original single image upload for backward compatibility
const uploadCarouselImage = (req, res, next) => {
    configureCloudinary();
    const storage = new multer_storage_cloudinary_1.CloudinaryStorage({
        cloudinary: cloudinary_1.v2,
        params: {
            folder: "ecommerce/carousel",
            allowed_formats: ["jpg", "jpeg", "png", "webp"],
            transformation: [
                {
                    width: 1920,
                    height: 800,
                    crop: "fill",
                    gravity: "center",
                    quality: "auto:good",
                },
            ],
        },
    });
    const upload = (0, multer_1.default)({
        storage,
        limits: {
            fileSize: 10 * 1024 * 1024, // 10MB for carousel images
        },
        fileFilter: (req, file, cb) => {
            const allowedTypes = [
                "image/jpeg",
                "image/jpg",
                "image/png",
                "image/webp",
            ];
            if (allowedTypes.includes(file.mimetype)) {
                cb(null, true);
            }
            else {
                cb(new Error("Only image files (JPEG, PNG, WebP) are allowed"));
            }
        },
    }).single("image");
    upload(req, res, (err) => {
        if (err) {
            if (err instanceof multer_1.default.MulterError) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        success: false,
                        message: "File size too large. Maximum size is 10MB.",
                    });
                }
            }
            return res.status(400).json({
                success: false,
                message: err.message || "Image upload failed",
            });
        }
        next();
    });
};
exports.uploadCarouselImage = uploadCarouselImage;
// Helper function for creating cloudinary storage (unchanged)
const createCloudinaryStorage = (folder) => {
    configureCloudinary();
    return new multer_storage_cloudinary_1.CloudinaryStorage({
        cloudinary: cloudinary_1.v2,
        params: {
            folder,
            allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
            transformation: [{ width: 1000, height: 1000, crop: "limit" }],
        },
    });
};
// Product images upload middleware (unchanged)
const uploadProductImages = (req, res, next) => {
    const storage = createCloudinaryStorage("ecommerce/products");
    const upload = (0, multer_1.default)({
        storage,
        limits: {
            fileSize: 5 * 1024 * 1024, // 5MB
            files: 10, // Max 10 files
        },
        fileFilter: (req, file, cb) => {
            const allowedTypes = [
                "image/jpeg",
                "image/jpg",
                "image/png",
                "image/webp",
                "image/gif",
            ];
            if (allowedTypes.includes(file.mimetype)) {
                cb(null, true);
            }
            else {
                cb(new Error("Only image files are allowed"));
            }
        },
    }).array("images", 10);
    upload(req, res, (err) => {
        if (err) {
            if (err instanceof multer_1.default.MulterError) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        success: false,
                        message: "File size too large. Maximum size is 5MB per image.",
                    });
                }
                if (err.code === "LIMIT_FILE_COUNT") {
                    return res.status(400).json({
                        success: false,
                        message: "Too many files. Maximum 10 images allowed.",
                    });
                }
            }
            return res.status(400).json({
                success: false,
                message: err.message || "Image upload failed",
            });
        }
        next();
    });
};
exports.uploadProductImages = uploadProductImages;
// Category image upload middleware (unchanged)
const uploadCategoryImage = (req, res, next) => {
    const storage = createCloudinaryStorage("ecommerce/categories");
    const upload = (0, multer_1.default)({
        storage,
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            const allowedTypes = [
                "image/jpeg",
                "image/jpg",
                "image/png",
                "image/webp",
                "image/gif",
            ];
            if (allowedTypes.includes(file.mimetype)) {
                cb(null, true);
            }
            else {
                cb(new Error("Only image files are allowed"));
            }
        },
    }).single("image");
    upload(req, res, (err) => {
        if (err) {
            if (err instanceof multer_1.default.MulterError) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        success: false,
                        message: "File size too large. Maximum size is 5MB.",
                    });
                }
            }
            return res.status(400).json({
                success: false,
                message: err.message || "Image upload failed",
            });
        }
        next();
    });
};
exports.uploadCategoryImage = uploadCategoryImage;
