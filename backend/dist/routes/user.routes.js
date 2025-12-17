"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate); // All routes require authentication
router.get('/profile', user_controller_1.getProfile);
router.put('/profile', user_controller_1.updateProfile);
router.put('/password', user_controller_1.updatePassword);
router.post('/addresses', user_controller_1.addAddress);
router.put('/addresses/:id', user_controller_1.updateAddress);
router.delete('/addresses/:id', user_controller_1.deleteAddress);
router.put('/addresses/:id/default', user_controller_1.setDefaultAddress);
exports.default = router;
