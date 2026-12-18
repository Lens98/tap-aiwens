
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import CustomerBottomNav from "../components/CustomerBottomNav";
type Country = {
  name: string;
  isoName: string;
};

function getFlagEmoji(countryCode: string) {
  return countryCode
    .toUpperCase()
    .replace(/./g, (char) =>
      String.fromCodePoint(127397 + char.charCodeAt(0))
    );
}
function getFlagImage(isoName: string) {
  return `https://flagcdn.com/w40/${isoName.toLowerCase()}.png`;
}
type Operator = {
  id: number;
  operatorId: number;
  name: string;
  logoUrls?: string[];
  status?: string;
  denominationType?: string;
  minAmount?: number;
  maxAmount?: number;
  suggestedAmounts?: number[];
  fixedAmounts?: number[];
  mostPopularAmount?: number;
  fx?: {
  rate: number;
  currencyCode: string;
};
destinationCurrencyCode?: string;
destinationCurrencySymbol?: string;
};

type DetectionStatus = "idle" | "loading" | "success" | "error";

function RechargeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

const [country, setCountry] = useState("Haiti");
const [countries, setCountries] = useState<Country[]>([]);
const [countriesLoading, setCountriesLoading] = useState(true);
const [countriesError, setCountriesError] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("10");

  const [operator, setOperator] = useState<Operator | null>(null);
  const [detectionStatus, setDetectionStatus] =
    useState<DetectionStatus>("idle");
  const [detectionMessage, setDetectionMessage] = useState("");

  // Operator limits and available denominations.
  const minimumAmount = operator?.minAmount ?? 2;
  const maximumAmount = operator?.maxAmount ?? 100;

  const availableAmounts =
    operator?.suggestedAmounts?.length
      ? operator.suggestedAmounts
      : operator?.fixedAmounts ?? [];

  const isRangeOperator =
    operator?.denominationType?.toUpperCase() === "RANGE";

    // Load supported countries from Reloadly.
useEffect(() => {
  async function loadCountries() {
    try {
      setCountriesLoading(true);
      setCountriesError("");

      const response = await fetch("/api/reloadly/countries");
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
          isoName: item.isoName,
        }))
        .sort((a: Country, b: Country) =>
          a.name.localeCompare(b.name)
        );

      setCountries(loadedCountries);

      if (
        loadedCountries.length > 0 &&
        !loadedCountries.some((item) => item.name === "Haiti")
      ) {
        setCountry(loadedCountries[0].name);
      }
    } catch (error) {
      setCountriesError(
        error instanceof Error
          ? error.message
          : "Unable to load countries."
      );
    } finally {
      setCountriesLoading(false);
    }
  }

  loadCountries();
}, []);

