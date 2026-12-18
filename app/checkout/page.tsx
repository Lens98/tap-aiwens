"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "../components/Navbar";
import { supabase } from "../../lib/supabase";

const countryFlags: Record<string, string> = {
  Haiti: "🇭🇹",
  "Dominican Republic": "🇩🇴",
  Jamaica: "🇯🇲",
  Chile: "🇨🇱",
  Ghana: "🇬🇭",
};

function CheckoutContent() {
  const searchParams = useSearchParams();
    const [countryCodes, setCountryCodes] = useState<Record<string, string>>({});
  const [countriesLoading, setCountriesLoading] = useState(true);

  useEffect(() => {
    async function loadCountryCodes() {
      try {
        const response = await fetch("/api/reloadly/countries");
        const data = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.countries)) {
          throw new Error("Unable to load supported countries.");
        }

        const codes: Record<string, string> = {};

        for (const item of data.countries) {
          if (
            typeof item.name === "string" &&
            typeof item.isoName === "string"
          ) {
            codes[item.name] = item.isoName;
          }
        }

        setCountryCodes(codes);
      } catch (error) {
        console.error("Country loading error:", error);
      } finally {
        setCountriesLoading(false);
      }
    }

    loadCountryCodes();
  }, []);

  const [country, setCountry] = useState("Haiti");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("10");
  const [email, setEmail] = useState("");

  const [operatorName, setOperatorName] = useState("");
  const [operatorId, setOperatorId] = useState("");
  const [orderType, setOrderType] = useState<"airtime" | "bundle">("airtime");
  const [bundleDescription, setBundleDescription] = useState("");
  const [bundleDuration, setBundleDuration] = useState("");

  const [fxRate, setFxRate] = useState<number | null>(null);
  const [currencyCode, setCurrencyCode] = useState("");
  const [currencySymbol, setCurrencySymbol] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");

  useEffect(() => {
    const urlCountry = searchParams.get("country");
    const urlPhone = searchParams.get("phone");
    const urlAmount = searchParams.get("amount");
    const urlOperatorName = searchParams.get("operatorName");
    const urlOperatorId = searchParams.get("operatorId");
    const urlOrderType = searchParams.get("type");
    const urlBundleDescription = searchParams.get("bundleDescription");
    const urlBundleDuration = searchParams.get("bundleDuration");

    const urlFxRate = searchParams.get("fxRate");
    const urlCurrencyCode = searchParams.get("destinationCurrencyCode");
    const urlCurrencySymbol = searchParams.get("destinationCurrencySymbol");

    if (urlCountry) setCountry(urlCountry);
    if (urlPhone) setPhone(urlPhone);
    if (urlAmount) setAmount(urlAmount);

    if (urlOperatorName) setOperatorName(urlOperatorName);
    if (urlOperatorId) setOperatorId(urlOperatorId);

    setOrderType(urlOrderType === "bundle" ? "bundle" : "airtime");
    setBundleDescription(urlBundleDescription || "");
    setBundleDuration(urlBundleDuration || "");

    if (urlFxRate) {
      const parsedRate = Number(urlFxRate);
      setFxRate(
        Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : null
      );
    } else {
      setFxRate(null);
    }

    if (urlCurrencyCode) setCurrencyCode(urlCurrencyCode);
    if (urlCurrencySymbol) setCurrencySymbol(urlCurrencySymbol);
  }, [searchParams]);

  const paymentStatus = searchParams.get("payment");
  const paymentSuccess = paymentStatus === "success";
  const paymentCancelled = paymentStatus === "cancelled";
  const stripeSessionId = searchParams.get("session_id");

  const isBundle = orderType === "bundle";
  const numericAmount = Number(amount);
  // Display the 5% service fee with a $0.99 minimum.
const serviceFeeCents = Math.max(
  99,
  Math.round(numericAmount * 5)
);

