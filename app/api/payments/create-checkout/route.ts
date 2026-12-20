import { getGiftCardProduct } from "../../../../lib/reloadly-giftcards";
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";

const SANDBOX_URL = "https://topups-sandbox.reloadly.com";
const PRODUCTION_URL = "https://topups.reloadly.com";
const AUTH_URL = "https://auth.reloadly.com/oauth/token";
async function getOrCreateStripeCustomer(
  user: { id: string; email?: string | null },
  stripeMode: "sandbox" | "live"
): Promise<string> {
  // Check whether this user already has a Stripe Customer.
  const { data: existing, error: lookupError } = await supabaseAdmin
    .from("stripe_customers")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .eq("stripe_mode", stripeMode)
    .maybeSingle();

  if (lookupError) {
    throw lookupError;
  }

  if (existing) {
    return existing.stripe_customer_id;
  }

  // Create a Stripe Customer if one does not exist.
  const customer = await stripe.customers.create({
    email: user.email || undefined,
    metadata: {
      supabaseUserId: user.id,
      stripeMode,
    },
  });

  // Save the connection in Supabase.
  const { error: insertError } = await supabaseAdmin
    .from("stripe_customers")
    .insert({
      user_id: user.id,
      stripe_mode: stripeMode,
      stripe_customer_id: customer.id,
    });

  if (insertError) {
    // Another request may have created the customer at the same time.
    const { data: winner, error: retryError } = await supabaseAdmin
      .from("stripe_customers")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .eq("stripe_mode", stripeMode)
      .maybeSingle();

    if (retryError || !winner) {
      throw insertError;
    }

    await stripe.customers.del(customer.id);
    return winner.stripe_customer_id;
  }

  return customer.id;
}

function getBundleDescription(
  operator: any,
  amount: number
): string | null {
  const amounts: number[] = operator.fixedAmounts || [];
  const descriptions = operator.fixedAmountsDescriptions;

  if (
    descriptions &&
    typeof descriptions === "object" &&
    !Array.isArray(descriptions)
  ) {
    const key = Object.keys(descriptions).find(
      (value) => Number(value) === amount
    );

    if (key) {
      const entry = descriptions[key];

      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object") {
        return entry.description || entry.name || null;
      }
    }
  }

  if (Array.isArray(descriptions)) {
    const index = amounts.findIndex(
      (value) => Number(value) === amount
    );

    if (index >= 0) {
      const entry = descriptions[index];

      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object") {
        return entry.description || entry.name || entry.label || null;
      }
    }
  }

  return null;
}
async function createGiftCardCheckout(
  request: NextRequest,
  user: any,
  body: any,
  stripeCustomerId: string,
  onSessionCreated: (sessionId: string) => void
)
{
  const productId = Number(body.productId);
  const faceValue = Number(body.faceValue);

  const recipientEmail =
    typeof body.recipientEmail === "string" &&
    body.recipientEmail.trim()
      ? body.recipientEmail.trim().toLowerCase()
      : user.email;

  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !Number.isFinite(faceValue) ||
    faceValue <= 0 ||
    faceValue > 100 ||
    typeof recipientEmail !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)
  ) {
    return NextResponse.json(
      { error: "Invalid gift card information." },
      { status: 400 }
    );
  }

  // Retrieve the official product information from Reloadly.
  const product: any = await getGiftCardProduct(productId);

  if (
    !product ||
    product.status !== "ACTIVE" ||
    product.senderCurrencyCode !== "USD" ||
    product.recipientCurrencyCode !== "USD"
  ) {
    return NextResponse.json(
      { error: "This gift card is unavailable for USD checkout." },
      { status: 400 }
    );
  }

  // Verify the selected denomination.
  if (product.denominationType === "FIXED") {
    const fixedAmounts: number[] =
      product.fixedRecipientDenominations || [];

    if (
      !fixedAmounts.some(
        (value: number) => Number(value) === faceValue
      )
    ) {
      return NextResponse.json(
        { error: "This gift card denomination is unavailable." },
        { status: 400 }
      );
    }
  } else if (product.denominationType === "RANGE") {
    const minimum = Number(product.minRecipientDenomination);
    const maximum = Number(product.maxRecipientDenomination);

    if (
      !Number.isFinite(minimum) ||
      !Number.isFinite(maximum) ||
      faceValue < minimum ||
      faceValue > maximum
    ) {
      return NextResponse.json(
        { error: "The selected gift card amount is outside the allowed range." },
        { status: 400 }
      );
    }
  } else {
    return NextResponse.json(
      { error: "Unable to verify this gift card denomination." },
      { status: 400 }
    );
  }

  // Calculate the estimated supplier cost using Reloadly's listed fees.
  const senderFee = Number(product.senderFee || 0);
  const senderFeePercentage = Number(
    product.senderFeePercentage || 0
  );

  if (
    !Number.isFinite(senderFee) ||
    !Number.isFinite(senderFeePercentage) ||
    senderFee < 0 ||
    senderFeePercentage < 0
  ) {
    throw new Error("Invalid Reloadly gift card fee information.");
  }

  const supplierCost =
    faceValue +
    senderFee +
    (faceValue * senderFeePercentage) / 100;

  // Initial Tap Aiwens markup: 5%.
  const customerPrice = Number(
    (supplierCost * 1.05).toFixed(2)
  );

  if (!Number.isFinite(customerPrice) || customerPrice <= 0) {
    throw new Error("Unable to calculate the gift card price.");
  }

  const orderId = crypto.randomUUID();

  const productName =
    product.productName || "Digital Gift Card";

  const brandName =
    product.brand?.brandName || productName;

