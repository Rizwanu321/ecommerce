"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderValidation = exports.userRegistrationValidation = exports.productValidation = exports.validateRequest = void 0;
const express_validator_1 = require("express-validator");
const validateRequest = (req, res, next) => {
    const errors = (0, express_validator_1.validationResult)(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};
exports.validateRequest = validateRequest;
exports.productValidation = [
    (0, express_validator_1.body)('name').notEmpty().withMessage('Product name is required'),
    (0, express_validator_1.body)('description').notEmpty().withMessage('Description is required'),
    (0, express_validator_1.body)('price').isNumeric().withMessage('Price must be a number'),
    (0, express_validator_1.body)('category').notEmpty().withMessage('Category is required'),
    (0, express_validator_1.body)('stock').isInt({ min: 0 }).withMessage('Stock must be a positive integer'),
];
exports.userRegistrationValidation = [
    (0, express_validator_1.body)('name').notEmpty().withMessage('Name is required'),
    (0, express_validator_1.body)('email').isEmail().withMessage('Valid email is required'),
    (0, express_validator_1.body)('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];
exports.orderValidation = [
    (0, express_validator_1.body)('orderItems').isArray({ min: 1 }).withMessage('Order must have at least one item'),
    (0, express_validator_1.body)('shippingAddress.street').notEmpty().withMessage('Street address is required'),
    (0, express_validator_1.body)('shippingAddress.city').notEmpty().withMessage('City is required'),
    (0, express_validator_1.body)('shippingAddress.state').notEmpty().withMessage('State is required'),
    (0, express_validator_1.body)('shippingAddress.country').notEmpty().withMessage('Country is required'),
    (0, express_validator_1.body)('shippingAddress.zipCode').notEmpty().withMessage('ZIP code is required'),
    (0, express_validator_1.body)('shippingAddress.phone').notEmpty().withMessage('Phone number is required'),
];
