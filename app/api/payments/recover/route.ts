
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { submitReloadlyOrder } from "../../../../lib/reloadly";

export async function POST(request: NextRequest) {
  try {
    // Require a signed-in customer.
    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!accessToken) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid customer session." },
        { status: 401 }
      );
    }
    // Google Play reviewer demo account: block real recharges.
if (
  authData.user.email?.trim().toLowerCase() ===
  "demo@tapaiwens.com"
) {
  return NextResponse.json(
    {
      error: "Demo accounts cannot process real recharges.",
      demoAccount: true,
    },
    { status: 403 }
  );
}

    const body = await request.json();
    const sessionId = body.sessionId;

const stripeMode = process.env.STRIPE_MODE || "sandbox";
const reloadlyMode = process.env.RELOADLY_MODE || "sandbox";

const modesMatch =
  (stripeMode === "sandbox" && reloadlyMode === "sandbox") ||
  (stripeMode === "live" && reloadlyMode === "production");

if (!modesMatch) {
  return NextResponse.json(
    { error: "Stripe and Reloadly environments do not match." },
    { status: 503 }
  );
}

const expectedPrefix =
  stripeMode === "live" ? "cs_live_" : "cs_test_";

if (
  typeof sessionId !== "string" ||
  !sessionId.startsWith(expectedPrefix)
) {
  return NextResponse.json(
    { error: "Checkout Session does not match the configured environment." },
    { status: 400 }
  );
}


    // Retrieve the real payment directly from Stripe.
    const session = await stripe.checkout.sessions.retrieve(sessionId);
     if (
  session.livemode !== (stripeMode === "live") ||
  session.status !== "complete" ||
  session.payment_status !== "paid"
)
   
    {
      return NextResponse.json(
        { error: "Stripe has not confirmed this payment." },
        { status: 400 }
      );
    }

    // Find the saved order belonging to this customer.
    const { data: order, error: orderError } = await supabaseAdmin
      .from("payment_orders")
      .select("*")
      .eq("stripe_checkout_session_id", session.id)
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "The payment order could not be found." },
        { status: 404 }
      );
    }

    // Verify every important payment detail.
    const expectedAmount = Math.round(
  Number(order.customer_total) * 100
);
    const metadata = session.metadata;

    const paymentIsValid =
      (order.transaction_type === "airtime" ||
  order.transaction_type === "bundle") &&
      session.currency === "usd" &&
      session.amount_total === expectedAmount &&
      session.client_reference_id === order.id &&
      metadata?.orderId === order.id &&
      metadata?.userId === order.user_id &&
      metadata?.type === order.transaction_type &&
      metadata?.countryCode === order.country_code &&
      metadata?.phone === order.recipient_phone &&
      metadata?.operatorId === String(order.operator_id) &&
      Number(metadata?.amount) === Number(order.amount);
      Number(metadata?.serviceFee) === Number(order.service_fee) &&
