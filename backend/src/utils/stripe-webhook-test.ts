// backend/src/utils/stripe-webhook-test.ts
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
});

// Use this to test webhooks locally with Stripe CLI
export async function testWebhook() {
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
  } catch (error) {
    console.error("Webhook test error:", error);
  }
}
