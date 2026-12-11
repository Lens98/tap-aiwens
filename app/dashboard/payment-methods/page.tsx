
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import CustomerBottomNav from "../../components/CustomerBottomNav";
import {
  CardElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { supabase } from "../../../lib/supabase";

const publishableKey =
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

const stripePromise = publishableKey
  ? loadStripe(publishableKey)
  : null;

type SavedCard = {
  id: string;
  brand: string;
  last4: string;
  expMonth: number | null;
  expYear: number | null;
  isDefault: boolean;
};

function CardSetupForm({
  clientSecret,
  email,
  token,
  onSuccess,
  onCancel,
}: {
  clientSecret: string;
  email: string;
  token: string;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveConsent, setSaveConsent] = useState(false);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      setError("Secure card form is still loading.");
      return;
    }

    const cardElement = elements.getElement(CardElement);

    if (!cardElement) {
      setError("Card information is unavailable.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const result = await stripe.confirmCardSetup(
        clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: { email },
          },
        }
      );

      if (result.error) {
        throw new Error(
          result.error.message || "Unable to verify your card."
        );
      }

      if (result.setupIntent?.status !== "succeeded") {
        throw new Error("Your card setup was not completed.");
      }

      const response = await fetch(
        "/api/payments/confirm-card",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
  setupIntentId: result.setupIntent.id,
  saveConsent: true,
}),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save your card.");
      }

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <label className="mb-3 block text-sm font-semibold text-slate-700">
          Card information
        </label>

        <CardElement
          options={{
            hidePostalCode: false,
            style: {
              base: {
                fontSize: "16px",
                color: "#0f172a",
                fontFamily: "Arial, sans-serif",
                "::placeholder": {
                  color: "#94a3b8",
                },
              },
              invalid: {
                color: "#dc2626",
              },
            },
          }}
        />
      </div>

      <p className="text-xs leading-5 text-slate-500">
        Your card information is securely processed by Stripe.
        Tap Aiwens does not store your full card number or security code.
      </p>
      <label className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-slate-700">
  <input
    type="checkbox"
    checked={saveConsent}
    onChange={(event) => setSaveConsent(event.target.checked)}
    required
    className="mt-1 h-4 w-4 accent-blue-700"
  />
  <span>
    I agree to save this card securely with Stripe for use
    in my future purchases on Tap Aiwens. Saving my card
    does not authorize automatic charges.
  </span>
