"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.testWebhook = testWebhook;
// backend/src/utils/stripe-webhook-test.ts
const stripe_1 = __importDefault(require("stripe"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2023-10-16",
});
// Use this to test webhooks locally with Stripe CLI
async function testWebhook() {
    console.log("Testing webhook configuration...");
    try {
        // List webhook endpoints
        const webhookEndpoints = await stripe.webhookEndpoints.list();
        console.log("Webhook endpoints:", webhookEndpoints.data);
        // You can also create a test payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: 1000, // $10.00
            currency: "usd",
            metadata: {
                orderId: "test_order_123",
                userId: "test_user_123",
            },
        });
        console.log("Test payment intent created:", paymentIntent.id);
    }
    catch (error) {
        console.error("Webhook test error:", error);
    }
}