// Load country from the URL when provided.
useEffect(() => {
  if (countriesLoading || countries.length === 0) return;

  const selectedCountry = searchParams.get("country");

  if (selectedCountry && countries.some((c) => c.name === selectedCountry)) {
    setCountry(selectedCountry);
  }
}, [searchParams, countries, countriesLoading]);

  // Automatically detect the mobile operator.
  useEffect(() => {
    if (countriesLoading || countries.length === 0) return;
    const selectedCountry = countries.find((c) => c.name === country);
    const countryCode = selectedCountry?.isoName;
    const cleanedPhone = phone.replace(/\D/g, "");

    setOperator(null);
    setDetectionMessage("");

    if (!countryCode || cleanedPhone.length < 7) {
      setDetectionStatus("idle");
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setDetectionStatus("loading");
      setDetectionMessage("Identifying mobile operator...");

      try {
        const response = await fetch("/api/reloadly/auto-detect", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone: cleanedPhone,
            countryCode,
          }),
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.operator) {
          throw new Error(
            data.message || "Could not identify the mobile operator."
          );
        }

        const detectedOperator = data.operator as Operator;

        setOperator(detectedOperator);
        setDetectionStatus("success");
        setDetectionMessage("Mobile operator identified successfully.");

        // Select a valid starting amount for this operator.
        if (detectedOperator.denominationType?.toUpperCase() === "RANGE") {
          const min = detectedOperator.minAmount ?? 2;
          const max = detectedOperator.maxAmount ?? 100;
          const preferred = detectedOperator.mostPopularAmount ?? 10;
          const defaultAmount = Math.min(max, Math.max(min, preferred));

          setAmount(String(defaultAmount));
        } else {
          const fixed =
            detectedOperator.suggestedAmounts?.length
              ? detectedOperator.suggestedAmounts
              : detectedOperator.fixedAmounts ?? [];

          if (fixed.length > 0) {
            setAmount(String(fixed[0]));
          } else {
            setAmount("");
          }
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setOperator(null);
        setDetectionStatus("error");
        setDetectionMessage(
          error instanceof Error
            ? error.message
            : "Unable to identify the mobile operator."
        );
      }
    }, 700);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [country, phone, countries, countriesLoading]);

  // Validate and continue to checkout.
  function continueToCheckout() {
    if (!country || !phone || !amount) {
      alert("Please complete all recharge details.");
      return;
    }

    if (detectionStatus !== "success" || !operator) {
      alert("Please wait until the mobile operator has been identified.");
      return;
    }

    if (operator.status && operator.status.toUpperCase() !== "ACTIVE") {
      alert("This mobile operator is currently unavailable.");
      return;
    }

    const rechargeAmount = Number(amount);

    if (!Number.isFinite(rechargeAmount) || rechargeAmount <= 0) {
      alert("Please enter a valid recharge amount.");
      return;
    }

    if (isRangeOperator) {
      if (
        rechargeAmount < minimumAmount ||
        rechargeAmount > maximumAmount
      ) {
        alert(
          `Please enter an amount between $${minimumAmount} and $${maximumAmount}.`
        );
        return;
      }
    } else if (!availableAmounts.includes(rechargeAmount)) {
      alert("Please select one of the available recharge amounts.");
      return;
    }

    
router.push(
  `/checkout?country=${encodeURIComponent(country)}` +
    `&phone=${encodeURIComponent(phone)}` +
    `&amount=${encodeURIComponent(amount)}` +
    `&operatorId=${operator.operatorId}` +
    `&operatorName=${encodeURIComponent(operator.name)}` +
    `&fxRate=${operator.fx?.rate ?? ""}` +
    `&destinationCurrencyCode=${encodeURIComponent(operator.destinationCurrencyCode || operator.fx?.currencyCode || "")}` +
    `&destinationCurrencySymbol=${encodeURIComponent(operator.destinationCurrencySymbol || operator.destinationCurrencyCode || operator.fx?.currencyCode || "")}`
);
  }

  const selectedFlag =
  getFlagEmoji(countries.find((c) => c.name === country)?.isoName || "") ||
  "🌍";
  const destinationAmount =
  operator?.fx?.rate && Number(amount) > 0
    ? Number(amount) * operator.fx.rate
    : null;

const destinationCurrency =
  operator?.destinationCurrencyCode ||
  operator?.fx?.currencyCode ||
  "";

const destinationSymbol =
  operator?.destinationCurrencySymbol ||
  destinationCurrency;
  const amountIsValid =
    operator !== null &&
    amount.trim() !== "" &&
    Number.isFinite(Number(amount)) &&
    Number(amount) > 0 &&
    (isRangeOperator
      ? Number(amount) >= minimumAmount && Number(amount) <= maximumAmount
      : availableAmounts.includes(Number(amount)));

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#f4f7fc] pb-24 md:pb-0">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071936] via-[#0b2450] to-[#1744a5] px-4 py-8 text-white sm:px-6 sm:py-10 lg:py-12">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />

          <div className="relative mx-auto max-w-7xl">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-3 py-1.5 text-xs text-blue-100 sm:text-sm">
                🌍 Global connectivity made simple
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
                Send Airtime
                <span className="block text-blue-300">
                  Anywhere in the World.
                </span>
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/80 sm:text-base sm:leading-7">
                Recharge your loved ones in seconds. Easy, convenient and
                designed to connect families across borders.
              </p>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-blue-100 sm:text-sm">
                <span>✓ Easy recharge</span>
                <span>✓ Multiple destinations</span>
                <span>✓ Simple checkout</span>
              </div>
            </div>
          </div>
        </section>

        {/* FORM AREA */}
        <section className="relative px-3 pb-10 pt-5 sm:px-6 sm:pb-14 sm:pt-7 lg:pt-9">
          <div className="mx-auto max-w-7xl">
            <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.85fr)] lg:gap-7">
              {/* RECHARGE FORM */}
              <div className="min-w-0 rounded-2xl border border-gray-100 bg-white p-4 shadow-lg shadow-blue-900/5 sm:p-6 lg:p-7">
                <div className="mb-6">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-2xl">
                    📱
                  </div>

                  <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
                    Mobile Recharge
                  </h2>

                  <p className="mt-1.5 text-sm text-gray-500">
                    Enter the recipient's details below.
                  </p>
                </div>

              {/* COUNTRY */}