</label>

      {error && (
        <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={!stripe || saving || !saveConsent}
          className="flex-1 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? "Saving card..." : "Save Card Securely"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function PaymentMethodsContent() {
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [startingSetup, setStartingSetup] = useState(false);
  const [clientSecret, setClientSecret] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");

  const loadCards = useCallback(async (accessToken: string) => {
    const response = await fetch(
      "/api/payments/saved-cards",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load cards.");
    }

    setCards(data.cards || []);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        const { data, error: authError } =
          await supabase.auth.getSession();

        if (authError || !data.session) {
          window.location.href = "/account";
          return;
        }

        if (!mounted) return;

        setToken(data.session.access_token);
        setEmail(data.session.user.email || "");

        await loadCards(data.session.access_token);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your account."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, [loadCards]);

  const startCardSetup = async () => {
    setStartingSetup(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/payments/setup-intent",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to start card setup.");
      }

      setClientSecret(data.clientSecret);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to initialize card setup."
      );
    } finally {
      setStartingSetup(false);
    }
  };

  const handleDefault = async (paymentMethodId: string) => {
    setActionId(paymentMethodId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/payments/saved-cards",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ paymentMethodId }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update default card.");
      }

      await loadCards(token);
      setMessage("Your default card has been updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update card."
      );
    } finally {
      setActionId("");
    }
  };

  const handleRemove = async (paymentMethodId: string) => {
    if (!window.confirm("Are you sure you want to remove this card?")) {
      return;
    }

    setActionId(paymentMethodId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/payments/saved-cards",
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ paymentMethodId }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to remove card.");
      }

      await loadCards(token);
      setMessage("Your card has been removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove card."
      );
    } finally {
      setActionId("");
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-medium text-slate-600">
          Loading your payment methods...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7fc] pb-24 text-slate-900 md:pb-0">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link
            href="/dashboard"
            className="text-xl font-extrabold tracking-tight text-blue-900"
          >
            TAP AIWENS
          </Link>

          <Link
            href="/dashboard"
            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            ← Dashboard
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10 md:py-14">
        <div className="mb-9">
          <p className="text-sm font-bold uppercase tracking-wider text-blue-700">
            Account settings
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">
            Payment Methods
          </h1>

          <p className="mt-3 max-w-2xl text-slate-500">
            Manage your saved debit and credit cards securely.
            Choose a default card for future eligible payments.
          </p>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-7 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  Your saved cards
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {cards.length} saved payment method(s)
                </p>
              </div>

              <span className="rounded-lg bg-blue-50 p-3 text-xl">
                💳
              </span>
            </div>

            {cards.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                <div className="text-4xl">💳</div>
                <h3 className="mt-3 font-bold">
                  No saved cards yet
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Add a debit or credit card to make future payments easier.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {cards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold uppercase text-slate-700">
                          {card.brand}
                        </div>

                        <div>
                          <p className="font-bold capitalize">
                            {card.brand} •••• {card.last4}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Expires {card.expMonth}/{card.expYear}
                          </p>
                        </div>
                      </div>

                      {card.isDefault && (
                        <span className="w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                          Default card
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                      {!card.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleDefault(card.id)}
                          disabled={!!actionId}
                          className="text-sm font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50"
                        >
                          {actionId === card.id
                            ? "Please wait..."
                            : "Make default"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemove(card.id)}
                        disabled={!!actionId}
                        className="text-sm font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                      >
                        Remove card
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!clientSecret && (
              <button
                type="button"
                onClick={startCardSetup}
                disabled={startingSetup || !token}
                className="mt-6 w-full rounded-xl bg-blue-700 px-5 py-4 font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-50"
              >
                {startingSetup
                  ? "Preparing secure card form..."
                  : "+ Add a Debit or Credit Card"}
              </button>
            )}

            {clientSecret && stripePromise && (
              <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/50 p-5">
                <h3 className="mb-5 font-bold text-slate-900">
                  Add a new payment card
                </h3>

                <Elements
                  stripe={stripePromise}
                  options={{ clientSecret }}
                >
                  <CardSetupForm
                    clientSecret={clientSecret}
                    email={email}
                    token={token}
                    onSuccess={async () => {
                      setClientSecret("");
                      setMessage("Your card was saved successfully.");
                      await loadCards(token);
                    }}
                    onCancel={() => setClientSecret("")}
                  />
                </Elements>
              </div>
            )}
          </section>

          <aside className="space-y-5">
            <div className="rounded-2xl bg-gradient-to-br from-[#0b1d42] to-[#2454a0] p-7 text-white shadow-lg">
              <div className="text-2xl">🔒</div>
              <h2 className="mt-4 text-xl font-bold">
                Secure payments
              </h2>
              <p className="mt-3 text-sm leading-6 text-blue-100">
                Your payment information is processed securely
                through Stripe. Tap Aiwens never stores your full
                card number or CVV.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold">Accepted payment methods</h3>

              <div className="mt-4 flex flex-wrap gap-2">
                {["VISA", "Mastercard", "AMEX", "Discover"].map(
                  (brand) => (
                    <span
                      key={brand}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-extrabold text-slate-600"
                    >
                      {brand}
                    </span>
                  )
                )}
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500">
                Actual card acceptance depends on Stripe account
                settings and card eligibility.
              </p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-6">
              <h3 className="font-bold text-blue-950">
                Automatic payments
              </h3>
              <p className="mt-2 text-sm leading-6 text-blue-800">
                Recurring airtime and data payment schedules
                will be managed separately. Saving a card does
                not authorize automatic charges.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-7 text-center text-sm text-slate-500">
        © 2026 Tap Aiwens. Connecting the world, one recharge at a time.
      </footer>
      <CustomerBottomNav />
    </main>
  );
}

export default function PaymentMethodsPage() {
  if (!stripePromise) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <p className="text-center text-red-700">
          Stripe publishable key is not configured.
        </p>
      </main>
    );
  }

  return <PaymentMethodsContent />;
}
