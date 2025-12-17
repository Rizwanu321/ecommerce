// FIXED: backend/controllers/category.controller.ts
import { Request, Response } from "express";
import Category from "../models/Category";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { AuthRequest } from "../middleware/auth";
import mongoose from "mongoose";

// Helper function to recursively find and update subcategory
const findAndUpdateSubcategory = (
  subcategories: any[],
  path: string[],
  updateFn: (subcategory: any) => void
): boolean => {
  if (path.length === 0) return false;

  const targetId = path[0];
  const subcategory = subcategories.find(
    (sub) => sub._id.toString() === targetId
  );

  if (!subcategory) return false;

  if (path.length === 1) {
    updateFn(subcategory);
    return true;
  }

  return findAndUpdateSubcategory(
    subcategory.children,
    path.slice(1),
    updateFn
  );
};

// Helper function to recursively soft delete all children
const recursiveSoftDeleteSubcategories = (subcategories: any[]): void => {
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

// Helper function to recursively restore all children
const recursiveRestoreSubcategories = (subcategories: any[]): void => {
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

// Helper function to recursively remove deleted subcategories
const recursiveRemoveDeletedSubcategories = (subcategories: any[]): any[] => {
  return subcategories
    .filter((sub) => !sub.isDeleted)
    .map((sub) => ({
      ...sub,
      children: sub.children
        ? recursiveRemoveDeletedSubcategories(sub.children)
        : [],
    }));
};

// Get all categories with proper filtering
export const getCategories = asyncHandler(
  async (req: Request, res: Response) => {
    try {
      const { includeDeleted } = req.query;
      const filter: any = {};

      // By default, exclude hard-deleted categories
      if (!includeDeleted || includeDeleted === "false") {
        filter.isDeleted = false;
      }

      const categories = await Category.find(filter).sort({ name: 1 });

      // Filter out soft-deleted subcategories for frontend
      const processedCategories = categories.map((category) => {
        const categoryObj = category.toObject();

        if (!includeDeleted || includeDeleted === "false") {
          // Remove soft-deleted subcategories for regular frontend requests
          categoryObj.subcategories = recursiveRemoveDeletedSubcategories(
            categoryObj.subcategories || []
          );
        }

        return categoryObj;
      });

      res.json({
        success: true,
        categories: processedCategories,
        message: `Found ${processedCategories.length} categories`,
      });
    } catch (error) {
      console.error("Error fetching categories:", error);
      throw new AppError("Failed to fetch categories", 500);
    }
  }
);

// Get category by ID with full tree structure
export const getCategoryById = asyncHandler(
  async (req: Request, res: Response) => {
    const { includeDeleted } = req.query;

    const filter: any = { _id: req.params.id };
    if (!includeDeleted || includeDeleted === "false") {
      filter.isDeleted = false;
    }

    const category = await Category.findOne(filter);

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const categoryObj = category.toObject();

    // Filter subcategories if needed
    if (!includeDeleted || includeDeleted === "false") {
      categoryObj.subcategories = recursiveRemoveDeletedSubcategories(
        categoryObj.subcategories || []
      );
    }

    res.json({
      success: true,
      category: categoryObj,
    });
  }
);

// Create new category
export const createCategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { name, description, subcategories } = req.body;

    const existingCategory = await Category.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
      isDeleted: false,
    });

    if (existingCategory) {
      throw new AppError("Category with this name already exists", 400);
    }

    let image = "";
    if (req.file) {
      image = req.file.path || (req.file as any).secure_url || "";
    }

    let parsedSubcategories = [];
    if (subcategories) {
      try {
        parsedSubcategories =
          typeof subcategories === "string"
            ? JSON.parse(subcategories)
            : subcategories;
      } catch (error) {
        throw new AppError("Invalid subcategories format", 400);
      }
    }

    const category = await Category.create({
      name,
      description,
      image,
      subcategories: parsedSubcategories,
    });

    res.status(201).json({
      success: true,
      category,
      message: "Category created successfully",
    });
  }
);

// Update category
export const updateCategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { name, description, subcategories } = req.body;

    let category = await Category.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({
        name: { $regex: new RegExp(`^${name}$`, "i") },
        _id: { $ne: req.params.id },
        isDeleted: false,
      });

      if (existingCategory) {
        throw new AppError("Category with this name already exists", 400);
      }
    }

    let image = category.image;
    if (req.file) {
      image = req.file.path || (req.file as any).secure_url || "";
    }

    let parsedSubcategories = category.subcategories;
    if (subcategories) {
      try {
        parsedSubcategories =
          typeof subcategories === "string"
            ? JSON.parse(subcategories)
            : subcategories;
      } catch (error) {
        throw new AppError("Invalid subcategories format", 400);
      }
    }

    category = await Category.findByIdAndUpdate(
      req.params.id,
      {
        name: name || category.name,
        description:
          description !== undefined ? description : category.description,
        image,
        subcategories: parsedSubcategories,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    res.json({
      success: true,
      category,
      message: "Category updated successfully",
    });
  }
);

