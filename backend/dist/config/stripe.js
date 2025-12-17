"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStripe = void 0;
// backend/src/config/stripe.ts
const stripe_1 = __importDefault(require("stripe"));
let stripeInstance = null;
const getStripe = () => {
    if (!stripeInstance) {
        const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
        if (!stripeSecretKey) {
            throw new Error("STRIPE_SECRET_KEY is not defined in environment variables");
        }
        if (!stripeSecretKey.startsWith("sk_")) {
            throw new Error("Invalid STRIPE_SECRET_KEY format. It should start with 'sk_'");
        }
        stripeInstance = new stripe_1.default(stripeSecretKey, {
            apiVersion: "2023-10-16",
            typescript: true,
        });
        console.log("Stripe initialized successfully");
    }
    return stripeInstance;
};
exports.getStripe = getStripe;
