
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";

export async function POST(request: NextRequest) {
  try {
    // Verify customer authentication.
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
  // Google Play reviewer demo account: block card confirmation.
if (user.email?.trim().toLowerCase() === "demo@tapaiwens.com") {
  return NextResponse.json(
    {
      error: "Demo accounts cannot save payment cards.",
      demoAccount: true,
    },
    { status: 403 }
  );
}
    const body = await request.json();

if (body.saveConsent !== true) {
  return NextResponse.json(
    { error: "You must agree to save your card." },
    { status: 400 }
  );
}

const setupIntentId = body.setupIntentId;
    if (
      typeof setupIntentId !== "string" ||
      !setupIntentId.startsWith("seti_")
    ) {
      return NextResponse.json(
        { error: "Invalid card setup reference." },
        { status: 400 }
      );
    }

   // Retrieve the customer's Stripe Customer.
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

if (profileError) throw profileError;

if (!profile?.stripe_customer_id) {
  return NextResponse.json(
    { error: "Payment profile not found." },
    { status: 404 }
  );
}

const stripeCustomerId = profile.stripe_customer_id;

    // Verify the SetupIntent directly with Stripe.
    const setupIntent = await stripe.setupIntents.retrieve(
      setupIntentId
    );

    const setupCustomer =
      typeof setupIntent.customer === "string"
        ? setupIntent.customer
        : setupIntent.customer?.id;

    if (
      setupIntent.status !== "succeeded" ||
      setupCustomer !== stripeCustomerId ||
      setupIntent.metadata?.supabase_user_id !== user.id
    ) {
      return NextResponse.json(
        { error: "Card setup could not be verified." },
        { status: 400 }
      );
    }

    const paymentMethodId =
      typeof setupIntent.payment_method === "string"
        ? setupIntent.payment_method
        : setupIntent.payment_method?.id;

    if (!paymentMethodId) {
      return NextResponse.json(
        { error: "No payment method was returned by Stripe." },
        { status: 400 }
      );
    }

    const paymentMethod =
      await stripe.paymentMethods.retrieve(paymentMethodId);

    const attachedCustomer =
      typeof paymentMethod.customer === "string"
        ? paymentMethod.customer
        : paymentMethod.customer?.id;

    if (attachedCustomer !== stripeCustomerId) {
      return NextResponse.json(
        { error: "The card is not attached to your account." },
        { status: 403 }
      );
    }

    const card = paymentMethod.card;

    if (!card) {
      return NextResponse.json(
        { error: "Invalid card information." },
        { status: 400 }
      );
    }
    // Allow this saved card to appear in future Checkout sessions.
await stripe.paymentMethods.update(paymentMethodId, {
  allow_redisplay: "always",
});

    // Set the first saved card as the default payment method.
const customer = await stripe.customers.retrieve(stripeCustomerId);

if (!customer.deleted) {
  const defaultMethod =
    customer.invoice_settings.default_payment_method;

  if (!defaultMethod) {
    await stripe.customers.update(stripeCustomerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });
  }
}

    return NextResponse.json({
      success: true,
      message: "Your card was saved successfully.",
      card: {
        id: paymentMethodId,
        brand: card.brand,
        last4: card.last4,
        expMonth: card.exp_month,
        expYear: card.exp_year,
      },
    });
  } catch (error) {
    console.error("Card confirmation error:", error);

    return NextResponse.json(
      { error: "Unable to save your payment method." },
      { status: 500 }
    );
  }
}
