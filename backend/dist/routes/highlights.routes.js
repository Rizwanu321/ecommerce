"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/routes/highlights.routes.ts
const express_1 = __importDefault(require("express"));
const highlights_controller_1 = require("../controllers/highlights.controller");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Public routes
router.get("/category/:categoryId", highlights_controller_1.getCategoryHighlights);
// Admin routes
router.get("/", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.getAllCategoryHighlights);
router.post("/", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.upsertCategoryHighlights);
router.post("/:categoryId/keys", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.addHighlightKey);
router.put("/:categoryId/keys/:keyId", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.updateHighlightKey);
router.delete("/:categoryId/keys/:keyId", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.deleteHighlightKey);
router.post("/:categoryId/keys/:keyId/options", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.addHighlightOption);
router.put("/:categoryId/keys/:keyId/options/:optionId", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.updateHighlightOption);
router.delete("/:categoryId/keys/:keyId/options/:optionId", auth_1.authenticate, (0, auth_1.authorizeRoles)("admin"), highlights_controller_1.deleteHighlightOption);
exports.default = router;