Number(metadata?.customerTotal) === Number(order.customer_total)

    if (!paymentIsValid) {
      return NextResponse.json(
        { error: "Payment details do not match the saved order." },
        { status: 400 }
      );
    }

    // Generate a permanent reference before contacting Reloadly.
    const customIdentifier = `GR-${crypto.randomUUID()}`;

    // Atomically claim only a pending order with no existing reference.
    // This prevents webhook and recovery from both submitting it.
    const { data: claimedOrder, error: claimError } =
      await supabaseAdmin
        .from("payment_orders")
        .update({
          status: "processing",
          reloadly_custom_identifier: customIdentifier,
          payment_intent_id:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .eq("status", "pending")
        .is("reloadly_custom_identifier", null)
        .select("*")
        .maybeSingle();

    if (claimError) {
      console.error("Recovery claim failed:", claimError);

      return NextResponse.json(
        { error: "Could not claim the payment order." },
        { status: 500 }
      );
    }

    if (!claimedOrder) {
      const { data: latestOrder } = await supabaseAdmin
        .from("payment_orders")
        .select(
          "status, reloadly_transaction_id, reloadly_custom_identifier"
        )
        .eq("id", order.id)
        .maybeSingle();

      return NextResponse.json({
        success: false,
        message: "This order is not pending and was not submitted again.",
        status: latestOrder?.status ?? "unknown",
        reloadlyTransactionId:
          latestOrder?.reloadly_transaction_id ?? null,
        customIdentifier:
          latestOrder?.reloadly_custom_identifier ?? null,
      });
    }

    try {
      // Submit using the exact identifier already saved in Supabase.
      const result = await submitReloadlyOrder({
        type: claimedOrder.transaction_type,
        countryCode: claimedOrder.country_code,
        phone: claimedOrder.recipient_phone,
        amount: Number(claimedOrder.amount),
        operatorId: Number(claimedOrder.operator_id),
        customIdentifier: claimedOrder.reloadly_custom_identifier,
      });

      const transaction = result.transaction;

      if (!transaction?.transactionId) {
        throw new Error(
          "Reloadly response did not include a transaction ID. Reconciliation required."
        );
      }

      // Save the Reloadly transaction.
      const { error: transactionError } = await supabaseAdmin
        .from("transactions")
        .insert({
          user_id: claimedOrder.user_id,
          reloadly_transaction_id: transaction.transactionId,
          custom_identifier: result.customIdentifier,
          transaction_type: claimedOrder.transaction_type,
          country_code: claimedOrder.country_code,
          recipient_phone: claimedOrder.recipient_phone,
          operator_id: claimedOrder.operator_id,
          operator_name: result.operatorName,
          amount:
            transaction.requestedAmount ?? claimedOrder.amount,
          sender_currency_code:
            transaction.requestedAmountCurrencyCode || "USD",
          delivered_amount: transaction.deliveredAmount ?? null,
          delivered_currency_code:
            transaction.deliveredAmountCurrencyCode || null,
          bundle_description: result.bundleDescription,
          bundle_duration: result.bundleDuration,
          status: transaction.status || "PENDING",
          raw_response: transaction,
        });

      if (transactionError) {
        console.error("Transaction save failed:", transactionError);

        await supabaseAdmin
          .from("payment_orders")
          .update({
            status: "reconciliation_required",
            reloadly_transaction_id: transaction.transactionId,
            error_message:
              "Reloadly submitted the recharge, but saving the transaction failed. Manual reconciliation is required.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", claimedOrder.id);

        return NextResponse.json(
          {
            success: false,
            status: "reconciliation_required",
            message:
              "Reloadly may have processed the recharge. Do not submit it again.",
          },
          { status: 500 }
        );
      }

      const { error: completionError } = await supabaseAdmin
        .from("payment_orders")
        .update({
          status: "completed",
          reloadly_transaction_id: transaction.transactionId,
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", claimedOrder.id)
        .eq("status", "processing");

      if (completionError) {
        console.error("Order completion update failed:", completionError);

        await supabaseAdmin
          .from("payment_orders")
          .update({
            status: "reconciliation_required",
            error_message:
              "Recharge was saved, but payment order completion needs manual reconciliation.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", claimedOrder.id);

        return NextResponse.json(
          {
            success: false,
            status: "reconciliation_required",
            reloadlyTransactionId: transaction.transactionId,
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        status: "completed",
        message: "Payment verified and recharge submitted successfully.",
        reloadlyTransactionId: transaction.transactionId,
        customIdentifier: result.customIdentifier,
        operatorName: result.operatorName,
      });
    } catch (reloadlyError) {
      console.error(
        "Recovery submission requires reconciliation:",
        reloadlyError
      );

      await supabaseAdmin
        .from("payment_orders")
        .update({
          status: "reconciliation_required",
          error_message:
            reloadlyError instanceof Error
              ? reloadlyError.message
              : "Unknown error. Manual reconciliation required.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", claimedOrder.id)
        .eq("status", "processing");

      return NextResponse.json(
        {
          success: false,
          status: "reconciliation_required",
          customIdentifier: claimedOrder.reloadly_custom_identifier,
          message:
            "The submission outcome is uncertain. Do not submit this order again.",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Payment recovery error:", error);

    return NextResponse.json(
      { error: "Payment recovery failed." },
      { status: 500 }
    );
  }
}
