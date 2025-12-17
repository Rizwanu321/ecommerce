// backend/src/controllers/user.controller.ts
import { Response } from "express";
import User from "../models/User";
import { AuthRequest } from "../middleware/auth";
import { asyncHandler, AppError } from "../middleware/errorHandler";

export const getProfile = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user!._id).select("-password");

    res.json({
      success: true,
      user,
    });
  }
);

export const updateProfile = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { name, email, avatar } = req.body;

    const user = await User.findById(req.user!._id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.avatar = avatar || user.avatar;

    await user.save();

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
      },
    });
  }
);

export const updatePassword = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user!._id).select("+password");
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const isPasswordMatch = await user.comparePassword(currentPassword);
    if (!isPasswordMatch) {
      throw new AppError("Current password is incorrect", 400);
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: "Password updated successfully",
    });
  }
);

export const addAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user!._id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const {
      fullName,
      phone,
      street,
      city,
      state,
      country,
      zipCode,
      isDefault,
    } = req.body;

    // Validate required fields
    if (
      !fullName ||
      !phone ||
      !street ||
      !city ||
      !state ||
      !country ||
      !zipCode
    ) {
      throw new AppError("All address fields are required", 400);
    }

    if (isDefault) {
      // Remove default from other addresses
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.addresses.push({
      fullName,
      phone,
      street,
      city,
      state,
      country,
      zipCode,
      isDefault: isDefault || user.addresses.length === 0,
    });

    await user.save();

    res.json({
      success: true,
      addresses: user.addresses,
    });
  }
);

export const updateAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user!._id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const addressIndex = user.addresses.findIndex(
      (addr) => addr._id?.toString() === req.params.id
    );

    if (addressIndex === -1) {
      throw new AppError("Address not found", 404);
    }

    const {
      fullName,
      phone,
      street,
      city,
      state,
      country,
      zipCode,
      isDefault,
    } = req.body;

    if (isDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.addresses[addressIndex] = {
      ...user.addresses[addressIndex],
      fullName: fullName || user.addresses[addressIndex].fullName,
      phone: phone || user.addresses[addressIndex].phone,
      street: street || user.addresses[addressIndex].street,
      city: city || user.addresses[addressIndex].city,
      state: state || user.addresses[addressIndex].state,
      country: country || user.addresses[addressIndex].country,
      zipCode: zipCode || user.addresses[addressIndex].zipCode,
      isDefault:
        isDefault !== undefined
          ? isDefault
          : user.addresses[addressIndex].isDefault,
    };

    await user.save();

    res.json({
      success: true,
      addresses: user.addresses,
    });
  }
);

export const deleteAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user!._id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const wasDefault = user.addresses.find(
      (addr) => addr._id?.toString() === req.params.id
    )?.isDefault;

    user.addresses = user.addresses.filter(
      (addr) => addr._id?.toString() !== req.params.id
    );

    // Set first address as default if default was deleted
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    res.json({
      success: true,
      addresses: user.addresses,
    });
  }
);

export const setDefaultAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user!._id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const addressIndex = user.addresses.findIndex(
      (addr) => addr._id?.toString() === req.params.id
    );

    if (addressIndex === -1) {
      throw new AppError("Address not found", 404);
    }

    user.addresses.forEach((addr, index) => {
      addr.isDefault = index === addressIndex;
    });

    await user.save();

    res.json({
      success: true,
      addresses: user.addresses,
    });
  }
);
