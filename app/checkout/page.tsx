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
  useEffect(() => {
  async function checkDemoAccount() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const email = session?.user?.email?.trim().toLowerCase();

    setIsDemoAccount(email === "demo@tapaiwens.com");
  }

  checkDemoAccount();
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
  const [isDemoAccount, setIsDemoAccount] = useState(false);
const [demoCompleted, setDemoCompleted] = useState(false);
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
      // Google Play demo checkout: simulate success without payment.
if (
  session.user.email?.trim().toLowerCase() ===
  "demo@tapaiwens.com"
) {
  setDemoCompleted(true);
  setHasSubmitted(true);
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
<button
  type="button"
  onClick={() => window.history.back()}
  className="mb-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#0b2855] transition hover:bg-blue-50"
>
  ← Back
</button>
      
<section className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <h2 className="text-xl font-bold text-slate-900">
      Order Summary
    </h2>
    <p className="mt-1 text-sm text-slate-500">
      Review your recharge details before making payment.
    </p>

    <div className="mt-5 rounded-xl bg-[#071936] p-4 text-white">
      <p className="text-sm font-medium text-blue-200">
        ESTIMATED RECIPIENT RECEIVES
      </p>

      {formattedReceive !== null && currencyCode ? (
        <>
          <div className="mt-2 text-2xl font-bold">
            {currencySymbol || currencyCode} {formattedReceive}
          </div>
          <div className="mt-2 text-sm text-blue-200">
            {flag} {country}
          </div>
        </>
      ) : (
        <div className="mt-3">
          <p className="font-bold">Estimate unavailable</p>
          <p className="mt-1 text-sm text-blue-200">
            Exchange-rate information was not received.
          </p>
        </div>
      )}
    </div>

    <div className="mt-6 space-y-4">
      <div className="flex justify-between gap-4">
        <span className="text-sm text-gray-500">Destination</span>
        <span className="text-right font-semibold">{country}</span>
      </div>

      <div className="flex justify-between gap-4">
        <span className="text-sm text-gray-500">Recipient</span>
        <span className="break-all text-right font-semibold">
          {phone || "Not entered"}
        </span>
      </div>

      {operatorName && (
        <div className="flex justify-between gap-4">
          <span className="text-sm text-gray-500">Operator</span>
          <span className="text-right font-semibold">{operatorName}</span>
        </div>
      )}

      {isBundle && bundleDescription && (
        <div className="flex justify-between gap-4">
          <span className="text-sm text-gray-500">Data package</span>
          <span className="max-w-[65%] text-right text-sm font-semibold">
            {bundleDescription}
          </span>
        </div>
      )}

      {isBundle && bundleDuration && (
        <div className="flex justify-between gap-4">
          <span className="text-sm text-gray-500">Validity</span>
          <span className="text-right font-semibold">{bundleDuration}</span>
        </div>
      )}

      <div className="flex justify-between gap-4">
        <span className="text-sm text-gray-500">
          {isBundle ? "Bundle price" : "Recharge amount"}
        </span>
        <span className="font-semibold">${numericAmount.toFixed(2)} USD</span>
      </div>

      <div className="flex justify-between gap-4">
        <span className="text-sm text-gray-500">
          Service fee (5%, minimum $0.99)
        </span>
        <span className="font-semibold">${serviceFee.toFixed(2)} USD</span>
      </div>

      <div className="border-t border-gray-200 pt-4">
        <div className="flex justify-between gap-4 text-lg font-bold">
          <span>Total</span>
          <span>${customerTotal.toFixed(2)} USD</span>
        </div>
      </div>
    </div>

    <div className="mt-6 rounded-xl bg-blue-50 p-4">
      <p className="font-semibold text-blue-900">Payment information</p>
      <p className="mt-2 text-sm leading-6 text-blue-800">
  {isDemoAccount
    ? "Google Play reviewer demo: checkout is simulated. No payment will be taken and no recharge or gift card will be sent."
    : "Your payment will be securely processed by Stripe. Your recharge will be submitted only after your payment is verified."}
</p>
    </div>

    <div className="mt-6">
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        Email Address
      </label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </div>

    {submissionError && (
      <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
        {submissionError}
      </div>
    )}

    {paymentCancelled && (
      <div role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Payment was cancelled. No recharge was submitted. You can try again.
      </div>
    )}
    {demoCompleted && (
  <div
    role="status"
    className="mt-4 rounded-xl border border-green-200 bg-green-50 p-5 text-green-900"
  >
    <h3 className="font-bold">Demo checkout completed!</h3>

    <p className="mt-2 text-sm">
      This was a simulated checkout for Google Play review. No payment was
      taken, and no airtime, data bundle, or gift card was sent.
    </p>
  </div>
)}

    {paymentSuccess && (
      <div role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 p-5 text-green-900">
        <h3 className="font-bold">Payment received — processing your order</h3>
        <p className="mt-2 text-sm">
          Your payment must be verified before your recharge is submitted.
          Do not submit this order again.
        </p>

        {stripeSessionId && (
          <button
            type="button"
            onClick={handleRecoverPaidOrder}
            disabled={isRecovering}
            className="mt-4 w-full rounded-xl bg-[#102d60] px-5 py-3 font-bold text-white disabled:opacity-60"
          >
            {isRecovering ? "Verifying payment..." : "Recover My Paid Order"}
          </button>
        )}

        {recoveryMessage && (
          <p className="mt-4 rounded-lg bg-white p-3 text-sm">{recoveryMessage}</p>
        )}
        {recoveryError && (
          <p role="alert" className="mt-4 rounded-lg bg-white p-3 text-sm text-red-800">{recoveryError}</p>
        )}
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
      className="mt-6 w-full rounded-xl bg-[#0b2855] px-4 py-4 text-base font-bold text-white shadow-sm transition hover:bg-blue-900 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {countriesLoading
  ? "Loading..."
  : isSubmitting
    ? "Redirecting to Secure Payment..."
    : demoCompleted
      ? "Demo Checkout Completed"
      : hasSubmitted
        ? "Opening Stripe Checkout..."
        : paymentSuccess
          ? "Payment Processing"
          : `Pay $${customerTotal.toFixed(2)} Securely →`}
    </button>

    <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
      
      <span>🔒 {isDemoAccount
  ? "Demo mode — no real payment"
  : "Secure payment powered by Stripe"}</span>
    </div>
  </div>
</section>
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