<div className="mb-6">
  <label className="mb-2 block text-sm font-semibold text-gray-700">
    Destination Country
  </label>

  <select
    value={country}
    disabled={countriesLoading || countries.length === 0}
    onChange={(e) => {
      setCountry(e.target.value);
      setPhone("");
      setOperator(null);
      setAmount("10");
    }}
    className="w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:opacity-60 sm:px-4 sm:py-3.5"
  >
    {countriesLoading ? (
      <option value="">Loading countries...</option>
    ) : (
      countries.map((item) => (
        <option key={item.isoName} value={item.name}>
          {item.name}
        </option>
      ))
    )}
  </select>

  {countriesError && (
    <p className="mt-2 text-sm text-red-600">{countriesError}</p>
  )}

  {!countriesLoading && countries.length > 0 && (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
      <img
        src={getFlagImage(
          countries.find((c) => c.name === country)?.isoName || "ht"
        )}
        alt={`${country} flag`}
        className="h-6 w-9 rounded object-cover"
      />
      <span className="font-medium text-gray-800">{country}</span>
    </div>
  )}
</div>

                {/* PHONE */}
                <div className="mb-6">
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Recipient Phone Number
                  </label>

                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter phone number"
                    className="w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 sm:px-4 sm:py-3.5"
                  />

                  <p className="mt-2 text-xs text-gray-400">
                    Enter the recipient's phone number, including the country
                    code if required.
                  </p>

                  {/* OPERATOR DETECTION */}
                  {detectionStatus === "loading" && (
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700 sm:p-4">
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Identifying mobile operator...
                    </div>
                  )}

                  {detectionStatus === "success" && operator && (
                    <div className="mt-3 flex min-w-0 items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-3 sm:p-4">
                      {operator.logoUrls?.[0] && (
                        <img
                          src={operator.logoUrls[0]}
                          alt={`${operator.name} logo`}
                          className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1"
                        />
                      )}

                      <div>
                        <p className="text-xs font-medium text-green-700">
                          Mobile operator identified
                        </p>
                        <p className="font-bold text-gray-900">
                          {operator.name}
                        </p>
                        <p className="text-xs text-green-700">
                          Operator ID: {operator.operatorId}
                        </p>
                      </div>

                      <span className="ml-auto text-xl text-green-600">
                        ✓
                      </span>
                    </div>
                  )}

                  {detectionStatus === "error" && (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 sm:p-4">
                      {detectionMessage}
                    </div>
                  )}
                </div>

                {/* DYNAMIC RECHARGE AMOUNT */}
                <div className="mb-6">
                  <label className="mb-3 block text-sm font-semibold text-gray-700">
                    Select Recharge Amount
                  </label>

                  {!operator ? (
                    <p className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                      Enter a phone number and identify the mobile operator to
                      see available recharge amounts.
                    </p>
                  ) : (
                    <>
                      <p className="mb-3 text-sm text-gray-500">
                        Available range:{" "}
                        {isRangeOperator
                          ? `$${minimumAmount} – $${maximumAmount} USD`
                          : "Select one of the supported amounts"}
                      </p>

                      {availableAmounts.length > 0 && (
  <div className="mb-4">
    <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-gray-100">
      {availableAmounts.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setAmount(String(value))}
          className={`min-w-[76px] shrink-0 rounded-xl border-2 px-4 py-3 text-base font-bold transition ${
            amount === String(value)
              ? "border-blue-600 bg-blue-600 text-white shadow-md"
              : "border-gray-200 bg-white text-gray-700 hover:border-blue-300"
          }`}
        >
          ${value}
        </button>
      ))}
    </div>
    <p className="mt-1 text-xs text-gray-400">
      Swipe left or right to see more amounts.
    </p>
  </div>
)}

                      {isRangeOperator && (
                        <>
                          <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Or enter another amount
                          </label>

                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
                              $
                            </span>

                            <input
                              type="number"
                              min={minimumAmount}
                              max={maximumAmount}
                              step="any"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              className="w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 py-3 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 sm:px-4 sm:pl-9"
                            />
                          </div>

                          <p className="mt-2 text-xs text-gray-400">
                            Minimum ${minimumAmount} · Maximum ${maximumAmount}
                          </p>
                        </>
                      )}

                      {!amountIsValid && amount !== "" && (
                        <p className="mt-3 text-sm text-red-600">
                          {isRangeOperator
                            ? `Choose an amount between $${minimumAmount} and $${maximumAmount}.`
                            : "Please select a supported recharge amount."}
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* CHECKOUT BUTTON */}
                <button
                  onClick={continueToCheckout}
                  disabled={
                    detectionStatus !== "success" ||
                    !operator ||
                    !amountIsValid
                  }
                  className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 sm:py-4"
                >
                  Continue to Checkout →
                </button>

                <div className="mt-5 flex items-center justify-center gap-2 text-sm text-gray-400">
                  <span>🔒</span>
                  <span>Secure and simple checkout</span>
                </div>
              </div>
              {/* MOBILE RECHARGE SUMMARY */}
<div className="mt-6 rounded-2xl bg-gradient-to-br from-[#071936] to-[#1744a5] p-4 text-white shadow-lg lg:hidden">
  <p className="text-xs font-semibold text-blue-200">
    YOUR RECHARGE
  </p>

  <h3 className="mt-2 text-xl font-bold">
    Recharge Summary
  </h3>

  <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-white/10 p-3">
    <div className="flex justify-between gap-3">
      <span className="text-sm text-blue-200">Destination</span>
      <span className="text-right font-semibold">{selectedFlag} {country}</span>
    </div>

    <div className="flex justify-between gap-3">
      <span className="text-sm text-blue-200">Phone</span>
      <span className="text-right font-semibold">{phone || "Not entered yet"}</span>
    </div>

    {operator && (
      <div className="flex justify-between gap-3">
        <span className="text-sm text-blue-200">Operator</span>
        <span className="text-right font-semibold">{operator.name}</span>
      </div>
    )}
  </div>

  <div className="mt-4 flex justify-between">
    <span className="text-sm text-blue-200">Recharge Amount</span>
    <span className="font-bold">${(Number(amount) || 0).toFixed(2)}</span>
  </div>

  <div className="mt-3 flex justify-between">
    <span className="text-sm text-blue-200">Service Fee</span>
    <span className="font-semibold">
      ${(Math.max(99, Math.round((Number(amount) || 0) * 5)) / 100).toFixed(2)}
    </span>
  </div>

  <div className="mt-4 flex justify-between border-t border-white/20 pt-4">
    <span className="font-bold">Total to Pay</span>
    <span className="text-2xl font-extrabold text-emerald-300">
      {(
        (Number(amount) || 0) +
        Math.max(99, Math.round((Number(amount) || 0) * 5)) / 100
      ).toFixed(2)}
    </span>
  </div>

  <div className="mt-4 border-t border-white/20 pt-4">
    <p className="text-sm text-blue-200">Estimated recipient receives</p>
    <p className="mt-1 text-xl font-extrabold text-emerald-300">
      {destinationAmount !== null
        ? `${destinationSymbol} ${destinationAmount.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
        : "Estimate unavailable"}
    </p>
  </div>
</div>

              {/* SUMMARY */}
              <div className="hidden min-w-0 space-y-4 lg:sticky lg:top-24 lg:block">
                <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#071936] to-[#1744a5] p-4 text-white shadow-lg sm:p-6">
                  <p className="text-sm font-medium text-blue-200">
                    YOUR RECHARGE
                  </p>

                  <h2 className="mt-2 text-xl font-bold sm:mt-3 sm:text-2xl">
                    Recharge Summary
                  </h2>

                 <div className="mt-4 rounded-xl border border-white/10 bg-white/10 p-3 sm:mt-5 sm:p-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-3xl">
                        {selectedFlag}
                      </div>

                      <div>
                        <p className="text-sm text-blue-200">Destination</p>
                        <p className="font-semibold">{country}</p>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-white/10 pt-4">
                      <p className="text-sm text-blue-200">
                        Recipient phone
                      </p>
                      <p className="mt-1 font-medium">
                        {phone || "Not entered yet"}
                      </p>
                    </div>

                    {operator && (
                      <div className="mt-5 border-t border-white/10 pt-5">
                        <p className="text-sm text-blue-200">
                          Mobile operator
                        </p>
                        <p className="mt-1 font-semibold">{operator.name}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 sm:mt-5">
                    <p className="text-sm text-blue-200">
                      Selected amount
                    </p>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-2xl font-extrabold sm:text-4xl">
                        ${(Number(amount) || 0).toFixed(2)}
                      </span>

                      <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-sm font-semibold text-emerald-300">
                        USD
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 space-y-3 border-t border-white/20 pt-4 sm:mt-5 sm:pt-5">
  <div className="flex items-center justify-between text-sm">
    <span className="text-blue-200">Service Fee</span>
    <span className="font-semibold">
      ${(Math.max(99, Math.round((Number(amount) || 0) * 5)) / 100).toFixed(2)}
    </span>
  </div>

  <div className="flex items-center justify-between border-t border-white/20 pt-3">
    <span className="font-bold">Total to Pay</span>
    <span className="text-2xl font-extrabold text-emerald-300">
      ${(
        (Number(amount) || 0) +
        Math.max(99, Math.round((Number(amount) || 0) * 5)) / 100
      ).toFixed(2)}
    </span>
  </div>
</div>
  <p className="text-sm font-medium text-blue-200">
    Estimated recipient receives
  </p>

  {destinationAmount !== null ? (
    <p className="mt-2 text-xl font-extrabold text-emerald-300 sm:text-3xl">
      {destinationSymbol}{" "}
      {destinationAmount.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </p>
  ) : (
    <p className="mt-2 text-lg font-semibold text-blue-100">
      Estimate unavailable
    </p>
  )}

  <p className="mt-2 text-xs text-blue-200">
    This is an estimate. The final amount received may vary.
  </p>
</div>
                

                {/* BENEFITS */}
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
                  <h3 className="mb-4 text-base font-bold text-gray-900 sm:text-lg">
                    Why Tap Aiwens?
                  </h3>

                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg">
                        ⚡
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900">
                          Quick & Easy
                        </h4>
                        <p className="text-sm text-gray-500">
                          A simple recharge process.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                        🌍
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900">
                          Global Connection
                        </h4>
                        <p className="text-sm text-gray-500">
                          Help families stay connected.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-lg">
                        🛡️
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900">
                          Simple & Convenient
                        </h4>
                        <p className="text-sm text-gray-500">
                          Recharge from wherever you are.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER TRUST */}
        <section className="border-t border-gray-200 bg-white px-4 py-6 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-5 gap-y-2 text-center text-xs text-gray-500 sm:gap-8 sm:text-sm">
            <span>🌍 Connecting people worldwide</span>
            <span>📱 Mobile top-ups</span>
            <span>💙 Tap Aiwens</span>
          </div>
        </section>
        <CustomerBottomNav />
      </main>
    </>
  );
}

export default function RechargePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading recharge...
        </div>
      }
    >
      <RechargeContent />
    </Suspense>
  );
}
