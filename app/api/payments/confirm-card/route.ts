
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

    const body = await request.json();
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

    // Retrieve the customer's Stripe profile.
    const { data: profile, error: profileError } =
      await supabaseAdmin
        .from("stripe_customer_profiles")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (profileError) throw profileError;

    if (!profile?.stripe_customer_id) {
      return NextResponse.json(
        { error: "Payment profile not found." },
        { status: 404 }
      );
    }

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
      setupCustomer !== profile.stripe_customer_id ||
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

    if (attachedCustomer !== profile.stripe_customer_id) {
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

    // Save only safe card details, never the full card number or CVV.
    const { error: saveError } = await supabaseAdmin
      .from("customer_payment_methods")
      .upsert(
        {
          user_id: user.id,
          stripe_customer_id: profile.stripe_customer_id,
          stripe_payment_method_id: paymentMethodId,
          card_brand: card.brand,
          card_last4: card.last4,
          card_exp_month: card.exp_month,
          card_exp_year: card.exp_year,
        },
        { onConflict: "stripe_payment_method_id" }
      );

    if (saveError) throw saveError;

    // Set the first saved card as the default payment method.
    const customer = await stripe.customers.retrieve(
      profile.stripe_customer_id
    );

    if (
      !customer.deleted &&
      !customer.invoice_settings.default_payment_method
    ) {
      await stripe.customers.update(
        profile.stripe_customer_id,
        {
          invoice_settings: {
            default_payment_method: paymentMethodId,
          },
        }
      );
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
