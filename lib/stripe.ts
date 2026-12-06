import Stripe from "stripe";

const stripeMode = process.env.STRIPE_MODE || "sandbox";

const secretKey =
  stripeMode === "live"
    ? process.env.STRIPE_LIVE_SECRET_KEY
    : process.env.STRIPE_SECRET_KEY;

if (!secretKey) {
  throw new Error(
    `Missing Stripe secret key for ${stripeMode} mode.`
  );
}

if (stripeMode !== "live" && stripeMode !== "sandbox") {
  throw new Error("Invalid STRIPE_MODE. Use sandbox or live.");
}

export const stripe = new Stripe(secretKey);