// Add subcategory at any level
export const addSubcategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { name, description, parentPath } = req.body;
    const categoryId = req.params.id;

    const category = await Category.findOne({
      _id: categoryId,
      isDeleted: false,
    });

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    let image = "";
    if (req.file) {
      image = req.file.path || (req.file as any).secure_url || "";
    }

    const newSubcategory = {
      _id: new mongoose.Types.ObjectId(),
      name,
      description,
      image,
      children: [],
      isActive: true,
      isDeleted: false,
      level: parentPath ? parentPath.length + 1 : 1,
      path: parentPath || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // If no parent path, add to root level
    if (!parentPath || parentPath.length === 0) {
      const exists = category.subcategories.some(
        (sub) => sub.name.toLowerCase() === name.toLowerCase() && !sub.isDeleted
      );

      if (exists) {
        throw new AppError(
          "Subcategory with this name already exists at this level",
          400
        );
      }

      category.subcategories.push(newSubcategory as any);
    } else {
      // Add to nested level
      let added = false;
      added = findAndUpdateSubcategory(
        category.subcategories,
        parentPath,
        (parent) => {
          const exists = parent.children.some(
            (sub: any) =>
              sub.name.toLowerCase() === name.toLowerCase() && !sub.isDeleted
          );

          if (exists) {
            throw new AppError(
              "Subcategory with this name already exists at this level",
              400
            );
          }

          parent.children.push(newSubcategory);
        }
      );

      if (!added) {
        throw new AppError("Parent subcategory not found", 404);
      }
    }

    await category.save();

    res.json({
      success: true,
      category,
      message: "Subcategory added successfully",
    });
  }
);

// Update subcategory at any level
export const updateSubcategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { path } = req.params; // path is comma-separated IDs
    const { name, description, isActive } = req.body;
    const categoryId = req.params.id;

    const category = await Category.findOne({
      _id: categoryId,
      isDeleted: false,
    });

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const pathArray = path.split(",");
    let updated = false;

    updated = findAndUpdateSubcategory(
      category.subcategories,
      pathArray,
      (subcategory) => {
        if (name) subcategory.name = name;
        if (description !== undefined) subcategory.description = description;
        if (isActive !== undefined) subcategory.isActive = isActive;
        subcategory.updatedAt = new Date();
      }
    );

    if (!updated) {
      throw new AppError("Subcategory not found", 404);
    }

    await category.save();

    res.json({
      success: true,
      category,
      message: "Subcategory updated successfully",
    });
  }
);

// FIXED: Soft delete category (with cascade to subcategories)
export const deleteCategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const category = await Category.findById(req.params.id);

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    if (category.isDeleted) {
      throw new AppError("Category is already deleted", 400);
    }

    // Soft delete the main category
    await category.softDelete();

    res.json({
      success: true,
      message: "Category archived successfully",
    });
  }
);

// NEW: Permanently delete category (only if already soft deleted)
export const permanentDeleteCategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const category = await Category.findById(req.params.id);

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    // Only allow permanent deletion if category is already soft deleted
    if (!category.isDeleted) {
      throw new AppError(
        "Category must be archived first before permanent deletion",
        400
      );
    }

    // Check if there are any products using this category
    // Note: You might want to add this check based on your business logic
    // const productsUsingCategory = await Product.countDocuments({ category: req.params.id });
    // if (productsUsingCategory > 0) {
    //   throw new AppError("Cannot permanently delete category that has products", 400);
    // }

    await Category.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Category permanently deleted",
    });
  }
);

// FIXED: Soft delete subcategory (with cascade to children)
export const deleteSubcategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { path } = req.params;
    const categoryId = req.params.id;

    const category = await Category.findById(categoryId);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const pathArray = path.split(",");
    let deleted = false;

    deleted = findAndUpdateSubcategory(
      category.subcategories,
      pathArray,
      (subcategory) => {
        if (subcategory.isDeleted) {
          throw new AppError("Subcategory is already deleted", 400);
        }

        // Soft delete this subcategory
        subcategory.isDeleted = true;
        subcategory.deletedAt = new Date();
        subcategory.isActive = false;
        subcategory.updatedAt = new Date();

        // Recursively soft delete all children
        if (subcategory.children && subcategory.children.length > 0) {
          recursiveSoftDeleteSubcategories(subcategory.children);
        }
      }
    );

    if (!deleted) {
      throw new AppError("Subcategory not found", 404);
    }

    await category.save();

    res.json({
      success: true,
      message: "Subcategory and all children archived successfully",
    });
  }
);