const serviceFee = serviceFeeCents / 100;
const customerTotal = numericAmount + serviceFee;

  const estimatedReceive =
    fxRate !== null && Number.isFinite(numericAmount) && numericAmount > 0
      ? numericAmount * fxRate
      : null;

  const formattedReceive =
    estimatedReceive !== null
      ? new Intl.NumberFormat("en-US", {
          maximumFractionDigits: 2,
          minimumFractionDigits: 2,
        }).format(estimatedReceive)
      : null;

  const flag = countryFlags[country] || "🌍";

  async function handleSubmitOrder() {
    if (isSubmitting || hasSubmitted || paymentSuccess) return;

    setSubmissionError("");

    const countryCode = countryCodes[country];
    const normalizedPhone = phone.replace(/\s/g, "");

    if (!countryCode) {
      setSubmissionError(
        "This destination country is not configured for checkout yet."
      );
      return;
    }

    if (!normalizedPhone || !/^\+?\d{7,15}$/.test(normalizedPhone)) {
      setSubmissionError(
        "Please return to the previous page and check the recipient phone number."
      );
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setSubmissionError(
        "The order amount is invalid. Please return and select the amount again."
      );
      return;
    }

    if (!operatorId || !Number.isInteger(Number(operatorId))) {
      setSubmissionError(
        "The mobile operator could not be verified. Please return and detect the operator again."
      );
      return;
    }

    if (isBundle && !bundleDescription) {
      setSubmissionError(
        "The selected bundle description is missing. Please return and select the package again."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        setSubmissionError(
          "Your Tap Aiwens account is required to continue. Please sign in to your account, then return to checkout."
        );
        return;
      }

      const response = await fetch("/api/payments/create-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          type: orderType,
          countryCode,
          phone: normalizedPhone,
          amount: numericAmount,
          operatorId: Number(operatorId),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.checkoutUrl) {
        setSubmissionError(
          result.error || "Unable to start secure payment. Please try again."
        );
        return;
      }

      setHasSubmitted(true);
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      console.error("Stripe checkout error:", error);
      setSubmissionError(
        "We could not start the payment session. Please check your connection and try again. No recharge has been submitted by this page."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRecoverPaidOrder() {
    if (isRecovering || !stripeSessionId) return;

    setIsRecovering(true);
    setRecoveryMessage("");
    setRecoveryError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        setRecoveryError(
          "Please sign in to the same Tap Aiwens account used for this payment."
        );
        return;
      }

      const response = await fetch("/api/payments/recover", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ sessionId: stripeSessionId }),
      });

      const result = await response.json();

      if (result.status === "completed" && result.success) {
        setRecoveryMessage(
          `Recharge submitted successfully. Reloadly transaction ID: ${result.reloadlyTransactionId}. Check My Transactions for its latest delivery status.`
        );
        return;
      }

      if (result.status === "processing" || result.status === "completed") {
        setRecoveryMessage(
          `This order is already ${result.status}. It was not submitted again. Check My Transactions for its latest status.`
        );
        return;
      }

      if (result.status === "reconciliation_required") {
        setRecoveryError(
          "This order needs manual reconciliation. It was not submitted again. Please contact support before taking any further action."
        );
        return;
      }

      if (!response.ok || !result.success) {
        setRecoveryError(
          result.error || result.message ||
            "We could not recover this payment. No new payment was created."
        );
        return;
      }

      setRecoveryMessage(result.message || "Recovery request completed.");
    } catch (error) {
      console.error("Paid order recovery error:", error);
      setRecoveryError(
        "We could not contact the recovery service. Do not pay again or submit another recharge. Please try checking My Transactions."
      );
    } finally {
      setIsRecovering(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Navbar />

      <section className="bg-[#071936] px-4 py-8 text-white sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-bold tracking-[0.2em] text-blue-300">
            SECURE CHECKOUT
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {isBundle ? "Complete Your Data Bundle" : "Complete Your Recharge"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
            Review your recipient and {isBundle ? "data bundle" : "recharge"} details before continuing.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)] lg:gap-6">
          <div className="min-w-0">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {isBundle ? "Data Bundle Details" : "Recharge Details"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Confirm the recipient information before continuing.
                </p>
              </div>

              <div className="mb-4">
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Destination Country
                </label>
                <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900">
                  {flag} {country}
                </div>
              </div>

              <div className="mb-4">
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Recipient Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Please double-check the recipient&apos;s phone number.
                </p>
              </div>

              {operatorName && (
                <div className="mb-4">
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Mobile Operator
                  </label>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3">
                    <p className="font-bold text-green-800">{operatorName}</p>
                    {operatorId && (
                      <p className="mt-1 text-xs text-green-700">
                        Operator ID: {operatorId}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="mb-4">
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  {isBundle ? "Bundle Price" : "Recharge Amount"}
                </label>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-semibold text-slate-900">
                  ${amount} USD
                </div>
              </div>

              {isBundle && (
                <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <h3 className="font-bold text-blue-900">
                    Selected Data Package
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-blue-800">
                    {bundleDescription || "Data bundle package"}
                  </p>
                  {bundleDuration && (
                    <p className="mt-3 text-sm font-semibold text-blue-900">
                      Validity: {bundleDuration}
                    </p>
                  )}
                </div>
              )}

              <div className="mb-5">
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Your email can be used for transaction updates once
                  notifications are connected.
                </p>
              </div>

              <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900">
                <strong>Secure payment:</strong> You will be redirected to Stripe Checkout to pay. Tap Aiwens will submit the recharge only after the server verifies your payment.
              </div>

              {submissionError && (
                <div
                  role="alert"
                  className="mb-5 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-900"
                >
                  <span aria-hidden="true" className="mt-0.5 text-lg">ⓘ</span>
                  <span>{submissionError}</span>
                </div>
              )}

              {paymentSuccess && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-green-200 bg-green-50 p-5 text-green-900"
                >
                  <h3 className="font-bold">Payment received — processing your order</h3>
                  <p className="mt-2 text-sm">
                    Stripe has returned you to Tap Aiwens. Our server must verify
                    the payment before submitting your recharge. Please check My
                    Transactions for the latest status. Do not submit this order again.
                  </p>
                  {stripeSessionId ? (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={handleRecoverPaidOrder}
                        disabled={isRecovering}
                        className="w-full rounded-xl bg-[#102d60] px-5 py-3 font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isRecovering
                          ? "Verifying payment and recovering order..."
                          : "Recover My Paid Order"}
                      </button>
                      <p className="mt-2 text-xs text-green-800">
                        This checks your existing Stripe payment. It will not charge you again.
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm font-semibold">
                      The Stripe session reference is missing. Please open My Transactions or contact support.
                    </p>
                  )}
                  {recoveryMessage && (
                    <p className="mt-4 rounded-lg border border-green-300 bg-white p-3 text-sm font-medium text-green-900">
                      {recoveryMessage}
                    </p>
                  )}
                  {recoveryError && (
                    <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-white p-3 text-sm font-medium text-red-800">
                      {recoveryError}
                    </p>
                  )}
                </div>
              )}

              {paymentCancelled && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  Payment was cancelled. No recharge was submitted by this checkout.
                  You can review your order before trying again.
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={
  isSubmitting ||
  hasSubmitted ||
  paymentSuccess ||
  countriesLoading ||
  !countryCodes[country]
}
                className="w-full rounded-xl bg-[#0b2855] px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-900 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {countriesLoading
  ? "Loading supported countries..."
  : isSubmitting
    ? "Redirecting to Secure Payment..."
                  : hasSubmitted
                    ? "Opening Stripe Checkout..."
                    : paymentSuccess
                      ? "Payment Processing"
                      : "Continue to Secure Payment →"}
              </button>

              <div className="mt-5 flex items-center justify-center gap-2 text-sm text-gray-500">
                <span>🔒</span>
                <span>Secure checkout experience</span>
              </div>
            </div>
          </div>

          <div className="h-fit min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:sticky lg:top-24">
            <h2 className="text-base font-bold text-slate-900">Order Summary</h2>

            <div className="mt-4 rounded-xl bg-[#071936] p-4 text-white">
              <p className="text-sm font-medium text-blue-200">
                {isBundle ? "LOCAL CURRENCY EQUIVALENT" : "ESTIMATED RECIPIENT RECEIVES"}
              </p>
              {formattedReceive !== null && currencyCode ? (
                <>
                  <div className="mt-2 break-words text-2xl font-bold">
                    {currencySymbol || currencyCode} {formattedReceive}
                  </div>
                  <div className="mt-3 text-sm text-blue-200">
                    {flag} {country}
                  </div>
                </>
              ) : (
                <div className="mt-4">
                  <p className="text-lg font-bold">Estimate unavailable</p>
                  <p className="mt-2 text-sm text-blue-200">
                    Reloadly exchange-rate information was not received.
                    Please return to Recharge and identify the operator again.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <span className="text-sm text-gray-500">Destination</span>
                <span className="text-right font-semibold text-gray-900">
                  {country}
                </span>
              </div>

              <div className="flex items-start justify-between gap-4">
                <span className="text-sm text-gray-500">Recipient</span>
                <span className="break-all text-right font-semibold text-gray-900">
                  {phone || "Not entered"}
                </span>
              </div>

              {operatorName && (
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sm text-gray-500">Operator</span>
                  <span className="text-right font-semibold text-gray-900">
                    {operatorName}
                  </span>
                </div>
              )}

              {isBundle && bundleDescription && (
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sm text-gray-500">Data package</span>
                  <span className="max-w-[65%] text-right text-sm font-semibold text-gray-900">
                    {bundleDescription}
                  </span>
                </div>
              )}

              {isBundle && bundleDuration && (
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sm text-gray-500">Validity</span>
                  <span className="text-right font-semibold text-gray-900">
                    {bundleDuration}
                  </span>
                </div>
              )}

              <div className="flex items-start justify-between gap-4">
                <span className="text-sm text-gray-500">
                  {isBundle ? "Bundle price" : "You send"}
                </span>
                <span className="font-semibold text-gray-900">${amount} USD</span>
              </div>
              <div className="flex items-start justify-between gap-4">
  <span className="text-sm text-gray-500">
    Service fee (5%, minimum $0.99)
  </span>
  <span className="font-semibold text-gray-900">
    ${serviceFee.toFixed(2)} USD
  </span>
</div>

              {fxRate !== null && currencyCode && (
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sm text-gray-500">
                    Reloadly exchange rate
                  </span>
                  <span className="text-right text-sm font-semibold text-gray-900">
                    1 USD = {fxRate.toLocaleString("en-US")} {currencyCode}
                  </span>
                </div>
              )}

              <div className="border-t border-gray-200 pt-5">
                <div className="flex justify-between text-lg font-bold text-gray-900">
                  <span>Total</span>
                  <span>${amount} USD</span>
                </div>
              </div>
            </div>
             <div className="border-t border-gray-200 pt-5">
  <div className="flex justify-between text-lg font-bold text-gray-900">
    <span>Total</span>
    <span>${customerTotal.toFixed(2)} USD</span>
  </div>
</div>
            <div className="mt-5 rounded-xl bg-blue-50 p-4">
              <div className="font-semibold text-blue-900">
                {isBundle
                  ? "ℹ️ About your bundle"
                  : "ℹ️ About your estimated receiving amount"}
              </div>
              <p className="mt-2 text-sm leading-6 text-blue-800">
                {isBundle
                  ? "The selected data package and its validity are determined by the mobile operator. The currency conversion shown is for reference only; it does not represent cash credited to the recipient."
                  : "This estimate uses the exchange rate returned by Reloadly for the detected operator. The actual amount credited may differ based on the operator's rules, applicable fees, promotions and final transaction confirmation."}
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <span className="text-xl">🔒</span>
                <span>Protected checkout design</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <span className="text-xl">🌎</span>
                <span>International connectivity</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <span className="text-xl">⚡</span>
                <span>Designed for fast delivery</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#071936] px-4 py-6 text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <p className="text-lg font-bold">
            Global<span className="text-blue-400">Recharge</span>
          </p>
          <div className="flex flex-wrap gap-5 text-sm text-gray-400">
            <a href="/" className="hover:text-white">Home</a>
            <a href="/countries" className="hover:text-white">Countries</a>
            <a href="/recharge" className="hover:text-white">Recharge</a>
            <a href="/help" className="hover:text-white">Help</a>
          </div>
          <p className="text-sm text-gray-400">
            © 2026 Tap Aiwens. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
