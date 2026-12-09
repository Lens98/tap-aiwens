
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

    // Find the customer's existing Stripe profile.
    const { data: profile, error: profileError } =
      await supabaseAdmin
        .from("stripe_customer_profiles")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    let stripeCustomerId = profile?.stripe_customer_id;

    // Create a Stripe customer if one does not exist.
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create(
        {
          email: user.email,
          name:
            typeof user.user_metadata?.full_name === "string"
              ? user.user_metadata.full_name
              : undefined,
          metadata: {
            supabase_user_id: user.id,
          },
        },
        {
          idempotencyKey: `tap-aiwens-customer-${user.id}`,
        }
      );

      stripeCustomerId = customer.id;

      const { error: saveError } = await supabaseAdmin
        .from("stripe_customer_profiles")
        .upsert(
          {
            user_id: user.id,
            stripe_customer_id: stripeCustomerId,
          },
          { onConflict: "user_id" }
        );

      if (saveError) {
        throw saveError;
      }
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
