import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { orderGiftCard } from "../../../../lib/reloadly-giftcards";
import { stripe } from "../../../../lib/stripe";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { submitReloadlyOrder } from "../../../../lib/reloadly";
import { sendRechargeReceipt } from "../../../../lib/email";

async function recordWebhookEvent(event: Stripe.Event) {
  const { error } = await supabaseAdmin.from("stripe_webhook_events").insert({
    stripe_event_id: event.id,
    event_type: event.type,
  });

  // Stripe may deliver the same event more than once. Ignore duplicate IDs.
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

      const { data: order, error: orderError } = await supabaseAdmin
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
      // Never fulfill orders belonging to the Google Play demo account.
const { data: orderOwner, error: ownerError } =
  await supabaseAdmin.auth.admin.getUserById(order.user_id);

if (ownerError || !orderOwner.user) {
  console.error("Could not verify payment order owner:", order.id);
  return NextResponse.json(
    { error: "Could not verify payment order owner." },
    { status: 500 }
  );
}

if (
  orderOwner.user.email?.trim().toLowerCase() ===
  "demo@tapaiwens.com"
) {
  console.warn("Blocked demo account fulfillment:", order.id);

  await recordWebhookEvent(event);

  return NextResponse.json({
    received: true,
    demoAccount: true,
    message: "Demo account orders are not fulfilled."
  });
}

      const expectedAmount = Math.round(
  Number(order.customer_total) * 100
);
      const metadata = session.metadata;
      const isGiftCardOrder = order.transaction_type === "giftcard";

      const isLegacyPaidOrder =
  session.id === "cs_live_bgZkYARTflFGOFse5pmQptJz3edKljnO23QjxdILVcsdHVUjnl6BMCrRfB";

const commonPaymentValid =
  session.currency === "usd" &&
  session.livemode === (stripeMode === "live") &&
  session.payment_status === "paid" &&
  session.amount_total === expectedAmount &&
  session.client_reference_id === order.id &&
  metadata?.orderId === order.id &&
  metadata?.userId === order.user_id &&
  metadata?.type === order.transaction_type &&
  Number(metadata?.amount) === Number(order.amount) &&
  (
    isGiftCardOrder ||
    (
      Number(metadata?.serviceFee) === Number(order.service_fee) &&
      Number(metadata?.customerTotal) === Number(order.customer_total)
    )
  );
      const serviceMetadataValid = isGiftCardOrder
        ? metadata?.giftcardProductId === String(order.giftcard_product_id) &&
          metadata?.giftcardProductName === order.giftcard_product_name &&
          metadata?.giftcardBrand === order.giftcard_brand &&
          metadata?.giftcardRecipientEmail === order.giftcard_recipient_email &&
          Number(metadata?.giftcardFaceValue) ===
            Number(order.giftcard_face_value) &&
          metadata?.giftcardCurrencyCode === order.giftcard_currency_code &&
          /^[A-Z]{2}$/.test(order.country_code || "")
        : metadata?.countryCode === order.country_code &&
          metadata?.phone === order.recipient_phone &&
          metadata?.operatorId === String(order.operator_id);

      if (!commonPaymentValid || !serviceMetadataValid) {
        console.error(
          "Stripe payment information does not match the saved order:",
          session.id
        );
        return NextResponse.json(
          { error: "Payment verification failed." },
          { status: 400 }
        );
      }

      // Atomically claim the pending order so duplicate webhook deliveries
      // cannot submit the same Reloadly purchase twice.
      const customIdentifier = `GR-${crypto.randomUUID()}`;
      const { data: claimedOrder, error: claimError } = await supabaseAdmin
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
        // Another delivery already claimed or completed this order.
        await recordWebhookEvent(event);
        return NextResponse.json({ received: true });
      }

      try {
        if (claimedOrder.transaction_type === "giftcard") {
          const giftCardResult: any = await orderGiftCard({
            productId: Number(claimedOrder.giftcard_product_id),
            countryCode: claimedOrder.country_code,
            quantity: 1,
            unitPrice: Number(claimedOrder.giftcard_face_value),
            customIdentifier: claimedOrder.reloadly_custom_identifier,
            senderName: "Tap Aiwens",
            recipientEmail: claimedOrder.giftcard_recipient_email,
          });

          const giftCardTransactionId = Number(giftCardResult.transactionId);
          const supplierStatus = String(
  giftCardResult.status || "PENDING"
).trim().toUpperCase();
const giftCardCompleted = supplierStatus === "SUCCESSFUL";
// Only an explicitly successful supplier result is completed.
          if (
            !Number.isInteger(giftCardTransactionId) ||
            giftCardTransactionId <= 0
          ) {
            throw new Error(
              "Reloadly did not return a valid Gift Card transaction ID."
            );
          }

          const { error: transactionError } = await supabaseAdmin
            .from("transactions")
            .insert({
              user_id: claimedOrder.user_id,
              reloadly_transaction_id: giftCardTransactionId,
              custom_identifier:
                giftCardResult.customIdentifier ||
                claimedOrder.reloadly_custom_identifier,
              transaction_type: "giftcard",
              country_code: claimedOrder.country_code,
              recipient_phone: null,
              operator_id: null,
              operator_name: claimedOrder.giftcard_brand,
              amount: Number(claimedOrder.giftcard_face_value),
              sender_currency_code: claimedOrder.giftcard_currency_code,
              delivered_amount: Number(claimedOrder.giftcard_face_value),
              delivered_currency_code: claimedOrder.giftcard_currency_code,
              status: supplierStatus,
              raw_response: {
  transactionId: giftCardTransactionId,
  status: supplierStatus,
  customIdentifier:
    giftCardResult.customIdentifier ||
    claimedOrder.reloadly_custom_identifier,
},
              giftcard_product_id: claimedOrder.giftcard_product_id,
              giftcard_product_name: claimedOrder.giftcard_product_name,
              giftcard_brand: claimedOrder.giftcard_brand,
              giftcard_recipient_email: claimedOrder.giftcard_recipient_email,
              giftcard_face_value: claimedOrder.giftcard_face_value,
              giftcard_currency_code: claimedOrder.giftcard_currency_code,
            });

          if (transactionError) {
            console.error("Gift Card transaction save failed:", transactionError);
            await supabaseAdmin
              .from("payment_orders")
              .update({
                status: "reconciliation_required",
                reloadly_transaction_id: giftCardTransactionId,
                error_message:
                  "Gift Card submitted, but transaction saving failed. Manual reconciliation is required.",
                updated_at: new Date().toISOString(),
              })
              .eq("id", claimedOrder.id);

            await recordWebhookEvent(event);
            return NextResponse.json({ received: true });
          }
          const finalOrderStatus = giftCardCompleted
  ? "completed"
  : "reconciliation_required";

const { error: completionError } = await supabaseAdmin
  .from("payment_orders")
  .update({
    status: finalOrderStatus,
    reloadly_transaction_id: giftCardTransactionId,
    error_message: giftCardCompleted
      ? null
      : `Reloadly Gift Card status is ${supplierStatus}. Delivery must be verified.`,
    updated_at: new Date().toISOString(),
  })
  .eq("id", claimedOrder.id)
  .eq("status", "processing");

if (completionError) {
  console.error(
    "Gift Card order completion update failed:",
    completionError
  );

  await supabaseAdmin
    .from("payment_orders")
    .update({
      status: "reconciliation_required",
      error_message:
        "Gift Card transaction was saved, but order completion requires manual reconciliation.",
      updated_at: new Date().toISOString(),
    })
    .eq("id", claimedOrder.id);
}
          await recordWebhookEvent(event);
          console.log(
            "Gift Card transaction processed:",
            claimedOrder.id,
            giftCardTransactionId
          );
          return NextResponse.json({ received: true });
        }

        // Existing Airtime and Data Bundle fulfillment.
        const result = await submitReloadlyOrder({
          type: claimedOrder.transaction_type as "airtime" | "bundle",
          countryCode: claimedOrder.country_code,
          phone: claimedOrder.recipient_phone,
          amount: Number(claimedOrder.amount),
          operatorId: Number(claimedOrder.operator_id),
          customIdentifier: claimedOrder.reloadly_custom_identifier,
        });

        const transaction = result.transaction;
        const supplierStatus = String(
  transaction.status || "PENDING"
).trim().toUpperCase();

const rechargeCompleted = supplierStatus === "SUCCESSFUL";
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
            amount: transaction.requestedAmount ?? claimedOrder.amount,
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
          console.error("Reloadly transaction save failed:", transactionError);
          await supabaseAdmin
            .from("payment_orders")
            .update({
              status: "reconciliation_required",
              reloadly_transaction_id: transaction.transactionId ?? null,
              error_message:
                "Reloadly submitted the recharge, but saving the transaction failed. Manual reconciliation is required.",
              updated_at: new Date().toISOString(),
            })
            .eq("id", claimedOrder.id);

          await recordWebhookEvent(event);
          return NextResponse.json({ received: true });
        }

