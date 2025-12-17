"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuth = exports.authorizeRoles = exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
const authenticate = async (req, res, next) => {
    try {
        // Support both cookie-based auth and Authorization header
        let token = req.cookies.accessToken || req.cookies["auth-token"];
        // If no cookie, check Authorization header
        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader?.startsWith("Bearer ")) {
                token = authHeader.split(" ")[1];
            }
        }
        if (!token) {
            return res
                .status(401)
                .json({ message: "Please login to access this resource" });
        }
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        const user = await User_1.default.findById(decoded.id);
        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }
        req.user = user;
        next();
    }
    catch (error) {
        // Check if token expired
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            return res
                .status(401)
                .json({ message: "Token expired", code: "TOKEN_EXPIRED" });
        }
        return res.status(401).json({ message: "Invalid token" });
    }
};
exports.authenticate = authenticate;
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Role: ${req.user?.role} is not allowed to access this resource`,
            });
        }
        next();
    };
};
exports.authorizeRoles = authorizeRoles;
const optionalAuth = async (req, res, next) => {
    try {
        // Check for token in multiple places
        let token = req.cookies.accessToken || req.cookies["auth-token"] || req.cookies.token;
        // If no cookie, check Authorization header
        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader?.startsWith("Bearer ")) {
                token = authHeader.split(" ")[1];
            }
        }
        if (token) {
            const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            const user = await User_1.default.findById(decoded.id).select("-password");
            // Simply check if user exists (removed isActive check)
            if (user) {
                req.user = user;
            }
        }
        // Continue even if no user is found
        next();
    }
    catch (error) {
        // Continue even if token is invalid
        next();
    }
};
exports.optionalAuth = optionalAuth;
