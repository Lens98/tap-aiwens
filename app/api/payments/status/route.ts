import { NextRequest, NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate the customer.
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
  // Google Play reviewer demo account: block real payment status checks.
if (user.email?.trim().toLowerCase() === "demo@tapaiwens.com") {
  return NextResponse.json(
    {
      error: "Demo accounts do not have real payment transactions.",
      demoAccount: true,
    },
    { status: 403 }
  );
}
    // 2. Validate the Stripe Checkout session ID.
    const sessionId = request.nextUrl.searchParams.get("session_id");

    if (
      !sessionId ||
      !sessionId.startsWith("cs_") ||
      sessionId.length > 255
    ) {
      return NextResponse.json(
        { error: "Invalid payment session." },
        { status: 400 }
      );
    }

    // 3. Find an order belonging to this customer.
    const { data: order, error: orderError } = await supabaseAdmin
      .from("payment_orders")
      .select("*")
      .eq("stripe_checkout_session_id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (orderError) {
      console.error("Payment status order lookup failed:", orderError);

      return NextResponse.json(
        { error: "Unable to retrieve payment information." },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        { error: "Payment order not found." },
        { status: 404 }
      );
    }

    // 4. Verify the actual Stripe payment.
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    const stripeMode = process.env.STRIPE_MODE || "sandbox";

    if (
      (stripeMode !== "sandbox" && stripeMode !== "live") ||
      session.livemode !== (stripeMode === "live") ||
      session.status !== "complete" ||
      session.payment_status !== "paid" ||
      session.client_reference_id !== order.id ||
      session.metadata?.orderId !== order.id ||
      session.metadata?.userId !== user.id
    ) {
      return NextResponse.json(
        { error: "Payment could not be verified." },
        { status: 403 }
      );
    }

    // 5. Retrieve the saved Reloadly transaction.
    // Use the transaction ID first, then the custom identifier
    // in case the order update did not save the transaction ID.
    let transaction: any = null;
    let transactionError: any = null;

    if (order.reloadly_transaction_id) {
      const result = await supabaseAdmin
        .from("transactions")
        .select(`
          reloadly_transaction_id,
          custom_identifier,
          transaction_type,
          country_code,
          recipient_phone,
          operator_name,
          amount,
          sender_currency_code,
          delivered_amount,
          delivered_currency_code,
          bundle_description,
          bundle_duration,
          status,
          giftcard_product_name,
          giftcard_brand,
          giftcard_recipient_email,
          giftcard_face_value,
          giftcard_currency_code
        `)
        .eq("reloadly_transaction_id", order.reloadly_transaction_id)
        .eq("user_id", user.id)
        .maybeSingle();

      transaction = result.data;
      transactionError = result.error;
    } else if (order.reloadly_custom_identifier) {
      const result = await supabaseAdmin
        .from("transactions")
        .select(`
          reloadly_transaction_id,
          custom_identifier,
          transaction_type,
          country_code,
          recipient_phone,
          operator_name,
          amount,
          sender_currency_code,
          delivered_amount,
          delivered_currency_code,
          bundle_description,
          bundle_duration,
          status,
          giftcard_product_name,
          giftcard_brand,
          giftcard_recipient_email,
          giftcard_face_value,
          giftcard_currency_code
        `)
        .eq("custom_identifier", order.reloadly_custom_identifier)
        .eq("user_id", user.id)
        .maybeSingle();

      transaction = result.data;
      transactionError = result.error;
    }

    if (transactionError) {
      console.error("Reloadly transaction lookup failed:", transactionError);

      return NextResponse.json(
        { error: "Unable to retrieve transaction information." },
        { status: 500 }
      );
    }

    // 6. Return payment and delivery information separately.
    return NextResponse.json({
      success: true,

      payment: {
        status: "PAID",
        amountPaid: session.amount_total
          ? session.amount_total / 100
          : Number(order.amount),
        currency: (session.currency || order.currency || "usd").toUpperCase(),
      },

      order: {
        id: order.id,
        status: order.status,
        type: order.transaction_type,
        countryCode: order.country_code,
        recipientPhone: order.recipient_phone,
        operatorName: order.operator_name,
        bundleDescription: order.bundle_description,
        bundleDuration: order.bundle_duration,
        giftcardProductName: order.giftcard_product_name,
        giftcardBrand: order.giftcard_brand,
        giftcardRecipientEmail: order.giftcard_recipient_email,
        giftcardFaceValue: order.giftcard_face_value,
        giftcardCurrencyCode: order.giftcard_currency_code,
      },

      transaction: transaction
        ? {
            id: transaction.reloadly_transaction_id,
            status: transaction.status,
            amount: transaction.amount,
            senderCurrency: transaction.sender_currency_code,
            deliveredAmount: transaction.delivered_amount,
            deliveredCurrency: transaction.delivered_currency_code,
            countryCode: transaction.country_code,
            recipientPhone: transaction.recipient_phone,
            operatorName: transaction.operator_name,
            bundleDescription: transaction.bundle_description,
            bundleDuration: transaction.bundle_duration,
            giftcardProductName: transaction.giftcard_product_name,
            giftcardBrand: transaction.giftcard_brand,
            giftcardRecipientEmail: transaction.giftcard_recipient_email,
            giftcardFaceValue: transaction.giftcard_face_value,
            giftcardCurrencyCode: transaction.giftcard_currency_code,
          }
        : null,
    });
  } catch (error) {
    console.error("Payment status API error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve payment status." },
      { status: 500 }
    );
  }
}