// NEW: Permanently delete subcategory
export const permanentDeleteSubcategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { path } = req.params;
    const categoryId = req.params.id;

    const category = await Category.findById(categoryId);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const pathArray = path.split(",");

    // Function to permanently remove subcategory from array
    const removeSubcategoryPermanently = (
      subcategories: any[],
      targetPath: string[]
    ): boolean => {
      if (targetPath.length === 0) return false;

      const targetId = targetPath[0];
      const index = subcategories.findIndex(
        (sub) => sub._id.toString() === targetId
      );

      if (index === -1) return false;

      if (targetPath.length === 1) {
        // Remove from array
        subcategories.splice(index, 1);
        return true;
      }

      // Continue searching in children
      return removeSubcategoryPermanently(
        subcategories[index].children,
        targetPath.slice(1)
      );
    };

    const removed = removeSubcategoryPermanently(
      category.subcategories,
      pathArray
    );

    if (!removed) {
      throw new AppError("Subcategory not found or not archived", 404);
    }

    await category.save();

    res.json({
      success: true,
      message: "Subcategory permanently deleted",
    });
  }
);

// Get all categories including deleted (admin only)
export const getAllCategoriesAdmin = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { includeDeleted, includeSoftDeleted } = req.query;

    const filter: any = {};

    // Handle different types of deletion visibility
    if (includeDeleted === "false") {
      filter.isDeleted = false;
    }
    // If includeDeleted is "true" or not specified, include all (even hard deleted)

    const categories = await Category.find(filter).sort({ createdAt: -1 });

    // Process categories based on soft delete visibility
    const processedCategories = categories.map((category) => {
      const categoryObj = category.toObject();

      // If not including soft deleted, filter them out from subcategories
      if (includeSoftDeleted === "false") {
        categoryObj.subcategories = recursiveRemoveDeletedSubcategories(
          categoryObj.subcategories || []
        );
      }

      return categoryObj;
    });

    res.json({
      success: true,
      categories: processedCategories,
    });
  }
);

// FIXED: Restore deleted category (with cascade to subcategories)
export const restoreCategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const category = await Category.findById(req.params.id);

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    if (!category.isDeleted) {
      throw new AppError("Category is not deleted", 400);
    }

    await category.restore();

    res.json({
      success: true,
      category,
      message: "Category restored successfully",
    });
  }
);

// FIXED: Restore deleted subcategory (with cascade to children)
export const restoreSubcategory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { path } = req.params;
    const categoryId = req.params.id;

    const category = await Category.findById(categoryId);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const pathArray = path.split(",");
    let restored = false;

    restored = findAndUpdateSubcategory(
      category.subcategories,
      pathArray,
      (subcategory) => {
        if (!subcategory.isDeleted) {
          throw new AppError("Subcategory is not deleted", 400);
        }

        // Restore this subcategory
        subcategory.isDeleted = false;
        subcategory.deletedAt = undefined;
        subcategory.isActive = true;
        subcategory.updatedAt = new Date();

        // Recursively restore all children
        if (subcategory.children && subcategory.children.length > 0) {
          recursiveRestoreSubcategories(subcategory.children);
        }
      }
    );

    if (!restored) {
      throw new AppError("Subcategory not found", 404);
    }

    await category.save();

    res.json({
      success: true,
      message: "Subcategory and all children restored successfully",
    });
  }
);

// Toggle subcategory status
export const toggleSubcategoryStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { path } = req.params;
    const categoryId = req.params.id;

    const category = await Category.findOne({
      _id: categoryId,
      isDeleted: false,
    });

    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const pathArray = path.split(",");
    let updated = false;

    updated = findAndUpdateSubcategory(
      category.subcategories,
      pathArray,
      (subcategory) => {
        if (subcategory.isDeleted) {
          throw new AppError(
            "Cannot change status of deleted subcategory",
            400
          );
        }
        subcategory.isActive = !subcategory.isActive;
        subcategory.updatedAt = new Date();
      }
    );

    if (!updated) {
      throw new AppError("Subcategory not found", 404);
    }

    await category.save();

    res.json({
      success: true,
      category,
      message: "Subcategory status toggled successfully",
    });
  }
);

// NEW: Get deletion statistics
export const getDeletionStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const categories = await Category.find({});

    let softDeletedCategories = 0;
    let hardDeletedCategories = 0;
    let softDeletedSubcategories = 0;

    // Count soft deleted main categories
    softDeletedCategories = categories.filter((cat) => cat.isDeleted).length;

    // Note: Hard deleted categories won't appear in the query above
    // You might want to keep a separate log or audit table for this

    // Count soft deleted subcategories recursively
    const countSoftDeletedSubcategories = (subcategories: any[]): number => {
      let count = 0;
      subcategories.forEach((sub) => {
        if (sub.isDeleted) count++;
        if (sub.children && sub.children.length > 0) {
          count += countSoftDeletedSubcategories(sub.children);
        }
      });
      return count;
    };

    categories.forEach((category) => {
      softDeletedSubcategories += countSoftDeletedSubcategories(
        category.subcategories || []
      );
    });

    res.json({
      success: true,
      stats: {
        softDeletedCategories,
        hardDeletedCategories, // This would need audit logging to track
        softDeletedSubcategories,
        activeCategories: categories.filter(
          (cat) => !cat.isDeleted && cat.isActive
        ).length,
        inactiveCategories: categories.filter(
          (cat) => !cat.isDeleted && !cat.isActive
        ).length,
        totalCategories: categories.length,
      },
    });
  }
);
