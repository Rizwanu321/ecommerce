"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkStockAvailability = exports.updateCartItem = exports.clearCart = exports.moveToCart = exports.saveForLater = exports.removeFromCart = exports.addToCart = exports.getCart = void 0;
const Cart_1 = __importDefault(require("../models/Cart"));
const Product_1 = __importDefault(require("../models/Product"));
const errorHandler_1 = require("../middleware/errorHandler");
const stock_service_1 = require("../services/stock.service");
const variantStock_service_1 = require("../services/variantStock.service");
const stockStrategy_service_1 = require("../services/stockStrategy.service");
// Helper function to get field value from product
const getProductFieldValue = (product, fieldKey) => {
    const field = product.customFields?.find((f) => f.fieldKey === fieldKey);
    return field?.value;
};
// Helper function to normalize variant data (convert Map to Object)
const normalizeVariant = (variant) => {
    if (!variant)
        return undefined;
    return {
        variantId: variant.variantId,
        attributes: variant.attributes instanceof Map
            ? Object.fromEntries(variant.attributes)
            : variant.attributes || {},
        sku: variant.sku,
        price: variant.price,
        comparePrice: variant.comparePrice,
    };
};
// Helper to get or create session cart ID
const getCartSessionId = (req) => {
    let sessionId = req.cookies.cartSessionId;
    if (!sessionId) {
        sessionId = `guest_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`;
    }
    return sessionId;
};
const setCartSessionCookie = (res, sessionId) => {
    res.cookie("cartSessionId", sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });
};
exports.getCart = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    let cart;
    const sessionId = getCartSessionId(req);
    if (req.user) {
        cart = await Cart_1.default.findOne({ user: req.user._id })
            .populate("items.product")
            .populate("savedForLater.product");
    }
    else {
        cart = await Cart_1.default.findOne({ sessionId, user: null })
            .populate("items.product")
            .populate("savedForLater.product");
        setCartSessionCookie(res, sessionId);
    }
    if (!cart) {
        return res.json({
            success: true,
            cart: { items: [], savedForLater: [] },
        });
    }
    const { isEnabled } = await stock_service_1.StockService.isStockManagementActive();
    // Transform items with current stock info (variant-aware)
    const transformedItems = await Promise.all(cart.items.map(async (item) => {
        const product = item.product;
        if (!product) {
            return null;
        }
        let stockInfo = null;
        let effectivePrice = getProductFieldValue(product, "price");
        let effectiveComparePrice = getProductFieldValue(product, "comparePrice");
        // Get product stock info to check if stock management is enabled
        const stockInfoData = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(product._id.toString());
        if (isEnabled && stock_service_1.StockService.productHasStockField(product)) {
            if (stockInfoData.isVariantProduct && item.variant) {
                const itemVariant = item.variant; // Store for type narrowing
                // Convert Map to plain object if needed
                const attributes = itemVariant.attributes instanceof Map
                    ? Object.fromEntries(itemVariant.attributes)
                    : itemVariant.attributes;
                // Find the specific variant for price and stock
                const variant = product.variants?.find((v) => v.variantId === itemVariant.variantId);
                if (!variant) {
                    console.error(`Variant not found for variantId: ${itemVariant.variantId}`, {
                        productId: product._id,
                        requestedVariantId: itemVariant.variantId,
                        availableVariants: product.variants?.map((v) => v.variantId),
                    });
                }
                // ✅ Get variant's actual stock directly
                const variantStock = variant?.stock || 0;
                // Validate variant-specific stock
                const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), item.quantity, attributes);
                if (variant) {
                    effectivePrice = variant.price || effectivePrice;
                    effectiveComparePrice = variant.comparePrice || effectiveComparePrice;
                }
                stockInfo = {
                    hasStock: true, // ✅ Stock management IS enabled
                    totalStock: variantStock, // ✅ Variant's actual stock
                    availableStock: variantStock, // ✅ Same as totalStock for variants
                    isValid: validation.isValid,
                    message: validation.message,
                    canPurchase: validation.canPurchase && variantStock >= item.quantity, // ✅ Double check
                    isVariantBased: true,
                };
            }
            else {
                // Regular product stock validation
                const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), item.quantity);
                stockInfo = {
                    hasStock: true, // ✅ Stock field is enabled
                    totalStock: validation.availableStock,
                    isValid: validation.isValid,
                    message: validation.message,
                    canPurchase: validation.canPurchase,
                    isVariantBased: true,
                };
            }
        }
        else {
            // Stock management not enabled or product doesn't have stock field
            stockInfo = {
                hasStock: false, // ✅ Stock management not enabled
                totalStock: null,
                isValid: true,
                message: "Stock management not enabled for this product",
                canPurchase: true,
                isVariantBased: stockInfoData.isVariantProduct,
            };
        }
        return {
            _id: item._id,
            quantity: item.quantity,
            variant: normalizeVariant(item.variant),
            product: {
                _id: product._id,
                category: product.category,
                name: getProductFieldValue(product, "name"),
                price: effectivePrice,
                comparePrice: effectiveComparePrice,
                images: getProductFieldValue(product, "images") || [],
                stock: getProductFieldValue(product, "stock"),
                hasVariants: product.hasVariants,
            },
            effectivePrice,
            effectiveComparePrice,
            stockInfo,
        };
    }));
    // Transform savedForLater with stock info too
    const transformedSavedItems = await Promise.all(cart.savedForLater.map(async (item) => {
        const product = item.product;
        if (!product)
            return null;
        let savedStockInfo = null;
        const stockInfoData = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(product._id.toString());
        if (isEnabled && stock_service_1.StockService.productHasStockField(product)) {
            if (stockInfoData.isVariantProduct && item.variant) {
                const attributes = item.variant.attributes instanceof Map
                    ? Object.fromEntries(item.variant.attributes)
                    : item.variant.attributes;
                // ✅ Find the specific variant to get its stock directly
                const variant = product.variants?.find((v) => v.variantId === item.variant?.variantId);
                const variantStock = variant?.stock || 0;
                const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), item.quantity, attributes);
                savedStockInfo = {
                    hasStock: true,
                    totalStock: variantStock, // ✅ Variant's actual stock
                    availableStock: variantStock, // ✅ Same as totalStock for variants
                    isValid: validation.isValid,
                    message: validation.message,
                    canPurchase: validation.canPurchase && variantStock >= item.quantity, // ✅ Enforce stock limit
                    isVariantBased: true,
                };
            }
            else {
                const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), item.quantity);
                savedStockInfo = {
                    hasStock: true,
                    totalStock: validation.availableStock,
                    isValid: validation.isValid,
                    message: validation.message,
                    canPurchase: validation.canPurchase,
                    isVariantBased: false,
                };
            }
        }
        else {
            savedStockInfo = {
                hasStock: false,
                totalStock: null,
                isValid: true,
                message: "Stock management not enabled for this product",
                canPurchase: true,
                isVariantBased: stockInfoData.isVariantProduct,
            };
        }
        return {
            _id: item._id,
            quantity: item.quantity,
            variant: normalizeVariant(item.variant),
            product: {
                _id: product._id,
                category: product.category,
                name: getProductFieldValue(product, "name"),
                price: getProductFieldValue(product, "price"),
                comparePrice: getProductFieldValue(product, "comparePrice"),
                images: getProductFieldValue(product, "images") || [],
                stock: getProductFieldValue(product, "stock"),
                hasVariants: product.hasVariants,
            },
            stockInfo: savedStockInfo,
        };
    }));
    const transformedCart = {
        _id: cart._id,
        user: cart.user,
        sessionId: cart.sessionId,
        items: transformedItems.filter((item) => item !== null),
        savedForLater: transformedSavedItems.filter((item) => item !== null),
        createdAt: cart.createdAt,
        updatedAt: cart.updatedAt,
    };
    res.json({
        success: true,
        cart: transformedCart,
    });
});
// backend/src/controllers/cart.controller.ts
exports.addToCart = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { productId, quantity, variant } = req.body;
    const sessionId = getCartSessionId(req);
    const product = await Product_1.default.findById(productId);
    if (!product || !product.isActive) {
        throw new errorHandler_1.AppError("Product not found or inactive", 404);
    }
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(productId);
    if (stockInfo.isVariantProduct) {
        if (!variant || !variant.attributes) {
            throw new errorHandler_1.AppError("Product variant must be selected", 400);
        }
        // Find variant by attributes (ignore variantId from frontend)
        const productVariant = stockStrategy_service_1.StockStrategyService.findVariantByAttributes(product, variant.attributes);
        if (!productVariant) {
            throw new errorHandler_1.AppError("Selected variant not found", 404);
        }
        if (!productVariant.isActive) {
            throw new errorHandler_1.AppError("Selected variant is currently unavailable", 400);
        }
        // Validate stock
        const validation = await stock_service_1.StockService.validateStockAvailability(productId, quantity, variant.attributes);
        if (!validation.canPurchase) {
            throw new errorHandler_1.AppError(validation.message || "Cannot add to cart", 400);
        }
        // ✅ Set the correct variantId from the found variant
        // This ensures the stored variant data has the correct ID
        variant.variantId = productVariant.variantId;
        variant.sku = variant.sku || productVariant.sku;
        variant.price = variant.price || productVariant.price;
        variant.comparePrice =
            variant.comparePrice || productVariant.comparePrice;
    }
    else {
        // Regular product validation
        const validation = await stock_service_1.StockService.validateStockAvailability(productId, quantity);
        if (!validation.canPurchase) {
            throw new errorHandler_1.AppError(validation.message || "Cannot add to cart", 400);
        }
    }
    // Rest of the cart logic...
    let cart;
    if (req.user) {
        cart = await Cart_1.default.findOne({ user: req.user._id });
    }
    else {
        cart = await Cart_1.default.findOne({ sessionId, user: null });
        setCartSessionCookie(res, sessionId);
    }
    if (!cart) {
        const cartData = {
            items: [
                {
                    product: productId,
                    quantity,
                    variant: variant || undefined,
                },
            ],
            savedForLater: [],
        };
        if (req.user) {
            cartData.user = req.user._id;
        }
        else {
            cartData.sessionId = sessionId;
        }
        cart = await Cart_1.default.create(cartData);
    }
    else {
        // Find existing item by matching attributes
        const itemIndex = cart.items.findIndex((item) => {
            if (item.product.toString() !== productId)
                return false;
            if (stockInfo.isVariantProduct && variant) {
                if (!item.variant || !item.variant.attributes)
                    return false;
                const itemAttrs = item.variant.attributes;
                const requestAttrs = variant.attributes;
                return Object.keys(requestAttrs).every((key) => itemAttrs[key] === requestAttrs[key]);
            }
            return true;
        });
        if (itemIndex > -1) {
            const newQuantity = cart.items[itemIndex].quantity + quantity;
            const variantAttributes = stockInfo.isVariantProduct
                ? variant?.attributes
                : undefined;
            const validation = await stock_service_1.StockService.validateStockAvailability(productId, newQuantity, variantAttributes);
            if (!validation.canPurchase) {
                throw new errorHandler_1.AppError(validation.message || "Cannot add more items", 400);
            }
            cart.items[itemIndex].quantity = newQuantity;
        }
        else {
            cart.items.push({
                product: productId,
                quantity,
                variant: variant || undefined,
            });
        }
        await cart.save();
    }
    await cart.populate("items.product");
    const transformedCart = await transformCartWithStock(cart);
    res.json({
        success: true,
        cart: transformedCart,
        message: "Added to cart successfully",
    });
});
// Updated helper function to transform cart with proper stock info
async function transformCartWithStock(cart) {
    const transformedItems = await Promise.all(cart.items.map(async (item) => {
        const product = item.product;
        if (!product)
            return null;
        const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(product._id.toString());
        let itemStockInfo = null;
        let effectivePrice = getProductFieldValue(product, "price");
        if (stockInfo.isVariantProduct && item.variant) {
            // Convert Map to plain object if needed
            const attributes = item.variant.attributes instanceof Map
                ? Object.fromEntries(item.variant.attributes)
                : item.variant.attributes;
            // ✅ Find the specific variant to get its stock directly
            const variant = product.variants?.find((v) => v.variantId === item.variant.variantId);
            const variantStock = variant?.stock || 0;
            // Validate variant-specific stock
            const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), item.quantity, attributes);
            if (variant) {
                effectivePrice = variant.price || effectivePrice;
            }
            itemStockInfo = {
                hasStock: true, // ✅ Stock management is enabled for this product
                totalStock: variantStock, // ✅ Variant's actual stock
                availableStock: variantStock, // ✅ Same as totalStock for variants
                isValid: validation.isValid,
                message: validation.message,
                canPurchase: validation.canPurchase && variantStock >= item.quantity, // ✅ Enforce stock check
                isVariantBased: true,
            };
        }
        else {
            // Regular product stock
            const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), item.quantity);
            itemStockInfo = {
                hasStock: true, // ✅ Stock management is enabled for this product
                totalStock: validation.availableStock,
                isValid: validation.isValid,
                message: validation.message,
                canPurchase: validation.canPurchase,
                isVariantBased: false,
            };
        }
        return {
            _id: item._id,
            quantity: item.quantity,
            variant: normalizeVariant(item.variant),
            product: {
                _id: product._id,
                category: product.category,
                name: getProductFieldValue(product, "name"),
                price: effectivePrice,
                comparePrice: getProductFieldValue(product, "comparePrice"),
                images: getProductFieldValue(product, "images") || [],
                hasVariants: product.hasVariants,
            },
            stockInfo: itemStockInfo,
        };
    }));
    return {
        _id: cart._id,
        user: cart.user,
        sessionId: cart.sessionId,
        items: transformedItems.filter((item) => item !== null),
        savedForLater: cart.savedForLater,
        createdAt: cart.createdAt,
        updatedAt: cart.updatedAt,
    };
}
// Helper function to transform cart with variant info
async function transformCartWithVariants(cart) {
    const transformedItems = await Promise.all(cart.items.map(async (item) => {
        const product = item.product;
        if (!product)
            return null;
        let stockInfo = null;
        let effectivePrice = getProductFieldValue(product, "price");
        if (product.hasVariants && item.variant) {
            // Get variant-specific stock and price
            // Convert Map to plain object if needed
            const attributes = item.variant.attributes instanceof Map
                ? Object.fromEntries(item.variant.attributes)
                : item.variant.attributes;
            const { stock, variant } = await variantStock_service_1.VariantStockService.getVariantStock(product._id.toString(), attributes);
            if (variant) {
                effectivePrice = variant.price || effectivePrice;
                // ✅ Get variant's actual stock value
                const variantStock = variant.stock || 0;
                stockInfo = {
                    hasStock: true,
                    totalStock: variantStock, // ✅ Direct from variant
                    availableStock: variantStock, // ✅ Same as totalStock for variants
                    isValid: variantStock >= item.quantity,
                    message: variantStock < item.quantity ? `Only ${variantStock} available for this variant` : undefined,
                    canPurchase: variantStock >= item.quantity, // ✅ Strict check
                    isVariantBased: true,
                };
            }
        }
        else if (!product.hasVariants) {
            // Regular product stock
            const { isEnabled } = await stock_service_1.StockService.isStockManagementActive();
            if (isEnabled && stock_service_1.StockService.productHasStockField(product)) {
                const stock = await stock_service_1.StockService.getAvailableStock(product._id.toString());
                const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), item.quantity);
                stockInfo = {
                    hasStock: true,
                    totalStock: stock.totalStock,
                    isValid: validation.isValid,
                    message: validation.message,
                    canPurchase: validation.canPurchase,
                    isVariantBased: false,
                };
            }
            else {
                // Stock management not enabled
                stockInfo = {
                    hasStock: false,
                    totalStock: null,
                    isValid: true,
                    message: "Stock management not enabled for this product",
                    canPurchase: true,
                    isVariantBased: false,
                };
            }
        }
        return {
            _id: item._id,
            quantity: item.quantity,
            variant: normalizeVariant(item.variant),
            product: {
                _id: product._id,
                category: product.category,
                name: getProductFieldValue(product, "name"),
                price: effectivePrice,
                comparePrice: getProductFieldValue(product, "comparePrice"),
                images: getProductFieldValue(product, "images") || [],
                hasVariants: product.hasVariants,
            },
            stockInfo,
        };
    }));
    return {
        _id: cart._id,
        user: cart.user,
        sessionId: cart.sessionId,
        items: transformedItems.filter((item) => item !== null),
        savedForLater: cart.savedForLater, // Transform similarly if needed
        createdAt: cart.createdAt,
        updatedAt: cart.updatedAt,
    };
}
// Add the missing removeFromCart function
exports.removeFromCart = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { itemId } = req.params;
    const sessionId = getCartSessionId(req);
    let cart;
    if (req.user) {
        cart = await Cart_1.default.findOne({ user: req.user._id });
    }
    else {
        cart = await Cart_1.default.findOne({ sessionId, user: null });
        setCartSessionCookie(res, sessionId);
    }
    if (!cart) {
        throw new errorHandler_1.AppError("Cart not found", 404);
    }
    cart.items = cart.items.filter((item) => item._id.toString() !== itemId);
    await cart.save();
    await cart.populate("items.product");
    // ✅ Use transformCartWithStock to include stock info
    const transformedCart = await transformCartWithStock(cart);
    res.json({
        success: true,
        cart: transformedCart,
    });
});
// Add the missing saveForLater function
exports.saveForLater = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { itemId } = req.params;
    const cart = await Cart_1.default.findOne({ user: req.user._id });
    if (!cart) {
        throw new errorHandler_1.AppError("Cart not found", 404);
    }
    const itemIndex = cart.items.findIndex((item) => item._id.toString() === itemId);
    if (itemIndex === -1) {
        throw new errorHandler_1.AppError("Item not found in cart", 404);
    }
    const item = cart.items[itemIndex];
    cart.savedForLater.push(item);
    cart.items.splice(itemIndex, 1);
    await cart.save();
    await cart.populate(["items.product", "savedForLater.product"]);
    // ✅ Use transformCartWithStock to include stock info
    const transformedCart = await transformCartWithStock(cart);
    res.json({
        success: true,
        cart: transformedCart,
    });
});
// Add the missing moveToCart function
exports.moveToCart = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { itemId } = req.params;
    const cart = await Cart_1.default.findOne({ user: req.user._id });
    if (!cart) {
        throw new errorHandler_1.AppError("Cart not found", 404);
    }
    const itemIndex = cart.savedForLater.findIndex((item) => item._id.toString() === itemId);
    if (itemIndex === -1) {
        throw new errorHandler_1.AppError("Item not found in saved for later", 404);
    }
    const item = cart.savedForLater[itemIndex];
    // Validate stock before moving to cart (variant-aware)
    const product = await Product_1.default.findById(item.product);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    const { isEnabled } = await stock_service_1.StockService.isStockManagementActive();
    if (isEnabled && stock_service_1.StockService.productHasStockField(product)) {
        // Convert Map to plain object if needed
        const attributes = item.variant?.attributes instanceof Map
            ? Object.fromEntries(item.variant.attributes)
            : item.variant?.attributes;
        const validation = await stock_service_1.StockService.validateStockAvailability(item.product.toString(), item.quantity, attributes);
        if (!validation.canPurchase) {
            throw new errorHandler_1.AppError(validation.message || "Cannot move item to cart", 400);
        }
    }
    cart.items.push(item);
    cart.savedForLater.splice(itemIndex, 1);
    await cart.save();
    await cart.populate(["items.product", "savedForLater.product"]);
    // ✅ Use transformCartWithStock to include stock info
    const transformedCart = await transformCartWithStock(cart);
    res.json({
        success: true,
        cart: transformedCart,
    });
});
// Add the missing clearCart function
exports.clearCart = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const sessionId = getCartSessionId(req);
    let cart;
    if (req.user) {
        cart = await Cart_1.default.findOne({ user: req.user._id });
    }
    else {
        cart = await Cart_1.default.findOne({ sessionId, user: null });
    }
    if (cart) {
        cart.items = [];
        cart.savedForLater = [];
        await cart.save();
    }
    res.json({
        success: true,
        message: "Cart cleared successfully",
    });
});
// Update the transformCart helper to handle savedForLater
function transformCart(cart) {
    return {
        _id: cart._id,
        user: cart.user,
        sessionId: cart.sessionId,
        items: cart.items.map((item) => {
            const product = item.product;
            return {
                _id: item._id,
                quantity: item.quantity,
                variant: normalizeVariant(item.variant),
                product: product
                    ? {
                        _id: product._id,
                        category: product.category,
                        name: getProductFieldValue(product, "name"),
                        price: getProductFieldValue(product, "price"),
                        images: getProductFieldValue(product, "images"),
                        stock: getProductFieldValue(product, "stock"),
                        comparePrice: getProductFieldValue(product, "comparePrice"),
                    }
                    : null,
            };
        }),
        savedForLater: cart.savedForLater?.map((item) => {
            const product = item.product;
            return {
                _id: item._id,
                quantity: item.quantity,
                variant: normalizeVariant(item.variant),
                product: product
                    ? {
                        _id: product._id,
                        category: product.category,
                        name: getProductFieldValue(product, "name"),
                        price: getProductFieldValue(product, "price"),
                        images: getProductFieldValue(product, "images"),
                        stock: getProductFieldValue(product, "stock"),
                        comparePrice: getProductFieldValue(product, "comparePrice"),
                    }
                    : null,
            };
        }) || [],
        createdAt: cart.createdAt,
        updatedAt: cart.updatedAt,
    };
}
exports.updateCartItem = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { quantity } = req.body;
    const { itemId } = req.params;
    const sessionId = getCartSessionId(req);
    if (quantity < 1) {
        throw new errorHandler_1.AppError("Quantity must be at least 1", 400);
    }
    let cart;
    if (req.user) {
        cart = await Cart_1.default.findOne({ user: req.user._id });
    }
    else {
        cart = await Cart_1.default.findOne({ sessionId, user: null });
        setCartSessionCookie(res, sessionId);
    }
    if (!cart) {
        throw new errorHandler_1.AppError("Cart not found", 404);
    }
    const itemIndex = cart.items.findIndex((item) => item._id?.toString() === itemId);
    if (itemIndex === -1) {
        throw new errorHandler_1.AppError("Item not found in cart", 404);
    }
    const product = await Product_1.default.findById(cart.items[itemIndex].product);
    if (!product) {
        throw new errorHandler_1.AppError("Product not found", 404);
    }
    const cartItem = cart.items[itemIndex];
    // Validate stock (variant-aware)
    const { isEnabled } = await stock_service_1.StockService.isStockManagementActive();
    if (isEnabled && stock_service_1.StockService.productHasStockField(product)) {
        // Convert Map to plain object if needed
        const attributes = cartItem.variant?.attributes instanceof Map
            ? Object.fromEntries(cartItem.variant.attributes)
            : cartItem.variant?.attributes;
        const validation = await stock_service_1.StockService.validateStockAvailability(product._id.toString(), quantity, attributes);
        if (!validation.canPurchase) {
            return res.status(400).json({
                success: false,
                message: validation.message || "Cannot update quantity",
                availableStock: validation.availableStock,
            });
        }
    }
    cart.items[itemIndex].quantity = quantity;
    await cart.save();
    await cart.populate("items.product");
    // ✅ Use transformCartWithStock to include stock info
    const transformedCart = await transformCartWithStock(cart);
    res.json({
        success: true,
        cart: transformedCart,
    });
});
exports.checkStockAvailability = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { productId, quantity, variantAttributes } = req.body;
    if (!productId) {
        throw new errorHandler_1.AppError("Product ID is required", 400);
    }
    // ✅ Enhanced to support variant stock checking
    const validation = await stock_service_1.StockService.validateStockAvailability(productId, quantity || 1, variantAttributes // Pass variant attributes if provided
    );
    // Get product to check if it's a variant product
    const product = await Product_1.default.findById(productId);
    const stockInfo = await stockStrategy_service_1.StockStrategyService.getProductStockInfo(productId);
    res.json({
        success: true,
        isValid: validation.isValid,
        canPurchase: validation.canPurchase,
        message: validation.message,
        availableStock: validation.availableStock,
        totalStock: validation.availableStock,
        stockManagementEnabled: validation.stockManagementEnabled,
        productHasStock: validation.productHasStock,
        hasStock: validation.productHasStock, // ✅ Add hasStock flag for frontend
        isVariantBased: stockInfo.isVariantProduct,
        variantInfo: variantAttributes ? {
            attributes: variantAttributes,
            stock: validation.availableStock,
        } : null,
    });
});
