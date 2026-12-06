
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";

type Country = {
  name: string;
  code: string;
  flag: string;
};

type ReloadlyOperator = {
  id: number;
  operatorId: number;
  name: string;
  bundle: boolean;
  status: string;
  logoUrls?: string[];
  senderCurrencyCode: string;
  senderCurrencySymbol: string;
  destinationCurrencyCode: string;
  destinationCurrencySymbol: string;
  fx?: {
    rate: number;
    currencyCode: string;
  };
  fixedAmounts?: number[];
  fixedAmountsDescriptions?: Record<string, string>;
};

type DataBundle = {
  id: string;
  operatorId: number;
  operatorName: string;
  country: string;
  countryCode: string;
  flag: string;
  amount: number;
  description: string;
  logo?: string;
  currency: string;
  destinationCurrencyCode: string;
  destinationCurrencySymbol: string;
  fxRate: number | null;
  duration: string;
};

const countries: Country[] = [
  { name: "Haiti", code: "HT", flag: "🇭🇹" },
  { name: "Dominican Republic", code: "DO", flag: "🇩🇴" },
  { name: "Jamaica", code: "JM", flag: "🇯🇲" },
  { name: "Chile", code: "CL", flag: "🇨🇱" },
  { name: "Ghana", code: "GH", flag: "🇬🇭" },
];

