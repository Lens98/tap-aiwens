
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";

export async function POST(request: NextRequest) {
  try {
    // Verify the signed-in customer.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const accessToken = authorization.substring(7);

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (userError || !user) {
      return NextResponse.json(
        { error: "Invalid customer session." },
        { status: 401 }
      );
    }
    // Google Play reviewer demo account: block saving payment cards.
if (user.email?.trim().toLowerCase() === "demo@tapaiwens.com") {
  return NextResponse.json(
    {
      error: "Demo accounts cannot save payment cards.",
      demoAccount: true,
    },
    { status: 403 }
  );
}

   // Find the customer's existing Stripe Customer.
const stripeMode = process.env.STRIPE_MODE || "sandbox";

if (stripeMode !== "sandbox" && stripeMode !== "live") {
  throw new Error("Invalid Stripe mode.");
}

const { data: profile, error: profileError } =
  await supabaseAdmin
    .from("stripe_customers")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .eq("stripe_mode", stripeMode)
    .maybeSingle();

if (profileError) {
  throw profileError;
}

let stripeCustomerId = profile?.stripe_customer_id;

if (!stripeCustomerId) {
  const customer = await stripe.customers.create({
    email: user.email || undefined,
    metadata: {
      supabaseUserId: user.id,
      stripeMode,
    },
  });

  const { error: saveError } = await supabaseAdmin
    .from("stripe_customers")
    .insert({
      user_id: user.id,
      stripe_mode: stripeMode,
      stripe_customer_id: customer.id,
    });

  if (saveError) {
    const { data: existingCustomer, error: retryError } =
      await supabaseAdmin
        .from("stripe_customers")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .eq("stripe_mode", stripeMode)
        .maybeSingle();

    if (retryError || !existingCustomer) {
      throw saveError;
    }

    await stripe.customers.del(customer.id);
    stripeCustomerId = existingCustomer.stripe_customer_id;
  } else {
    stripeCustomerId = customer.id;
  }
}
if (!stripeCustomerId) {
  throw new Error("Stripe Customer ID is missing.");
}

    // Initialize secure card setup for future off-session payments.
const setupIntent = await stripe.setupIntents.create({
  customer: stripeCustomerId,
  usage: "off_session",
  metadata: {
    supabase_user_id: user.id,
  },
});

    return NextResponse.json({
      success: true,
      clientSecret: setupIntent.client_secret,
    });
  } catch (error) {
    console.error("Stripe SetupIntent error:", error);

    return NextResponse.json(
      { error: "Unable to initialize secure card setup." },
      { status: 500 }
    );
  }
}