const countryCode = String(
  product.country?.isoName || ""
).trim().toUpperCase();

if (!/^[A-Z]{2}$/.test(countryCode)) {
  return NextResponse.json(
    { error: "This gift card has an invalid country configuration." },
    { status: 400 }
  );
}

  // Create Stripe Checkout.
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer: stripeCustomerId,
saved_payment_method_options: {
  payment_method_save: "enabled",
  payment_method_remove: "enabled",
},

    client_reference_id: orderId,

    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: productName,
            description: `$${faceValue.toFixed(2)} gift card`,
          },
          unit_amount: Math.round(customerPrice * 100),
        },
        quantity: 1,
      },
    ],

  metadata: {
  orderId,
  userId: user.id,
  type: "giftcard",
  giftcardProductId: productId.toString(),
  giftcardProductName: productName,
  giftcardBrand: brandName,
  giftcardRecipientEmail: recipientEmail,
  giftcardFaceValue: faceValue.toFixed(2),
  giftcardCurrencyCode: "USD",
  amount: customerPrice.toFixed(2),
},

   success_url: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,

    cancel_url:
      `${request.nextUrl.origin}/checkout?payment=cancelled`,
  });
onSessionCreated(session.id);

  if (!session.url) {
    await stripe.checkout.sessions.expire(session.id);
    throw new Error("Stripe did not return a checkout URL.");
  }

  // Save the pending order before returning the payment link.
  const { error: databaseError } = await supabaseAdmin
    .from("payment_orders")
    .insert({
      id: orderId,
      user_id: user.id,
      stripe_checkout_session_id: session.id,
      payment_intent_id:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : null,
      status: "pending",
      transaction_type: "giftcard",
      country_code: countryCode,
      recipient_phone: null,
      operator_id: null,
      operator_name: null,
      amount: customerPrice,
service_fee: 0,
customer_total: customerPrice,
currency: "usd",
      giftcard_product_id: productId,
      giftcard_product_name: productName,
      giftcard_brand: brandName,
      giftcard_recipient_email: recipientEmail,
      giftcard_face_value: faceValue,
      giftcard_currency_code: "USD",
    });

  if (databaseError) {
    console.error("Gift card order save failed:", databaseError);

    await stripe.checkout.sessions.expire(session.id);

    return NextResponse.json(
      { error: "Could not save the gift card order. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    checkoutUrl: session.url,
    sessionId: session.id,
    orderId,
  });
}

function getBundleDuration(
  description: string | null
): string | null {
  if (!description) return null;

  const match =
    description.match(
      /valid(?:ity)?\s*(?:for)?\s*([0-9]+\s*(?:hours?|days?|weeks?|months?))/i
    ) ||
    description.match(
      /([0-9]+\s*(?:days?|weeks?|months?))\b/i
    );

  return match ? match[1] : null;
}

