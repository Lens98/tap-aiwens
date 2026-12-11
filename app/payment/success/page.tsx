
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "../../components/Navbar";
import { supabase } from "../../../lib/supabase";

type StatusData = {
  success?: boolean;
  error?: string;
  message?: string;
  payment?: {
    status?: string;
    amountPaid?: number;
    currency?: string;
  };
  order?: Record<string, any>;
  transaction?: Record<string, any> | null;
};

function formatMoney(value: unknown, currency = "USD") {
  if (value === null || value === undefined || value === "") return null;

  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(amount);
}

function humanStatus(status: string) {
  const normalized = status.toUpperCase();

  switch (normalized) {
    case "SUCCESSFUL":
    case "COMPLETED":
      return "Successfully delivered";
    case "PENDING":
    case "PROCESSING":
      return "Delivery processing";
    case "FAILED":
      return "Delivery failed";
    case "REFUNDED":
      return "Refunded";
    case "RECONCILIATION_REQUIRED":
      return "Needs review";
    default:
      return status || "Awaiting confirmation";
  }
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const [data, setData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const loadPaymentStatus = useCallback(async () => {
    if (!sessionId) {
      setError("The payment reference is missing from this page.");
      setLoading(false);
      return;
    }

    try {
      const {
        data: { session },
        error: authError,
      } = await supabase.auth.getSession();

      if (authError || !session?.access_token) {
        setError(
          "Please sign in to the same Tap Aiwens account used for this payment."
        );
        setLoading(false);
        return;
      }

      const response = await fetch(
        `/api/payments/status?session_id=${encodeURIComponent(sessionId)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      const result: StatusData = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || result.message || "Unable to verify this payment."
        );
      }

      setData(result);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We could not retrieve your payment details."
      );
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadPaymentStatus();
  }, [loadPaymentStatus, attempt]);

  useEffect(() => {
    if (!data || attempt >= 12) return;

    const transactionStatus = String(
      data.transaction?.status || ""
    ).toUpperCase();

    const needsRefresh =
      !data.transaction ||
      transactionStatus === "PENDING" ||
      transactionStatus === "PROCESSING";

    if (!needsRefresh) return;

    const timer = window.setTimeout(() => {
      setAttempt((previous) => previous + 1);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [data, attempt]);

  const order = data?.order || {};
  const transaction = data?.transaction || {};

  const transactionStatus = String(
    transaction.status || ""
  ).toUpperCase();

  const delivered =
    transactionStatus === "SUCCESSFUL" ||
    transactionStatus === "COMPLETED";

const deliveryFailed =
  transactionStatus === "FAILED";

const needsReview =
  transactionStatus === "RECONCILIATION_REQUIRED";

const refunded =
  transactionStatus === "REFUNDED";
 
const paymentAmount = data?.payment?.amountPaid;
const paymentCurrency = (
  data?.payment?.currency || "USD"
).toUpperCase();

const paymentPaid = data?.payment?.status === "PAID";

const actualDeliveredAmount = transaction.deliveredAmount;
const actualDeliveredCurrency = (
  transaction.deliveredCurrency || ""
).toUpperCase();

const paymentFormatted = formatMoney(
  paymentAmount,
  paymentCurrency
);

const deliveredFormatted = formatMoney(
  actualDeliveredAmount,
  actualDeliveredCurrency || paymentCurrency
);

const isBundle = order.type === "bundle";
const isGiftCard = order.type === "giftcard";

const country = order.countryCode || "Not available";

const recipient =
  transaction.recipientPhone ||
  order.recipientPhone ||
  transaction.giftcardRecipientEmail ||
  order.giftcardRecipientEmail ||
  "Not available";

const productName = isGiftCard
  ? transaction.giftcardProductName ||
    order.giftcardProductName ||
    "Gift card"
  : isBundle
    ? transaction.bundleDescription ||
      order.bundleDescription ||
      "Data bundle"
    : transaction.operatorName ||
      order.operatorName ||
      "Mobile recharge";
  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Navbar />

      <section className="bg-[#071936] px-4 py-9 text-white sm:px-6">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-bold tracking-[0.2em] text-blue-300">
            PAYMENT CONFIRMATION
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Your order confirmation
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Review your payment and delivery information below.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-800" />
            <h2 className="mt-4 text-lg font-bold">
              Verifying your payment
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Please wait while we retrieve your order details.
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-amber-800">
              We could not retrieve your confirmation
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {error}
            </p>
            <p className="mt-3 text-sm text-slate-600">
              Do not pay again or create another recharge. Sign in to
              the account used for payment and try checking again.
            </p>
            <button
              onClick={() => {
                setLoading(true);
                setError("");
                setAttempt((previous) => previous + 1);
              }}
              className="mt-5 rounded-xl bg-[#0b2855] px-5 py-3 text-sm font-bold text-white hover:bg-blue-900"
            >
              Check payment again
            </button>
          </div>
        )}

        {!loading && !error && data && (
          <div className="space-y-5">
            <div
              className={`rounded-2xl border p-6 shadow-sm ${
                delivered
                  ? "border-green-200 bg-green-50"
                  : deliveryFailed
                    ? "border-red-200 bg-red-50"
                    : "border-blue-200 bg-blue-50"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-3xl">
                  {delivered ? "✓" : deliveryFailed ? "!" : "⏳"}
                </span>
                <div>
                 <h2 className="text-xl font-bold">
  {delivered
    ? "Order successfully delivered"
    : deliveryFailed
      ? "Delivery was not successful"
      : needsReview
        ? "Your order needs review"
        : refunded
          ? "Payment refunded"
          : "Payment received — delivery pending"}
</h2>
                  <p className="mt-2 text-sm leading-6">
                    {delivered
                      ? "The supplier has confirmed successful delivery."
                      : deliveryFailed
                        ? "The supplier did not confirm successful delivery. Please contact support before placing another order."
                        : "Your payment has been verified. We are waiting for the supplier's delivery confirmation. You do not need to pay again."}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold">Payment and delivery</h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Amount you paid
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {paymentFormatted || "Not available"}
                  </p>
                  <p className="mt-1 text-xs text-green-700">
                    {paymentPaid ? "Stripe payment verified" : "Payment status unavailable"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Actual amount delivered
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {deliveredFormatted || "Awaiting confirmation"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {deliveredFormatted
                      ? "From the supplier transaction record"
                      : "No confirmed delivered amount is available yet"}
                  </p>
                </div>
              </div>

              <div className="mt-5 divide-y divide-slate-100">
                <Detail label="Destination" value={String(country)} />
                <Detail label="Recipient" value={String(recipient)} />
                <Detail
                  label={isBundle ? "Data package" : isGiftCard ? "Gift card" : "Mobile operator"}
                  value={String(productName)}
                />

                {(transaction.bundleDuration || order.bundleDuration) && (
  <Detail
    label="Bundle validity"
    value={String(
      transaction.bundleDuration || order.bundleDuration
    )}
  />
)}
                
                <Detail
                  label="Delivery status"
                  value={humanStatus(transaction.status || "PENDING")}
                />

                <Detail
  label="Transaction reference"
  value={String(
    transaction.id ||
    order.id ||
    sessionId ||
    "Pending"
  )}
/>
              </div>
            </div>

            {!delivered && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                {attempt < 12 &&
                (transactionStatus === "PENDING" ||
                  transactionStatus === "PROCESSING" ||
                  !transaction.status)
                  ? "We are checking for an updated supplier status. This page refreshes automatically for a short time."
                  : "The latest delivery status is not confirmed yet. You can check My Transactions later. Please do not submit or pay for this order again."}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href="/dashboard/transactions"
                className="flex-1 rounded-xl bg-[#0b2855] px-5 py-3 text-center text-sm font-bold text-white hover:bg-blue-900"
              >
                View My Transactions
              </a>
              <a
                href="/"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-5 py-3 text-center text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Back to Home
              </a>
            </div>
          </div>
        )}
      </section>

      <footer className="bg-[#071936] px-4 py-6 text-center text-sm text-slate-400">
        © 2026 Tap Aiwens. All rights reserved.
      </footer>
    </main>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:gap-4">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="break-all text-sm font-semibold text-slate-900 sm:max-w-[65%] sm:text-right">
        {value}
      </span>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading payment confirmation...
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
