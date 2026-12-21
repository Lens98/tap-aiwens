"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../../lib/supabase";
import Navbar from "../../components/Navbar";
import CustomerBottomNav from "../../components/CustomerBottomNav";

type Transaction = {
  id: string;
  reloadly_transaction_id: number | null;
  custom_identifier: string | null;
  transaction_type: "airtime" | "bundle" | "giftcard";
  country_code: string | null;
  recipient_phone: string | null;
  operator_id: number | null;
  operator_name: string | null;
  amount: number | string;
  sender_currency_code: string | null;
  delivered_amount: number | string | null;
  delivered_currency_code: string | null;
  bundle_description: string | null;
  bundle_duration: string | null;
  giftcard_product_id: number | null;
  giftcard_product_name: string | null;
  giftcard_brand: string | null;
  giftcard_recipient_email: string | null;
  giftcard_face_value: number | string | null;
  giftcard_currency_code: string | null;
  status: string;
  created_at: string;
};


function formatMoney(value: number | string | null, currency: string | null) {
  if (value === null || value === undefined || currency === null) return "—";

  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function statusStyle(status: string) {
  const normalized = status.toUpperCase();

  if (normalized === "SUCCESSFUL" || normalized === "SUCCESS") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized === "FAILED" || normalized === "REFUNDED") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-800";
}

