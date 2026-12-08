
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";

type Country = {
  name: string;
  isoName: string;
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

export default function DataBundlesPage() {
  const router = useRouter();

  const [country, setCountry] = useState("HT");
  const [countries, setCountries] = useState<Country[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countriesError, setCountriesError] = useState("");
  const [bundles, setBundles] = useState<DataBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  const [selectedBundle, setSelectedBundle] =
    useState<DataBundle | null>(null);

  const [phone, setPhone] = useState("");

  // Load every country supported by Reloadly.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCountries() {
      try {
        setCountriesLoading(true);
        setCountriesError("");

        const response = await fetch("/api/reloadly/countries", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.countries)) {
          throw new Error(data.message || "Could not load supported countries.");
        }

        const loadedCountries: Country[] = data.countries
          .filter(
            (item: any) =>
              typeof item.name === "string" &&
              typeof item.isoName === "string"
          )
          .map((item: any) => ({
            name: item.name,
            isoName: item.isoName.toUpperCase(),
            flag: item.isoName
              .toUpperCase()
              .replace(/./g, (char: string) =>
                String.fromCodePoint(127397 + char.charCodeAt(0))
              ),
          }))
          .sort((a: Country, b: Country) => a.name.localeCompare(b.name));

        setCountries(loadedCountries);

        if (loadedCountries.length > 0 && !loadedCountries.some((item) => item.isoName === country)) {
          const haiti = loadedCountries.find((item) => item.isoName === "HT");
          setCountry(haiti?.isoName || loadedCountries[0].isoName);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setCountriesError(
          err instanceof Error ? err.message : "Unable to load countries."
        );
      } finally {
        if (!controller.signal.aborted) setCountriesLoading(false);
      }
    }

    loadCountries();
    return () => controller.abort();
  }, []);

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
          (item) => item.isoName === country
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
  }, [country, retryKey, countries]);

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
    (item) => item.isoName === country
  );

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#f4f7fc]">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071936] via-[#0b2450] to-[#1744a5] px-4 py-6 text-white sm:px-6 sm:py-8 lg:py-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl sm:h-80 sm:w-80" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-purple-500/20 blur-3xl sm:h-80 sm:w-80" />

          <div className="relative mx-auto max-w-7xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-3 py-1.5 text-xs text-blue-100 sm:mb-5 sm:px-4 sm:py-2 sm:text-sm">
              📶 Mobile internet
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-2xl md:text-4xl">
              Data Plans
              <span className="block text-blue-300">
                Without Borders.
              </span>
            </h1>

            <p className="mt-2 max-w-2xl text-xs leading-5 text-blue-100/80 sm:mt-3 sm:text-sm sm:leading-6">
              Keep your loved ones connected with mobile internet packages.
              Explore real data plans from mobile operators.
            </p>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-blue-100 sm:mt-4 sm:text-xs">
              <span>📱 Mobile internet</span>
              <span>🌍 Global connections</span>
              <span>⚡ Easy selection</span>
            </div>
          </div>
        </section>

        {/* BUNDLES */}
        <section className="px-4 py-5 sm:px-6 sm:py-7 lg:py-9">
          <div className="mx-auto max-w-7xl">
            <div className="mb-4 flex flex-col items-stretch justify-between gap-2 sm:mb-5 sm:flex-row sm:items-end sm:gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 sm:text-2xl md:text-2xl">
                  Explore Data Packages
                </h2>

                <p className="mt-2 text-sm text-gray-500 sm:text-base">
                  Find the right mobile data package for your destination.
                </p>
              </div>

              <div className="w-full sm:w-auto sm:min-w-[220px]">
                <select
                  value={country}
                  disabled={countriesLoading || countries.length === 0}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-wait disabled:opacity-60 sm:py-3.5"
                >
                  {countriesLoading ? (
                    <option value="">Loading countries...</option>
                  ) : (
                    countries.map((item) => (
                      <option key={item.isoName} value={item.isoName}>
                        {item.flag} {item.name}
                      </option>
                    ))
                  )}
                </select>
                {countriesError && (
                  <p className="mt-1 text-xs text-red-600">{countriesError}</p>
                )}
              </div>
            </div>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs font-medium text-blue-700 sm:px-4 sm:text-sm">
                {loading
                  ? "Loading packages..."
                  : `${bundles.length} packages available`}
              </div>

              <p className="text-xs text-gray-400 sm:text-sm">
                Prices shown in USD
              </p>
            </div>

            {/* LOADING */}
            {loading && (
              <div className="rounded-2xl border border-gray-100 bg-white px-4 py-10 text-center shadow-sm sm:rounded-3xl sm:px-6 sm:py-14">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                <p className="mt-4 text-sm font-medium text-gray-700 sm:mt-5 sm:text-base">
                  Loading real data packages...
                </p>
                <p className="mt-2 text-xs text-gray-400 sm:text-sm">
                  Connecting to Reloadly.
                </p>
              </div>
            )}

            {/* ERROR */}
            {!loading && error && (
              <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-9 text-center sm:rounded-3xl sm:px-6 sm:py-12">
                <div className="text-4xl">⚠️</div>

                <h3 className="mt-3 text-lg font-bold text-red-900 sm:mt-4 sm:text-xl">
                  Could not load packages
                </h3>

                <p className="mt-2 break-words text-sm text-red-700">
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
              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                {bundles.map((bundle) => (
                  <div
                    key={bundle.id}
                    className={`group relative min-w-0 overflow-hidden rounded-xl border bg-white p-3 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:rounded-2xl sm:p-4 lg:p-5 ${
                      selectedBundle?.id === bundle.id
                        ? "border-blue-500 ring-2 ring-blue-100"
                        : "border-gray-100 hover:border-blue-200"
                    }`}
                  >
                    <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-blue-50 transition group-hover:bg-blue-100/70 sm:h-40 sm:w-40" />

                    <div className="relative">
                      <div className="flex min-w-0 items-center justify-between gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 text-2xl shadow-sm sm:h-12 sm:w-12 sm:text-2xl">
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

                        <span className="max-w-[65%] rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-right text-[10px] font-semibold leading-4 text-blue-700 sm:px-3 sm:text-xs">
                          ⏱ {bundle.duration}
                        </span>
                      </div>

                      <p className="mt-2 text-[11px] font-medium text-gray-500 sm:mt-3 sm:text-xs">
                        {bundle.country}
                      </p>

                      <h3 className="mt-1.5 break-words text-lg font-bold tracking-tight text-gray-900 sm:mt-1 sm:text-xl">
                        {bundle.operatorName}
                      </h3>

                      <p className="mt-2 text-xs font-semibold text-blue-700">
                        Data package
                      </p>

                      <p className="mt-2 text-xs leading-4 text-gray-500 sm:mt-2 sm:text-sm sm:leading-5">
                        {bundle.description}
                      </p>

                      <div className="mt-3 rounded-lg bg-[#f4f7fc] p-3 sm:mt-3 sm:p-3.5">
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-sm text-gray-500">
                              Package price
                            </p>

                            <p className="mt-1 text-xl font-bold text-blue-700 sm:text-2xl">
                              ${bundle.amount.toFixed(2)}
                            </p>
                          </div>

                          <span className="rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-semibold text-gray-500 shadow-sm sm:px-3 sm:py-2 sm:text-xs">
                            {bundle.currency}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedBundle(bundle);
                          setPhone("");
                        }}
                        className={`mt-3 flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl sm:mt-6 sm:rounded-2xl sm:px-5 sm:py-4 sm:text-base ${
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
              <div className="rounded-2xl border border-gray-100 bg-white px-4 py-10 text-center shadow-sm sm:rounded-3xl sm:px-6 sm:py-14">
                <div className="text-5xl">📶</div>

                <h3 className="mt-3 text-lg font-bold text-gray-900 sm:mt-4 sm:text-xl">
                  No packages available
                </h3>

                <p className="mt-2 text-sm text-gray-500 sm:text-base">
                  Reloadly did not return any active data bundles for{" "}
                  {selectedCountry?.name || "this country"} in the current
                  environment.
                </p>
              </div>
            )}

            {/* SELECTED PACKAGE: QUICK CHECKOUT MODAL */}
            {selectedBundle && (
              <div
                className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setSelectedBundle(null);
                }}
              >
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="bundle-modal-title"
                  className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
                >
                  <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600">Next step</p>
                      <h3 id="bundle-modal-title" className="text-base font-bold text-gray-900 sm:text-lg">Complete your data package</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedBundle(null)}
                      aria-label="Close package details"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-600 transition hover:bg-gray-200"
                    >
                      ×
                    </button>
                  </div>

                  <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                    <div className="flex items-center gap-3 rounded-xl bg-[#f4f7fc] p-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white text-2xl">
                        {selectedBundle.logo ? (
                          <img src={selectedBundle.logo} alt={`${selectedBundle.operatorName} logo`} className="h-full w-full object-contain p-2" />
                        ) : selectedBundle.flag}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-gray-500">{selectedBundle.country} · {selectedBundle.duration}</p>
                        <p className="truncate font-bold text-gray-900">{selectedBundle.operatorName}</p>
                        <p className="text-xs text-gray-500">{selectedBundle.description}</p>
                      </div>
                      <p className="shrink-0 text-lg font-extrabold text-blue-700">${selectedBundle.amount.toFixed(2)}</p>
                    </div>

                    <div>
                      <label htmlFor="bundle-recipient-phone" className="mb-2 block text-sm font-semibold text-gray-800">
                        Recipient phone number
                      </label>
                      <input
                        id="bundle-recipient-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Enter recipient phone number"
                        className="w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-base text-gray-900 outline-none transition placeholder:text-sm placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      />
                      <p className="mt-2 text-xs text-gray-500">Enter the number that should receive this data package. Include the country code if required.</p>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 bg-white p-4 sm:px-5">
                    <button
                      type="button"
                      onClick={continueToCheckout}
                      disabled={phone.replace(/\D/g, "").length < 7 || phone.replace(/\D/g, "").length > 15}
                      className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
                    >
                      <span>Continue to Checkout</span>
                      <span>→</span>
                    </button>
                    <p className="mt-2 text-center text-[11px] text-gray-400">You can review your details on the next screen.</p>
                  </div>
                </section>
              </div>
            )}

            {/* SANDBOX NOTICE */}
            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-3 sm:mt-6 sm:p-4">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl sm:h-12 sm:w-12 sm:rounded-2xl sm:text-2xl">
                  ℹ️
                </div>

                <div>
                  <h3 className="font-bold text-blue-900">
                    Reloadly Sandbox Data
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-blue-800 sm:text-sm sm:leading-6">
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
        <section className="border-t border-gray-200 bg-white px-4 py-5 sm:px-6 sm:py-6">
          <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-3 sm:gap-5">
            <div className="text-center">
              <div className="text-2xl">📶</div>
              <h3 className="mt-2 font-bold text-gray-900 sm:mt-3">
                Stay Connected
              </h3>
              <p className="mt-1.5 text-xs text-gray-500 sm:mt-2 sm:text-sm">
                Mobile internet for everyday needs.
              </p>
            </div>

            <div className="text-center">
              <div className="text-2xl">🌍</div>
              <h3 className="mt-2 font-bold text-gray-900 sm:mt-3">
                Across Borders
              </h3>
              <p className="mt-1.5 text-xs text-gray-500 sm:mt-2 sm:text-sm">
                Connecting families and friends.
              </p>
            </div>

            <div className="text-center">
              <div className="text-2xl">⚡</div>
              <h3 className="mt-2 font-bold text-gray-900 sm:mt-3">
                Easy Selection
              </h3>
              <p className="mt-1.5 text-xs text-gray-500 sm:mt-2 sm:text-sm">
                Explore packages in a few steps.
              </p>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="bg-[#071936] px-4 py-4 text-white sm:px-6 sm:py-5">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🌎</span>
              <span className="font-bold">
                Global<span className="text-blue-400">Recharge</span>
              </span>
            </div>

            <p className="text-xs text-gray-400 sm:text-sm">
              © 2026 Tap Aiwens. Global connectivity made simple.
            </p>
          </div>
        </footer>
      </main>
    </>
  );
}
