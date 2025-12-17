"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.resetPassword = exports.forgotPassword = exports.logout = exports.refreshToken = exports.register = exports.login = void 0;
const crypto_1 = __importDefault(require("crypto"));
const User_1 = __importDefault(require("../models/User"));
const errorHandler_1 = require("../middleware/errorHandler");
const sendEmail_1 = require("../utils/sendEmail");
const tokenUtils_1 = require("../utils/tokenUtils");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
exports.login = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res
            .status(400)
            .json({ message: "Please provide email and password" });
    }
    const user = await User_1.default.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ message: "Invalid email or password" });
    }
    const { accessToken, refreshToken } = (0, tokenUtils_1.generateTokens)(user);
    (0, tokenUtils_1.setTokenCookies)(res, accessToken, refreshToken);
    res.json({
        success: true,
        token: accessToken, // Add this for frontend compatibility
        user: {
            _id: user._id, // Change from 'id' to '_id' for consistency
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
        },
    });
});
exports.register = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { name, email, password } = req.body;
    const existingUser = await User_1.default.findOne({ email });
    if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
    }
    const user = await User_1.default.create({
        name,
        email,
        password,
    });
    const { accessToken, refreshToken } = (0, tokenUtils_1.generateTokens)(user);
    (0, tokenUtils_1.setTokenCookies)(res, accessToken, refreshToken);
    res.status(201).json({
        success: true,
        token: accessToken, // Add this for frontend compatibility
        user: {
            _id: user._id, // Change from 'id' to '_id'
            name: user.name,
            email: user.email,
            role: user.role,
        },
    });
});
// Add a refresh token endpoint
exports.refreshToken = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { refreshToken } = req.cookies;
    if (!refreshToken) {
        return res.status(401).json({ message: "No refresh token provided" });
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const user = await User_1.default.findById(decoded.id);
        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }
        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = (0, tokenUtils_1.generateTokens)(user);
        (0, tokenUtils_1.setTokenCookies)(res, newAccessToken, newRefreshToken);
        res.json({
            success: true,
            token: newAccessToken,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar,
            },
        });
    }
    catch (error) {
        return res.status(401).json({ message: "Invalid refresh token" });
    }
});
exports.logout = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.cookie("accessToken", "none", {
        expires: new Date(Date.now()),
        httpOnly: true,
    });
    res.cookie("refreshToken", "none", {
        expires: new Date(Date.now()),
        httpOnly: true,
    });
    res.json({
        success: true,
        message: "Logged out successfully",
    });
});
exports.forgotPassword = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_1.default.findOne({ email: req.body.email });
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    // Generate reset token
    const resetToken = crypto_1.default.randomBytes(20).toString("hex");
    user.resetPasswordToken = crypto_1.default
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");
    user.resetPasswordExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();
    // Send reset email
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    await (0, sendEmail_1.sendEmail)({
        email: user.email,
        subject: "Password Reset Request",
        template: "resetPassword",
        data: { name: user.name, resetUrl },
    });
    res.json({
        success: true,
        message: "Password reset email sent",
    });
});
exports.resetPassword = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const resetPasswordToken = crypto_1.default
        .createHash("sha256")
        .update(req.params.token)
        .digest("hex");
    const user = await User_1.default.findOne({
        resetPasswordToken,
        resetPasswordExpire: { $gt: Date.now() },
    });
    if (!user) {
        return res
            .status(400)
            .json({ message: "Invalid or expired reset token" });
    }
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    res.json({
        success: true,
        message: "Password reset successful",
    });
});
exports.getMe = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_1.default.findById(req.user._id).select("-password");
    if (!user) {
        throw new errorHandler_1.AppError("User not found", 404);
    }
    res.json({
        success: true,
        user,
    });
});