export async function POST(request: NextRequest) {
  let createdSessionId: string | null = null;

  try {
    const origin = request.nextUrl.origin;
    const stripeMode = process.env.STRIPE_MODE || "sandbox";
const reloadlyMode = process.env.RELOADLY_MODE || "sandbox";

if (
  (stripeMode !== "sandbox" && stripeMode !== "live") ||
  (reloadlyMode !== "sandbox" && reloadlyMode !== "production")
) {
  return NextResponse.json(
    { error: "Invalid payment environment configuration." },
    { status: 500 }
  );
}

const environmentsMatch =
  (stripeMode === "sandbox" && reloadlyMode === "sandbox") ||
  (stripeMode === "live" && reloadlyMode === "production");

if (!environmentsMatch) {
  return NextResponse.json(
    { error: "Stripe and Reloadly environments do not match." },
    { status: 503 }
  );
}

const reloadlyApiUrl =
  reloadlyMode === "production" ? PRODUCTION_URL : SANDBOX_URL;

const clientId =
  reloadlyMode === "production"
    ? process.env.RELOADLY_PRODUCTION_CLIENT_ID
    : process.env.RELOADLY_CLIENT_ID;

const clientSecret =
  reloadlyMode === "production"
    ? process.env.RELOADLY_PRODUCTION_CLIENT_SECRET
    : process.env.RELOADLY_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  throw new Error("Reloadly credentials are missing.");
}

    // Verify the customer.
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
    // Google Play reviewer demo account: block real payments.
if (user.email?.trim().toLowerCase() === "demo@tapaiwens.com") {
  return NextResponse.json(
    {
      error: "Demo accounts cannot make real payments.",
      demoAccount: true,
    },
    { status: 403 }
  );
}
   const stripeCustomerId = await getOrCreateStripeCustomer(
  user,
  stripeMode as "sandbox" | "live"
);
    // Validate the basic order information.
    const body = await request.json();

if (body.type === "giftcard") {
  return await createGiftCardCheckout(
  request,
  user,
  body,
  stripeCustomerId,
  (sessionId) => {
    createdSessionId = sessionId;
  }
);
}

const {
  type,
  countryCode,
  phone,
  amount,
  operatorId,
} = body;

    const numericAmount = Number(amount);
    const numericOperatorId = Number(operatorId);

    if (
      (type !== "airtime" && type !== "bundle") ||
      typeof countryCode !== "string" ||
      !/^[A-Z]{2}$/.test(countryCode) ||
      typeof phone !== "string" ||
      !/^\+?[0-9]{7,15}$/.test(phone) ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > 500 ||
      !Number.isInteger(numericOperatorId) ||
      numericOperatorId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid payment information." },
        { status: 400 }
      );
    }

    const authResponse = await fetch(AUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
        audience: reloadlyApiUrl,
      }),
      cache: "no-store",
    });

    const authData = await authResponse.json();

    if (!authResponse.ok || !authData.access_token) {
      throw new Error("Reloadly authentication failed.");
    }

    const reloadlyToken = authData.access_token;

    // Retrieve authoritative operator information.
    const operatorResponse = await fetch(
      `${reloadlyApiUrl}/operators/${numericOperatorId}`,
      {
        headers: {
          Authorization: `Bearer ${reloadlyToken}`,
          Accept: "application/com.reloadly.topups-v1+json",
        },
        cache: "no-store",
      }
    );

    const operatorData = await operatorResponse.json();

    if (!operatorResponse.ok) {
      return NextResponse.json(
        { error: "Unable to verify the selected operator." },
        { status: 400 }
      );
    }

    if (operatorData.country?.isoName !== countryCode) {
      return NextResponse.json(
        { error: "The operator does not belong to this country." },
        { status: 400 }
      );
    }

    // This checkout currently charges in USD.
    if (operatorData.senderCurrencyCode !== "USD") {
      return NextResponse.json(
        { error: "This operator cannot currently be charged in USD." },
        { status: 400 }
      );
    }

    let bundleDescription: string | null = null;
    let bundleDuration: string | null = null;

    // Validate the requested service and price.
    if (type === "bundle") {
      if (operatorData.bundle !== true) {
        return NextResponse.json(
          { error: "This operator does not support data bundles." },
          { status: 400 }
        );
      }

      const fixedAmounts: number[] =
        operatorData.fixedAmounts || [];

      const validPackage = fixedAmounts.some(
        (value) => Number(value) === numericAmount
      );

      if (!validPackage) {
        return NextResponse.json(
          { error: "The selected data package is unavailable." },
          { status: 400 }
        );
      }

      bundleDescription = getBundleDescription(
        operatorData,
        numericAmount
      );

      bundleDuration = getBundleDuration(bundleDescription);
    } else {
      const denominationType = operatorData.denominationType;

      if (denominationType === "RANGE") {
        const minimum = Number(operatorData.minAmount);
        const maximum = Number(operatorData.maxAmount);

        if (
          !Number.isFinite(minimum) ||
          !Number.isFinite(maximum) ||
          numericAmount < minimum ||
          numericAmount > maximum
        ) {
          return NextResponse.json(
            { error: "The recharge amount is outside the allowed range." },
            { status: 400 }
          );
        }
      } else if (denominationType === "FIXED") {
        const fixedAmounts: number[] =
          operatorData.fixedAmounts || [];

        if (
          !fixedAmounts.some(
            (value) => Number(value) === numericAmount
          )
        ) {
          return NextResponse.json(
            { error: "This recharge amount is unavailable." },
            { status: 400 }
          );
        }
      } else {
        return NextResponse.json(
          { error: "Unable to verify this operator's recharge amounts." },
          { status: 400 }
        );
      }
    }

    const verifiedOperatorName =
      operatorData.name || "Mobile operator";

    const normalizedPhone = phone.replace(/\D/g, "");

   // Generate the order ID before creating the Stripe session.