export default function DataBundlesPage() {
  const router = useRouter();

  const [country, setCountry] = useState("HT");
  const [bundles, setBundles] = useState<DataBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  const [selectedBundle, setSelectedBundle] =
    useState<DataBundle | null>(null);

  const [phone, setPhone] = useState("");

  // Load real data bundles from Reloadly.
  useEffect(() => {
    const controller = new AbortController();

    async function loadBundles() {
      setLoading(true);
      setError("");
      setBundles([]);
      setSelectedBundle(null);
      setPhone("");

      try {
        const response = await fetch(
          `/api/reloadly/data-bundles?countryCode=${country}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load data bundles."
          );
        }

        const countryInfo = countries.find(
          (item) => item.code === country
        );

        const operators: ReloadlyOperator[] = data.operators || [];

        const availableBundles: DataBundle[] = operators
          .filter(
            (operator) =>
              operator.bundle &&
              operator.status?.toUpperCase() === "ACTIVE"
          )
          .flatMap((operator) =>
            (operator.fixedAmounts || []).map((amount) => {
              const description =
                operator.fixedAmountsDescriptions?.[
                  amount.toFixed(2)
                ] ||
                operator.fixedAmountsDescriptions?.[
                  String(amount)
                ] ||
                "Data package provided by this mobile operator.";

              const durationMatch = description.match(
                /valid for\s+([^.,]+)/i
              );

              return {
                id: `${operator.id}-${amount}`,
                operatorId: operator.operatorId,
                operatorName: operator.name,
                country: countryInfo?.name || country,
                countryCode: country,
                flag: countryInfo?.flag || "🌍",
                amount,
                description,
                logo: operator.logoUrls?.[0],
                currency: operator.senderCurrencyCode || "USD",
                destinationCurrencyCode:
                  operator.destinationCurrencyCode || "",
                destinationCurrencySymbol:
                  operator.destinationCurrencySymbol ||
                  operator.destinationCurrencyCode ||
                  "",
                fxRate:
                  operator.fx?.rate &&
                  Number.isFinite(operator.fx.rate)
                    ? operator.fx.rate
                    : null,
                duration: durationMatch
                  ? durationMatch[1].trim()
                  : "See package details",
              };
            })
          );

        setBundles(availableBundles);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading bundles."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBundles();

    return () => controller.abort();
  }, [country, retryKey]);

  // Continue to checkout with the selected package.
  function continueToCheckout() {
    if (!selectedBundle) {
      alert("Please select a data package.");
      return;
    }

    const cleanedPhone = phone.replace(/\D/g, "");

    if (cleanedPhone.length < 7 || cleanedPhone.length > 15) {
      alert("Please enter a valid recipient phone number.");
      return;
    }

    const params = new URLSearchParams({
      type: "bundle",
      country: selectedBundle.country,
      countryCode: selectedBundle.countryCode,
      phone: cleanedPhone,
      amount: String(selectedBundle.amount),
      operatorId: String(selectedBundle.operatorId),
      operatorName: selectedBundle.operatorName,
      bundleDescription: selectedBundle.description,
      bundleDuration: selectedBundle.duration,
      fxRate: selectedBundle.fxRate
        ? String(selectedBundle.fxRate)
        : "",
      destinationCurrencyCode:
        selectedBundle.destinationCurrencyCode,
      destinationCurrencySymbol:
        selectedBundle.destinationCurrencySymbol,
    });

    router.push(`/checkout?${params.toString()}`);
  }

  const selectedCountry = countries.find(
    (item) => item.code === country
  );

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#f4f7fc]">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071936] via-[#0b2450] to-[#1744a5] px-6 py-16 text-white md:py-20">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />

          <div className="relative mx-auto max-w-7xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-sm text-blue-100">
              📶 Mobile internet
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              Data Plans
              <span className="block text-blue-300">
                Without Borders.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-8 text-blue-100/80">
              Keep your loved ones connected with mobile internet packages.
              Explore real data plans from mobile operators.
            </p>

            <div className="mt-8 flex flex-wrap gap-6 text-sm text-blue-100">
              <span>📱 Mobile internet</span>
              <span>🌍 Global connections</span>
              <span>⚡ Easy selection</span>
            </div>
          </div>
        </section>

        {/* BUNDLES */}
        <section className="px-6 py-12 md:py-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">
                  Explore Data Packages
                </h2>

                <p className="mt-2 text-gray-500">
                  Find the right mobile data package for your destination.
                </p>
              </div>

              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="min-w-[220px] rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              >
                {countries.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.flag} {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
                {loading
                  ? "Loading packages..."
                  : `${bundles.length} packages available`}
              </div>

              <p className="text-sm text-gray-400">
                Prices shown in USD
              </p>
            </div>

            {/* LOADING */}
            {loading && (
              <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                <p className="mt-5 font-medium text-gray-700">
                  Loading real data packages...
                </p>
                <p className="mt-2 text-sm text-gray-400">
                  Connecting to Reloadly.
                </p>
              </div>
            )}

            {/* ERROR */}
            {!loading && error && (
              <div className="rounded-3xl border border-red-100 bg-red-50 px-6 py-12 text-center">
                <div className="text-4xl">⚠️</div>

                <h3 className="mt-4 text-xl font-bold text-red-900">
                  Could not load packages
                </h3>

                <p className="mt-2 text-sm text-red-700">
                  {error}
                </p>

                <button
                  onClick={() => setRetryKey((value) => value + 1)}
                  className="mt-5 rounded-xl bg-red-600 px-6 py-3 font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            )}

            {/* PACKAGE CARDS */}
            {!loading && !error && bundles.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {bundles.map((bundle) => (
                  <div
                    key={bundle.id}
                    className={`group relative overflow-hidden rounded-3xl border bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                      selectedBundle?.id === bundle.id
                        ? "border-blue-500 ring-2 ring-blue-100"
                        : "border-gray-100 hover:border-blue-200"
                    }`}
                  >
                    <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-50 transition group-hover:bg-blue-100/70" />

                    <div className="relative">
                      <div className="flex items-center justify-between">
                        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 text-4xl shadow-sm">
                          {bundle.logo ? (
                            <img
                              src={bundle.logo}
                              alt={`${bundle.operatorName} logo`}
                              className="h-full w-full object-contain p-2"
                            />
                          ) : (
                            bundle.flag
                          )}
                        </div>

                        <span className="rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700">
                          ⏱ {bundle.duration}
                        </span>
                      </div>

                      <p className="mt-6 text-sm font-medium text-gray-500">
                        {bundle.country}
                      </p>

                      <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900">
                        {bundle.operatorName}
                      </h3>

                      <p className="mt-2 text-sm font-semibold text-blue-700">
                        Data package
                      </p>

                      <p className="mt-4 min-h-20 text-sm leading-6 text-gray-500">
                        {bundle.description}
                      </p>

                      <div className="mt-5 rounded-2xl bg-[#f4f7fc] p-5">
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-sm text-gray-500">
                              Package price
                            </p>

                            <p className="mt-1 text-3xl font-extrabold text-blue-700">
                              ${bundle.amount.toFixed(2)}
                            </p>
                          </div>

                          <span className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-gray-500 shadow-sm">
                            {bundle.currency}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedBundle(bundle);
                          setPhone("");
                        }}
                        className={`mt-6 flex w-full items-center justify-between rounded-2xl px-5 py-4 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl ${
                          selectedBundle?.id === bundle.id
                            ? "bg-emerald-600 shadow-emerald-600/20"
                            : "bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-600/20"
                        }`}
                      >
                        <span>
                          {selectedBundle?.id === bundle.id
                            ? "✓ Package Selected"
                            : "Select Package"}
                        </span>
                        <span>→</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* EMPTY STATE */}
            {!loading && !error && bundles.length === 0 && (
              <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
                <div className="text-5xl">📶</div>

                <h3 className="mt-4 text-xl font-bold text-gray-900">
                  No packages available
                </h3>

                <p className="mt-2 text-gray-500">
                  Reloadly did not return any active data bundles for{" "}
                  {selectedCountry?.name || "this country"} in the current
                  environment.
                </p>
              </div>
            )}

            {/* SELECTED PACKAGE AND RECIPIENT */}
            {selectedBundle && (
              <div className="mt-10 rounded-3xl border border-blue-100 bg-white p-7 shadow-sm">
                <p className="text-sm font-semibold text-blue-600">
                  COMPLETE YOUR PACKAGE SELECTION
                </p>

                <div className="mt-3 flex flex-wrap items-start justify-between gap-5">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {selectedBundle.operatorName}
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                      {selectedBundle.description}
                    </p>

                    <p className="mt-3 text-sm text-gray-500">
                      Operator ID: {selectedBundle.operatorId}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">
                      Package price
                    </p>
                    <p className="text-3xl font-extrabold text-blue-700">
                      ${selectedBundle.amount.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="mt-7">
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Recipient Phone Number
                  </label>

                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter recipient phone number"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-4 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />

                  <p className="mt-2 text-xs text-gray-400">
                    Enter the number that should receive this data package.
                    Include the country code if required.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={continueToCheckout}
                  disabled={
                    phone.replace(/\D/g, "").length < 7 ||
                    phone.replace(/\D/g, "").length > 15
                  }
                  className="mt-6 flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Continue to Checkout</span>
                  <span>→</span>
                </button>

                <p className="mt-4 text-center text-xs text-gray-400">
                  Your package and recipient details will be passed to checkout.
                </p>
              </div>
            )}

            {/* SANDBOX NOTICE */}
            <div className="mt-12 rounded-3xl border border-blue-100 bg-blue-50 p-7">
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl">
                  ℹ️
                </div>

                <div>
                  <h3 className="font-bold text-blue-900">
                    Reloadly Sandbox Data
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-blue-800">
                    Packages and prices are retrieved from Reloadly. This
                    application is currently using Sandbox mode. Selecting a
                    package does not submit a payment or purchase a data bundle.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TRUST */}
        <section className="border-t border-gray-200 bg-white px-6 py-10">
          <div className="mx-auto grid max-w-7xl gap-6 sm:grid-cols-3">
            <div className="text-center">
              <div className="text-3xl">📶</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Stay Connected
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Mobile internet for everyday needs.
              </p>
            </div>

            <div className="text-center">
              <div className="text-3xl">🌍</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Across Borders
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Connecting families and friends.
              </p>
            </div>

            <div className="text-center">
              <div className="text-3xl">⚡</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Easy Selection
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Explore packages in a few steps.
              </p>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="bg-[#071936] px-6 py-8 text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🌎</span>
              <span className="font-bold">
                Global<span className="text-blue-400">Recharge</span>
              </span>
            </div>

            <p className="text-sm text-gray-400">
              © 2026 GlobalRecharge. Global connectivity made simple.
            </p>
          </div>
        </footer>
      </main>
    </>
  );
}