const { data: completedOrder, error: completionError } =
  await supabaseAdmin
    .from("payment_orders")
    .update({
      status: rechargeCompleted
        ? "completed"
        : "reconciliation_required",
      reloadly_transaction_id: transaction.transactionId,
      error_message: rechargeCompleted
        ? null
        : `Reloadly recharge status is ${supplierStatus}. Delivery must be verified.`,
      updated_at: new Date().toISOString(),
    })
    .eq("id", claimedOrder.id)
    .eq("status", "processing")
    .select("id")
    .maybeSingle();

if (completionError || !completedOrder) {
  console.error(
    "Recharge order completion update failed:",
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

  await recordWebhookEvent(event);
  return NextResponse.json({ received: true });
}
       // Send a receipt only after Reloadly confirms SUCCESSFUL.
if (rechargeCompleted && orderOwner.user.email) {
  const { data: receiptClaim, error: receiptClaimError } =
    await supabaseAdmin
      .from("transactions")
      .update({ receipt_email_status: "sending" })
      .eq("reloadly_transaction_id", transaction.transactionId)
      .eq("receipt_email_status", "not_sent")
      .select("id")
      .maybeSingle();

  if (receiptClaimError) {
    console.error("Could not claim receipt email:", receiptClaimError);
  } else if (receiptClaim) {
    try {
      await sendRechargeReceipt({
        customerEmail: orderOwner.user.email,
        transactionType: claimedOrder.transaction_type,
        operatorName: result.operatorName,
        recipientPhone: claimedOrder.recipient_phone,
        amount: Number(
          transaction.requestedAmount ?? claimedOrder.amount
        ),
        currency: transaction.requestedAmountCurrencyCode || "USD",
        transactionId: String(transaction.transactionId),
      });

      await supabaseAdmin
        .from("transactions")
        .update({ receipt_email_status: "sent" })
        .eq("id", receiptClaim.id);

      console.log("Recharge receipt email sent.");
    } catch (emailError) {
      console.error("Recharge receipt email failed:", emailError);

      await supabaseAdmin
        .from("transactions")
        .update({ receipt_email_status: "failed" })
        .eq("id", receiptClaim.id);
    }
  }
}

        await recordWebhookEvent(event);
        console.log(
          "Payment and Reloadly transaction processed:",
          claimedOrder.id,
          transaction.transactionId
        );
        return NextResponse.json({ received: true });
      } catch (reloadlyError) {
        console.error("Reloadly submission requires reconciliation:", reloadlyError);

        // Do not automatically resubmit an order when the supplier result is uncertain.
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