export default function TransactionsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshingTransactionId, setRefreshingTransactionId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const loadTransactions = useCallback(async () => {
    setError("");

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.user) {
      setUser(null);
      setTransactions([]);
      setLoading(false);
      router.replace("/account");
      return;
    }

    setUser(session.user);

    const { data, error: queryError } = await supabase
      .from("transactions")
      
.select(
  "id, reloadly_transaction_id, custom_identifier, transaction_type, country_code, recipient_phone, operator_id, operator_name, amount, sender_currency_code, delivered_amount, delivered_currency_code, bundle_description, bundle_duration, giftcard_product_id, giftcard_product_name, giftcard_brand, giftcard_recipient_email, giftcard_face_value, giftcard_currency_code, status, created_at"
)

      .order("created_at", { ascending: false });

    if (queryError) {
      console.error("Could not load customer transactions:", queryError);
      setError(
        "We couldn't load your transactions. Please refresh the page and try again."
      );
      setTransactions([]);
    } else {
      setTransactions((data ?? []) as Transaction[]);
    }

    setLoading(false);
  }, [router]);

  useEffect(() => {
    let mounted = true;

    const start = async () => {
      await loadTransactions();
    };

    if (mounted) start();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session) {
        router.replace("/account");
      } else {
        setUser(session.user);
        void loadTransactions();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadTransactions, router]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setStatusMessage("");
    await loadTransactions();
    setRefreshing(false);
  };

  const handleRefreshTransactionStatus = async (transactionId: number | null) => {
    if (!transactionId) return;

    setRefreshingTransactionId(transactionId);
    setError("");
    setStatusMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        router.replace("/account");
        return;
      }

      const response = await fetch(
        `/api/reloadly/status?transactionId=${encodeURIComponent(transactionId)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not refresh this transaction.");
      }

      setTransactions((current) =>
        current.map((item) =>
          item.reloadly_transaction_id === transactionId
            ? { ...item, status: result.status }
            : item
        )
      );

      setStatusMessage(
        `Transaction ${transactionId} status updated: ${result.status}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not refresh transaction status. Please try again."
      );
    } finally {
      setRefreshingTransactionId(null);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-medium text-blue-700">
          Loading your transactions...
        </p>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-slate-50 pb-24 text-slate-900 md:pb-0">
      <Navbar />

      <section className="bg-gradient-to-br from-slate-950 via-blue-950 to-blue-900 px-5 py-12 text-white md:px-10">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-blue-200 transition hover:text-white"
          >
            ← Back to dashboard
          </Link>

          <p className="mt-8 text-sm font-semibold tracking-wider text-blue-300">
            CUSTOMER ACCOUNT
          </p>
          <h1 className="mt-3 text-3xl font-bold md:text-5xl">
            My Transactions
          </h1>
          <p className="mt-4 max-w-2xl text-blue-100/80">
            Review your airtime recharges and data bundle orders in one place.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 md:px-10">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold">Transaction history</h2>
            <p className="mt-1 text-sm text-slate-500">
              {transactions.length}{" "}
              {transactions.length === 1 ? "transaction" : "transactions"} found
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}
        {statusMessage && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            {statusMessage}
          </div>
        )}

        {transactions.length === 0 && !error ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="text-5xl">📋</div>
            <h3 className="mt-5 text-xl font-bold">No transactions yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              When you complete an airtime recharge or data bundle order, it
              will appear here.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/recharge"
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Start a recharge
              </Link>
              <Link
                href="/data-bundles"
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Browse data bundles
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
  {transactions.map((transaction) => (
    <article
      key={transaction.id}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      {/* Compact summary */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
              {transaction.transaction_type === "giftcard"
                ? "Gift Card"
                : transaction.transaction_type === "bundle"
                  ? "Data Bundle"
                  : "Airtime"}
            </span>

            <span
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(
                transaction.status
              )}`}
            >
              {transaction.status}
            </span>
          </div>

          <h3 className="truncate font-bold text-slate-900">
            {transaction.transaction_type === "giftcard"
              ? transaction.giftcard_product_name || "Gift Card"
              : transaction.operator_name || "Mobile recharge"}
          </h3>

          <p className="mt-1 truncate text-xs text-slate-500">
            {transaction.transaction_type === "giftcard"
              ? transaction.giftcard_recipient_email || "Recipient unavailable"
              : `${transaction.country_code || "—"} · ${transaction.recipient_phone || "—"}`}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {formatDate(transaction.created_at)}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-lg font-bold text-slate-900">
            {formatMoney(
              transaction.amount,
              transaction.sender_currency_code || "USD"
            )}
          </p>
          <p className="text-xs text-slate-400">Order amount</p>
        </div>
      </div>

      {/* Expandable details */}
      <details className="mt-3 border-t border-slate-100 pt-3">
        <summary className="cursor-pointer text-sm font-semibold text-blue-700">
          View transaction details
        </summary>

        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Transaction reference</p>
            <p className="break-all font-semibold text-slate-700">
              {transaction.custom_identifier ||
                transaction.reloadly_transaction_id ||
                "Not available"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Reloadly transaction ID</p>
            <p className="font-semibold text-slate-700">
              {transaction.reloadly_transaction_id ?? "Pending"}
            </p>
          </div>

          {transaction.transaction_type === "giftcard" ? (
            <>
              <div>
                <p className="text-xs text-slate-400">Gift card brand</p>
                <p className="font-semibold text-slate-700">
                  {transaction.giftcard_brand || "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Gift card value</p>
                <p className="font-semibold text-slate-700">
                  {formatMoney(
                    transaction.giftcard_face_value,
                    transaction.giftcard_currency_code
                  )}
                </p>
              </div>
            </>
          ) : (
            <>
              {transaction.bundle_description && (
                <div>
                  <p className="text-xs text-slate-400">Bundle</p>
                  <p className="font-semibold text-slate-700">
                    {transaction.bundle_description}
                    {transaction.bundle_duration
                      ? ` · ${transaction.bundle_duration}`
                      : ""}
                  </p>
                </div>
              )}

              {transaction.delivered_amount !== null && (
                <div>
                  <p className="text-xs text-slate-400">Delivered value</p>
                  <p className="font-semibold text-slate-700">
                    {formatMoney(
                      transaction.delivered_amount,
                      transaction.delivered_currency_code
                    )}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            handleRefreshTransactionStatus(
              transaction.reloadly_transaction_id
            )
          }
          disabled={
            transaction.transaction_type === "giftcard" ||
            !transaction.reloadly_transaction_id ||
            refreshingTransactionId === transaction.reloadly_transaction_id
          }
          className="mt-4 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {transaction.transaction_type === "giftcard"
            ? "Email delivery by Reloadly"
            : refreshingTransactionId === transaction.reloadly_transaction_id
              ? "Checking..."
              : "↻ Refresh status"}
        </button>
      </details>
    </article>
  ))}
</div>
        )}
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
        © 2026 Tap Aiwens. Connecting the world, one recharge at a time.
      </footer>
      <CustomerBottomNav />
    </main>
  );
}