const orderId = crypto.randomUUID();

// Calculate the service fee: 5%, with a $0.99 minimum.
const serviceFeeCents = Math.max(
  99,
  Math.round(numericAmount * 5)
);

const serviceFee = serviceFeeCents / 100;

const customerTotal = numericAmount + serviceFee;

    // Create Stripe Checkout using verified information.
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer: stripeCustomerId,
saved_payment_method_options: {
  payment_method_save: "enabled",
  payment_method_remove: "enabled",
},

      client_reference_id: orderId,

      line_items: [
  {
    price_data: {
      currency: "usd",
      product_data: {
        name:
          type === "bundle"
            ? `${verifiedOperatorName} Data Bundle`
            : `${verifiedOperatorName} Airtime Recharge`,
        description:
          type === "bundle"
            ? bundleDescription || "Mobile data bundle"
            : `Recharge for ${normalizedPhone}`,
      },
      unit_amount: Math.round(numericAmount * 100),
    },
    quantity: 1,
  },
  {
    price_data: {
      currency: "usd",
      product_data: {
        name: "GlobalRecharge Service Fee",
        description: "5% service fee (minimum $0.99)",
      },
      unit_amount: serviceFeeCents,
    },
    quantity: 1,
  },
],

      metadata: {
  orderId,
  userId: user.id,
  type,
  countryCode,
  phone: normalizedPhone,
  amount: numericAmount.toFixed(2),
  operatorId: numericOperatorId.toString(),
  operatorName: verifiedOperatorName,
  bundleDescription: bundleDescription || "",
  bundleDuration: bundleDuration || "",
  serviceFee: serviceFee.toFixed(2),
  customerTotal: customerTotal.toFixed(2),
},
     success_url: `${request.nextUrl.origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${request.nextUrl.origin}/checkout?payment=cancelled`,
    });

    createdSessionId = session.id;

    if (!session.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    // Save the pending order in Supabase.
    const { error: databaseError } = await supabaseAdmin
      .from("payment_orders")
      .insert({
        id: orderId,
        user_id: user.id,
        stripe_checkout_session_id: session.id,
        payment_intent_id:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
        status: "pending",
        transaction_type: type,
        country_code: countryCode,
        recipient_phone: normalizedPhone,
        operator_id: numericOperatorId,
        operator_name: verifiedOperatorName,
        amount: numericAmount,
service_fee: serviceFee,
customer_total: customerTotal,
currency: "usd",
bundle_description: bundleDescription,
bundle_duration: bundleDuration,
      });

    if (databaseError) {
      console.error("Payment order save failed:", databaseError);

      // Prevent payment if the pending order could not be saved.
      await stripe.checkout.sessions.expire(session.id);

      return NextResponse.json(
        { error: "Could not save the order. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      checkoutUrl: session.url,
      sessionId: session.id,
      orderId,
    });
  } catch (error) {
    console.error("Stripe checkout creation error:", error);

    if (createdSessionId) {
      try {
        await stripe.checkout.sessions.expire(createdSessionId);
      } catch (expireError) {
        console.error("Could not expire Stripe session:", expireError);
      }
    }

    return NextResponse.json(
      { error: "Unable to create payment session." },
      { status: 500 }
    );
  }
}
