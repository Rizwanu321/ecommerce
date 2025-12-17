// backend/src/config/stripe.ts
import Stripe from "stripe";

let stripeInstance: Stripe | null = null;

export const getStripe = (): Stripe => {
  if (!stripeInstance) {
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

    if (!stripeSecretKey) {
      throw new Error(
        "STRIPE_SECRET_KEY is not defined in environment variables"
      );
    }

    if (!stripeSecretKey.startsWith("sk_")) {
      throw new Error(
        "Invalid STRIPE_SECRET_KEY format. It should start with 'sk_'"
      );
    }

    stripeInstance = new Stripe(stripeSecretKey, {
      apiVersion: "2023-10-16",
      typescript: true,
    });

    console.log("Stripe initialized successfully");
  }

  return stripeInstance;
};
