"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/routes/settings.routes.ts
const express_1 = require("express");
const settings_controller_1 = require("../controllers/settings.controller");
const auth_1 = require("../middleware/auth");
const store_settings_routes_1 = __importDefault(require("./store-settings.routes"));
const router = (0, express_1.Router)();
// Mount store settings routes under /store
router.use("/store", store_settings_routes_1.default);
// Product fields management routes (require auth)
router.use(auth_1.authenticate);
router.use((0, auth_1.authorizeRoles)("admin"));
router.get("/product-fields", settings_controller_1.getProductFields);
router.post("/product-fields/initialize", settings_controller_1.initializeDefaultFields);
router.put("/product-fields/:fieldId/status", settings_controller_1.updateFieldStatus);
// Field options management
router.get("/product-fields/:fieldId/options", settings_controller_1.getFieldOptions);
router.post("/product-fields/:fieldId/options", settings_controller_1.addFieldOption);
router.put("/product-fields/:fieldId/options/:optionId", settings_controller_1.updateFieldOption);
router.delete("/product-fields/:fieldId/options/:optionId", settings_controller_1.deleteFieldOption);
exports.default = router;
