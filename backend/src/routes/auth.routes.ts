// backend/routes/auth.routes.ts
import express from "express";
import {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
  refreshToken,
} from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh", refreshToken);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.get("/me", authenticate, getMe);

export default router;
