
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";

async function getAuthenticatedCustomer(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const accessToken = authorization.substring(7);

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !user) return null;
  const isDemoAccount =
  user.email?.trim().toLowerCase() === "demo@tapaiwens.com";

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

return {
  user,
  stripeCustomerId: profile?.stripe_customer_id || null,
  isDemoAccount,
};
}

// Retrieve saved cards.
export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedCustomer(request);

    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.isDemoAccount) {
  return NextResponse.json(
    {
      error: "Demo accounts cannot manage payment cards.",
      demoAccount: true,
    },
    { status: 403 }
  );
}

    if (!auth.stripeCustomerId) {
      return NextResponse.json({
        success: true,
        cards: [],
        defaultPaymentMethodId: null,
      });
    }

    const [paymentMethods, customer] = await Promise.all([
      stripe.paymentMethods.list({
        customer: auth.stripeCustomerId,
        type: "card",
        limit: 100,
      }),
      stripe.customers.retrieve(auth.stripeCustomerId),
    ]);

    let defaultPaymentMethodId: string | null = null;

    if (!customer.deleted) {
      const defaultMethod =
        customer.invoice_settings.default_payment_method;

      defaultPaymentMethodId =
        typeof defaultMethod === "string"
          ? defaultMethod
          : defaultMethod?.id || null;
    }

    const cards = paymentMethods.data.map((method) => ({
      id: method.id,
      brand: method.card?.brand || "card",
      last4: method.card?.last4 || "----",
      expMonth: method.card?.exp_month || null,
      expYear: method.card?.exp_year || null,
      isDefault: method.id === defaultPaymentMethodId,
    }));

    return NextResponse.json(
      {
        success: true,
        cards,
        defaultPaymentMethodId,
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Saved cards retrieval error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve saved cards." },
      { status: 500 }
    );
  }
}

// Set default card.
export async function PATCH(request: NextRequest) {
  try {
    const auth = await getAuthenticatedCustomer(request);

    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.isDemoAccount) {
  return NextResponse.json(
    {
      error: "Demo accounts cannot manage payment cards.",
      demoAccount: true,
    },
    { status: 403 }
  );
}

    if (!auth.stripeCustomerId) {
      return NextResponse.json(
        { error: "Payment profile not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const paymentMethodId = body.paymentMethodId;

    if (
      typeof paymentMethodId !== "string" ||
      !paymentMethodId.startsWith("pm_")
    ) {
      return NextResponse.json(
        { error: "Invalid payment method." },
        { status: 400 }
      );
    }

    const method = await stripe.paymentMethods.retrieve(paymentMethodId);

    const attachedCustomer =
      typeof method.customer === "string"
        ? method.customer
        : method.customer?.id;

    if (attachedCustomer !== auth.stripeCustomerId) {
      return NextResponse.json(
        { error: "This card does not belong to your account." },
        { status: 403 }
      );
    }

    await stripe.customers.update(auth.stripeCustomerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Default card updated.",
    });
  } catch (error) {
    console.error("Default card update error:", error);

    return NextResponse.json(
      { error: "Unable to update default card." },
      { status: 500 }
    );
  }
}

// Remove saved card.
export async function DELETE(request: NextRequest) {
  try {
    const auth = await getAuthenticatedCustomer(request);

    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.isDemoAccount) {
  return NextResponse.json(
    {
      error: "Demo accounts cannot manage payment cards.",
      demoAccount: true,
    },
    { status: 403 }
  );
}

    if (!auth.stripeCustomerId) {
      return NextResponse.json(
        { error: "Payment profile not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const paymentMethodId = body.paymentMethodId;

    if (
      typeof paymentMethodId !== "string" ||
      !paymentMethodId.startsWith("pm_")
    ) {
      return NextResponse.json(
        { error: "Invalid payment method." },
        { status: 400 }
      );
    }

    const customerId = auth.stripeCustomerId;

    const method = await stripe.paymentMethods.retrieve(paymentMethodId);

    const attachedCustomer =
      typeof method.customer === "string"
        ? method.customer
        : method.customer?.id;

    if (attachedCustomer !== customerId) {
      return NextResponse.json(
        { error: "This card does not belong to your account." },
        { status: 403 }
      );
    }

const customer = await stripe.customers.retrieve(customerId);

if (!customer.deleted) {
  const defaultMethod =
    customer.invoice_settings.default_payment_method;

  const defaultMethodId =
    typeof defaultMethod === "string"
      ? defaultMethod
      : defaultMethod?.id || null;

  if (defaultMethodId === paymentMethodId) {
    await stripe.customers.update(customerId, {
      invoice_settings: {
        default_payment_method: "",
      },
    });
  }
}

await stripe.paymentMethods.detach(paymentMethodId);

    return NextResponse.json({
      success: true,
      message: "Card removed successfully.",
    });
  } catch (error) {
    console.error("Card removal error:", error);

    return NextResponse.json(
      { error: "Unable to remove saved card." },
      { status: 500 }
    );
  }
}
