"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
// FIXED: backend/models/Category.ts
const mongoose_1 = __importStar(require("mongoose"));
// Recursive subcategory schema
const subcategorySchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: [true, "Please enter subcategory name"],
        trim: true,
        maxLength: [50, "Subcategory name cannot exceed 50 characters"],
    },
    description: {
        type: String,
        maxLength: [200, "Description cannot exceed 200 characters"],
    },
    image: {
        type: String,
        default: "",
    },
    children: [{ type: mongoose_1.Schema.Types.Mixed }], // Will be populated with subcategorySchema
    isActive: {
        type: Boolean,
        default: true,
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
    deletedAt: {
        type: Date,
        default: null,
    },
    level: {
        type: Number,
        default: 1,
    },
    path: [String], // Store parent IDs for easier path queries
}, {
    timestamps: true,
});
// Add children schema reference after definition
subcategorySchema.add({
    children: [subcategorySchema],
});
const categorySchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: [true, "Please enter category name"],
        unique: true,
        trim: true,
        maxLength: [50, "Category name cannot exceed 50 characters"],
    },
    description: {
        type: String,
        maxLength: [200, "Description cannot exceed 200 characters"],
    },
    image: {
        type: String,
        default: "",
    },
    subcategories: [subcategorySchema],
    isActive: {
        type: Boolean,
        default: true,
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
    deletedAt: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true,
});
// Indexes for better performance
categorySchema.index({ name: 1, isActive: 1, isDeleted: 1 });
categorySchema.index({ "subcategories.name": 1 });
categorySchema.index({ "subcategories.path": 1 });
categorySchema.index({ isDeleted: 1, deletedAt: 1 });
// Helper function to recursively soft delete subcategories
const recursiveSoftDeleteSubcategories = (subcategories) => {
    subcategories.forEach((sub) => {
        if (!sub.isDeleted) {
            sub.isDeleted = true;
            sub.deletedAt = new Date();
            sub.isActive = false;
            // Recursively delete children
            if (sub.children && sub.children.length > 0) {
                recursiveSoftDeleteSubcategories(sub.children);
            }
        }
    });
};
// Helper function to recursively restore subcategories
const recursiveRestoreSubcategories = (subcategories) => {
    subcategories.forEach((sub) => {
        if (sub.isDeleted) {
            sub.isDeleted = false;
            sub.deletedAt = undefined;
            sub.isActive = true;
            // Recursively restore children
            if (sub.children && sub.children.length > 0) {
                recursiveRestoreSubcategories(sub.children);
            }
        }
    });
};
// FIXED: Methods for soft delete with cascade
categorySchema.methods.softDelete = function () {
    // Soft delete the main category
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.isActive = false;
    // Recursively soft delete all subcategories
    if (this.subcategories && this.subcategories.length > 0) {
        recursiveSoftDeleteSubcategories(this.subcategories);
    }
    return this.save();
};
// FIXED: Restore method with cascade
categorySchema.methods.restore = function () {
    // Restore the main category
    this.isDeleted = false;
    this.deletedAt = undefined;
    this.isActive = true;
    // Recursively restore all subcategories
    if (this.subcategories && this.subcategories.length > 0) {
        recursiveRestoreSubcategories(this.subcategories);
    }
    return this.save();
};
// Method to find subcategory by path
categorySchema.methods.findSubcategoryByPath = function (path) {
    let current = this.subcategories;
    for (const id of path) {
        const found = current.find((sub) => sub._id.toString() === id);
        if (!found)
            return null;
        if (path[path.length - 1] === id)
            return found;
        current = found.children;
    }
    return null;
};
// Pre-save middleware to ensure consistency
categorySchema.pre("save", function (next) {
    // If category is being soft deleted, ensure all subcategories are also soft deleted
    if (this.isModified("isDeleted") && this.isDeleted) {
        if (this.subcategories && this.subcategories.length > 0) {
            recursiveSoftDeleteSubcategories(this.subcategories);
        }
    }
    // If category is being restored, restore all subcategories
    if (this.isModified("isDeleted") && !this.isDeleted) {
        if (this.subcategories && this.subcategories.length > 0) {
            recursiveRestoreSubcategories(this.subcategories);
        }
    }
    next();
});
// Static method to get deletion statistics
categorySchema.statics.getDeletionStats = async function () {
    const categories = await this.find({});
    let softDeletedCategories = 0;
    let activeCategories = 0;
    let inactiveCategories = 0;
    let softDeletedSubcategories = 0;
    let activeSubcategories = 0;
    const countSubcategories = (subcategories) => {
        let soft = 0;
        let active = 0;
        subcategories.forEach((sub) => {
            if (sub.isDeleted) {
                soft++;
            }
            else if (sub.isActive) {
                active++;
            }
            if (sub.children && sub.children.length > 0) {
                const childStats = countSubcategories(sub.children);
                soft += childStats.soft;
                active += childStats.active;
            }
        });
        return { soft, active };
    };
    categories.forEach((category) => {
        if (category.isDeleted) {
            softDeletedCategories++;
        }
        else if (category.isActive) {
            activeCategories++;
        }
        else {
            inactiveCategories++;
        }
        const subStats = countSubcategories(category.subcategories || []);
        softDeletedSubcategories += subStats.soft;
        activeSubcategories += subStats.active;
    });
    return {
        categories: {
            active: activeCategories,
            inactive: inactiveCategories,
            softDeleted: softDeletedCategories,
            total: categories.length,
        },
        subcategories: {
            active: activeSubcategories,
            softDeleted: softDeletedSubcategories,
            total: activeSubcategories + softDeletedSubcategories,
        },
    };
};
exports.default = mongoose_1.default.model("Category", categorySchema);
