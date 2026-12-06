
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { submitReloadlyOrder } from "../../../../lib/reloadly";

async function recordWebhookEvent(event: Stripe.Event) {
  const { error } = await supabaseAdmin
    .from("stripe_webhook_events")
    .insert({
      stripe_event_id: event.id,
      event_type: event.type,
    });

  if (error && error.code !== "23505") {
    throw error;
  }
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing Stripe signature." },
      { status: 400 }
    );
  }

  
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

const webhookSecret =
  stripeMode === "live"
    ? process.env.STRIPE_LIVE_WEBHOOK_SECRET
    : process.env.STRIPE_WEBHOOK_SECRET;

if (!webhookSecret) {
  console.error("Stripe webhook signing secret is missing.");

  return NextResponse.json(
    { error: "Webhook configuration is incomplete." },
    { status: 500 }
  );
}


  try {
    
const body = await request.text();

const event = stripe.webhooks.constructEvent(
  body,
  signature,
  webhookSecret
) as Stripe.Event & { livemode: boolean };

if (event.livemode !== (stripeMode === "live")) {
  return NextResponse.json(
    { error: "Stripe event environment mismatch." },
    { status: 400 }
  );
}


    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.payment_status !== "paid") {
        await recordWebhookEvent(event);
        return NextResponse.json({ received: true });
      }

      const { data: order, error: orderError } =
        await supabaseAdmin
          .from("payment_orders")
          .select("*")
          .eq("stripe_checkout_session_id", session.id)
          .maybeSingle();

      if (orderError) {
        console.error("Payment order lookup failed:", orderError);

        return NextResponse.json(
          { error: "Could not verify the payment order." },
          { status: 500 }
        );
      }

      if (!order) {
        console.error("No payment order found for:", session.id);

        return NextResponse.json(
          { error: "Payment order not found." },
          { status: 500 }
        );
      }

      const expectedAmount = Math.round(
        Number(order.amount) * 100
      );

      const metadata = session.metadata;

      const paymentIsValid =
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

      if (!paymentIsValid) {
        console.error(
          "Stripe payment information does not match the saved order:",
          session.id
        );

        return NextResponse.json(
          { error: "Payment verification failed." },
          { status: 400 }
        );
      }

      // Generate the Reloadly reference before claiming the order.
      const customIdentifier = `GR-${crypto.randomUUID()}`;

      // Atomically claim the order AND save its Reloadly reference.
      // Only one webhook delivery can change pending to processing.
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
        console.error("Could not claim payment order:", claimError);

        return NextResponse.json(
          { error: "Could not process payment order." },
          { status: 500 }
        );
      }

      if (!claimedOrder) {
        console.log(
          "Payment order already processing or completed:",
          order.id
        );

        await recordWebhookEvent(event);

        return NextResponse.json({ received: true });
      }

      try {
        // Submit only after the reference has been saved.
        const result = await submitReloadlyOrder({
          type: claimedOrder.transaction_type,
          countryCode: claimedOrder.country_code,
          phone: claimedOrder.recipient_phone,
          amount: Number(claimedOrder.amount),
          operatorId: Number(claimedOrder.operator_id),
          customIdentifier:
            claimedOrder.reloadly_custom_identifier,
        });

        const transaction = result.transaction;

        const { error: transactionError } =
          await supabaseAdmin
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
                transaction.requestedAmount ??
                claimedOrder.amount,
              sender_currency_code:
                transaction.requestedAmountCurrencyCode || "USD",
              delivered_amount:
                transaction.deliveredAmount ?? null,
              delivered_currency_code:
                transaction.deliveredAmountCurrencyCode || null,
              bundle_description: result.bundleDescription,
              bundle_duration: result.bundleDuration,
              status: transaction.status || "PENDING",
              raw_response: transaction,
            });

        if (transactionError) {
          console.error(
            "Reloadly succeeded but transaction saving failed:",
            transactionError
          );

          await supabaseAdmin
            .from("payment_orders")
            .update({
              status: "reconciliation_required",
              reloadly_transaction_id:
                transaction.transactionId ?? null,
              error_message:
                "Reloadly submitted the recharge, but saving the transaction failed. Manual reconciliation is required.",
              updated_at: new Date().toISOString(),
            })
            .eq("id", claimedOrder.id);

          await recordWebhookEvent(event);

          return NextResponse.json({ received: true });
        }

        const { error: completionError } =
          await supabaseAdmin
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
          console.error(
            "Recharge saved but payment order update failed:",
            completionError
          );

          await supabaseAdmin
            .from("payment_orders")
            .update({
              status: "reconciliation_required",
              error_message:
                "Recharge was saved, but payment order completion needs manual reconciliation.",
              updated_at: new Date().toISOString(),
            })
            .eq("id", claimedOrder.id);
        }

        await recordWebhookEvent(event);

        console.log(
          "Payment and Reloadly transaction processed:",
          claimedOrder.id,
          transaction.transactionId
        );

        return NextResponse.json({ received: true });
      } catch (reloadlyError) {
        console.error(
          "Reloadly submission requires reconciliation:",
          reloadlyError
        );

        // Never automatically submit an uncertain order again.
        await supabaseAdmin
          .from("payment_orders")
          .update({
            status: "reconciliation_required",
            error_message:
              reloadlyError instanceof Error
                ? reloadlyError.message
                : "Unknown Reloadly error. Manual reconciliation required.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", claimedOrder.id)
          .eq("status", "processing");

        await recordWebhookEvent(event);

        return NextResponse.json({ received: true });
      }
    }

    if (event.type === "checkout.session.async_payment_failed") {
      const session = event.data.object as Stripe.Checkout.Session;

      await supabaseAdmin
        .from("payment_orders")
        .update({
          status: "payment_failed",
          updated_at: new Date().toISOString(),
        })
        .eq("stripe_checkout_session_id", session.id)
        .eq("status", "pending");

      await recordWebhookEvent(event);

      return NextResponse.json({ received: true });
    }

    if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;

      await supabaseAdmin
        .from("payment_orders")
        .update({
          status: "expired",
          updated_at: new Date().toISOString(),
        })
        .eq("stripe_checkout_session_id", session.id)
        .eq("status", "pending");

      await recordWebhookEvent(event);

      return NextResponse.json({ received: true });
    }

    await recordWebhookEvent(event);

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
