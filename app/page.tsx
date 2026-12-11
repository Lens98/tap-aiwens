
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "./components/Navbar";
import Image from "next/image";
import Link from "next/link";
type Country = {
  name: string;
  isoName: string;
};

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

function getFlagImage(isoName: string) {
  return `https://flagcdn.com/w40/${isoName.toLowerCase()}.png`;
}

export default function HomePage() {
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

  // Load countries from Reloadly.
  useEffect(() => {
    async function loadCountries() {
      try {
        setCountriesLoading(true);
        setCountriesError("");

        const response = await fetch("/api/reloadly/countries");
        const data = await response.json();

        if (
          !response.ok ||
          !data.success ||
          !Array.isArray(data.countries)
        ) {
          throw new Error(data.message || "Could not load countries.");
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

  // Automatically detect the operator using Reloadly.
  useEffect(() => {
    if (countriesLoading || countries.length === 0) return;

    const selectedCountry = countries.find(
      (item) => item.name === country
    );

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

        if (
          detectedOperator.denominationType?.toUpperCase() === "RANGE"
        ) {
          const min = detectedOperator.minAmount ?? 2;
          const max = detectedOperator.maxAmount ?? 100;
          const preferred = detectedOperator.mostPopularAmount ?? 10;

          setAmount(String(Math.min(max, Math.max(min, preferred))));
        } else {
          const fixed =
            detectedOperator.suggestedAmounts?.length
              ? detectedOperator.suggestedAmounts
              : detectedOperator.fixedAmounts ?? [];

          setAmount(fixed.length > 0 ? String(fixed[0]) : "");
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

  const minimumAmount = operator?.minAmount ?? 2;
  const maximumAmount = operator?.maxAmount ?? 100;

  const isRangeOperator =
    operator?.denominationType?.toUpperCase() === "RANGE";

  const availableAmounts = operator?.suggestedAmounts?.length
    ? operator.suggestedAmounts
    : operator?.fixedAmounts ?? [];

  const amountIsValid =
    operator !== null &&
    amount.trim() !== "" &&
    Number.isFinite(Number(amount)) &&
    Number(amount) > 0 &&
    (isRangeOperator
      ? Number(amount) >= minimumAmount &&
        Number(amount) <= maximumAmount
      : availableAmounts.includes(Number(amount)));

  const selectedCountryCode = countries.find(
    (item) => item.name === country
  )?.isoName;

  function handleRecharge() {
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
        `&destinationCurrencyCode=${encodeURIComponent(
          operator.destinationCurrencyCode ||
            operator.fx?.currencyCode ||
            ""
        )}` +
        `&destinationCurrencySymbol=${encodeURIComponent(
          operator.destinationCurrencySymbol ||
            operator.destinationCurrencyCode ||
            operator.fx?.currencyCode ||
            ""
        )}`
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-visible bg-[#071936] text-white">
        <div className="absolute inset-0 bg-gradient-to-r from-[#071936] via-[#0b2450] to-[#102f70]" />

        <div className="absolute right-0 top-0 h-[500px] w-[500px] rounded-full bg-blue-500/20 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-16 lg:px-6 lg:pb-40 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            {/* LEFT CONTENT */}
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-2 text-sm text-blue-200">
                <span>🌍</span>
                Connecting people worldwide
              </div>

   <h1 className="max-w-xl text-3xl font-extrabold leading-[1.12] sm:text-5xl lg:text-6xl">
  Recharge Phones{" "}
  <br className="hidden lg:block" />
  Around the World
</h1>

              <p className="mt-6 max-w-lg text-lg leading-8 text-gray-300">
                Send airtime and mobile data to your family and friends in
                countries around the world.
              </p>

              <div className="mt-8 flex flex-wrap gap-5 text-sm font-medium">
                <span className="flex items-center gap-2">
                  <span className="text-emerald-400">✓</span> Fast & Secure
                </span>

                <span className="flex items-center gap-2">
                  <span className="text-emerald-400">✓</span> Trusted Service
                </span>

                <span className="flex items-center gap-2">
                  <span className="text-emerald-400">✓</span> Global Coverage
                </span>
              </div>
            </div>

            {/* RIGHT GLOBE */}
            <div className="relative hidden min-h-[350px] items-center justify-center lg:flex">
              <div className="absolute h-[330px] w-[330px] rounded-full bg-blue-500/20 blur-3xl" />

              <div className="relative flex h-[320px] w-[320px] items-center justify-center rounded-full border border-blue-300/20 bg-gradient-to-br from-blue-300/20 via-blue-600/20 to-indigo-900/30 shadow-[0_0_80px_rgba(59,130,246,0.25)]">
                <div className="absolute inset-5 rounded-full border border-blue-300/20" />
                <div className="absolute inset-12 rounded-full border border-blue-300/20" />

                <div className="absolute h-full w-[1px] bg-blue-300/20" />
                <div className="absolute h-[1px] w-full bg-blue-300/20" />

                <div className="text-center">
                  <div className="text-[140px] leading-none drop-shadow-2xl">
                    🌎
                  </div>
                </div>

                <div className="absolute -right-5 top-12 rounded-2xl border border-blue-300/20 bg-[#102a57] p-4 shadow-xl">
                  <span className="text-3xl">📱</span>
                </div>

                <div className="absolute -left-5 bottom-12 rounded-2xl border border-blue-300/20 bg-[#102a57] p-4 shadow-xl">
                  <span className="text-3xl">⚡</span>
                </div>

                <div className="absolute bottom-0 right-8 rounded-full border border-blue-300/20 bg-[#102a57] px-4 py-2 text-sm">
                  170+ Countries
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RECHARGE CARD */}
        <div className="relative z-10 px-4 pb-8 sm:px-6 lg:absolute lg:bottom-0 lg:left-0 lg:right-0 lg:pb-0">
          <div className="mx-auto max-w-6xl rounded-3xl border border-gray-200 bg-white p-4 text-gray-900 shadow-2xl sm:p-5 md:p-7 lg:translate-y-1/2">
            <div className="mb-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-blue-50 py-3 text-center font-semibold text-blue-700">
                📱 Mobile Recharge
              </div>

              <a
                href="/data-bundles"
                className="rounded-xl bg-gray-50 py-3 text-center font-semibold text-gray-700 hover:bg-blue-50"
              >
                📶 Data Bundles
              </a>
            </div>

            <div className="grid items-end gap-4 md:grid-cols-4">
              {/* COUNTRY */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Select Country
                </label>

                <select
                  value={country}
                  disabled={countriesLoading || countries.length === 0}
                  onChange={(e) => {
                    setCountry(e.target.value);
                    setPhone("");
                    setOperator(null);
                    setAmount("10");
                    setDetectionStatus("idle");
                    setDetectionMessage("");
                  }}
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-gray-900 outline-none focus:border-blue-500 disabled:opacity-60"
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

                {selectedCountryCode && !countriesLoading && (
                  <div className="mt-2 flex items-center gap-2">
                    <img
                      src={getFlagImage(selectedCountryCode)}
                      alt={`${country} flag`}
                      className="h-5 w-8 rounded object-cover"
                    />
                    <span className="text-xs text-gray-500">{country}</span>
                  </div>
                )}

                {countriesError && (
                  <p className="mt-2 text-xs text-red-600">
                    {countriesError}
                  </p>
                )}
              </div>

              {/* PHONE */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Phone Number
                </label>

                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-gray-300 p-3 text-gray-900 outline-none focus:border-blue-500"
                />

                {detectionStatus === "loading" && (
                  <p className="mt-2 text-xs text-blue-600">
                    Identifying operator...
                  </p>
                )}

                {detectionStatus === "success" && operator && (
                  <div className="mt-2 flex items-center gap-2">
                    {operator.logoUrls?.[0] && (
                      <img
                        src={operator.logoUrls[0]}
                        alt={`${operator.name} logo`}
                        className="h-6 w-6 rounded object-contain"
                      />
                    )}
                    <span className="text-xs font-semibold text-green-700">
                      {operator.name}
                    </span>
                  </div>
                )}

                {detectionStatus === "error" && (
                  <p className="mt-2 text-xs text-red-600">
                    {detectionMessage}
                  </p>
                )}
              </div>

              {/* AMOUNT */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Amount (USD)
                </label>

                {!operator ? (
                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-500">
                    Enter phone number first
                  </div>
                ) : isRangeOperator ? (
                  <input
                    type="number"
                    min={minimumAmount}
                    max={maximumAmount}
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white p-3 text-gray-900 outline-none focus:border-blue-500"
                  />
                ) : (
                  <select
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white p-3 text-gray-900 outline-none focus:border-blue-500"
                  >
                    {availableAmounts.map((value) => (
                      <option key={value} value={String(value)}>
                        ${Number(value).toFixed(2)}
                      </option>
                    ))}
                  </select>
                )}

                {operator && isRangeOperator && (
                  <p className="mt-1 text-xs text-gray-500">
                    Min ${minimumAmount} · Max ${maximumAmount}
                  </p>
                )}

                {operator && !isRangeOperator && availableAmounts.length === 0 && (
                  <p className="mt-1 text-xs text-red-600">
                    No supported amounts returned.
                  </p>
                )}
              </div>

              {/* CHECKOUT */}
              <button
                onClick={handleRecharge}
                disabled={
                  detectionStatus !== "success" ||
                  !operator ||
                  !amountIsValid
                }
                className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 p-3 font-semibold text-white shadow-lg transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Recharge Now →
              </button>
            </div>

            {detectionStatus === "success" && operator && (
              <p className="mt-4 text-xs text-green-700">
                ✓ {detectionMessage}
              </p>
            )}
          </div>
        </div>
      </section>
      {/* FEATURES */}
      <section className="bg-white px-4 pb-12 pt-10 sm:px-6 sm:pb-16 lg:pt-36">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          <div className="flex items-center gap-4">
            <div className="text-3xl text-blue-600">⚡</div>
            <div>
              <h3 className="font-bold text-gray-900">Instant Top-Up</h3>
              <p className="text-sm text-gray-500">Airtime in seconds</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-3xl text-blue-600">🌐</div>
            <div>
              <h3 className="font-bold text-gray-900">170+ Countries</h3>
              <p className="text-sm text-gray-500">Wide global coverage</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-3xl text-blue-600">🛡️</div>
            <div>
              <h3 className="font-bold text-gray-900">Secure Payments</h3>
              <p className="text-sm text-gray-500">
                Your information is protected
              </p>
            </div>
          </div>
        </div>
      </section>

{/* POPULAR DESTINATIONS */}
<section className="bg-white px-6 py-20">
  <div className="mx-auto max-w-7xl">
    <div className="mb-10 text-center">
      <p className="font-semibold uppercase tracking-wider text-blue-600">
        Global coverage
      </p>
      <h2 className="mt-3 text-3xl font-extrabold text-gray-900 md:text-4xl">
        Send Airtime Around the World
      </h2>
      <p className="mx-auto mt-4 max-w-2xl text-gray-500">
        Connect with family and friends through mobile top-ups in supported
        destinations.
      </p>
    </div>

    <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-5 lg:grid lg:grid-cols-6 lg:overflow-visible">
      {countries.slice(0, 6).map((item) => (
        <button
          key={item.isoName}
          onClick={() => {
  setCountry(item.name);
  setPhone("");
  setOperator(null);
  setAmount("10");
  setDetectionStatus("idle");
  setDetectionMessage("");
  window.scrollTo({ top: 0, behavior: "smooth" });
}}
    
        className="flex w-[42%] shrink-0 snap-start flex-col items-center rounded-2xl border border-gray-100 bg-gray-50 p-4 transition hover:border-blue-300 hover:bg-blue-50 sm:w-[30%] lg:w-auto lg:p-5"
        >
          <img
            src={getFlagImage(item.isoName)}
            alt={`${item.name} flag`}
            className="mb-3 h-8 w-12 rounded object-cover shadow-sm"
          />
          <span className="text-center text-sm font-semibold text-gray-800">
            {item.name}
          </span>
        </button>
      ))}
    </div>

    <div className="mt-8 text-center">
      <a
        href="/countries"
        className="font-semibold text-blue-600 hover:text-blue-800"
      >
        Explore supported destinations →
      </a>
    </div>
  </div>
</section>

{/* HOW IT WORKS */}
<section className="bg-[#f4f7fc] px-6 py-20">
  <div className="mx-auto max-w-7xl">
    <div className="mb-12 text-center">
      <h2 className="text-3xl font-extrabold text-gray-900 md:text-4xl">
        Recharge in Three Simple Steps
      </h2>
      <p className="mt-4 text-gray-500">
        Sending airtime should be simple. We make it easy.
      </p>
    </div>
    <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-5 md:grid md:grid-cols-3 md:overflow-visible">
      {[
        {
          number: "01",
          icon: "🌍",
          title: "Choose a Country",
          description:
            "Select the destination where you want to send mobile airtime.",
        },
        {
          number: "02",
          icon: "📱",
          title: "Enter Phone Number",
          description:
            "Enter the recipient's number and identify the mobile operator.",
        },
        {
          number: "03",
          icon: "⚡",
          title: "Complete Your Recharge",
          description:
            "Choose an available amount and continue to secure checkout.",
        },
      ].map((step) => (
        <div
          key={step.number}
          className="w-[85%] shrink-0 snap-start rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:w-[70%] md:w-auto md:p-8"
        >
          <div className="flex items-center justify-between">
            <span className="text-4xl">{step.icon}</span>
            <span className="text-3xl font-extrabold text-blue-100">
              {step.number}
            </span>
          </div>
          <h3 className="mt-6 text-xl font-bold text-gray-900">
            {step.title}
          </h3>
          <p className="mt-3 leading-7 text-gray-500">
            {step.description}
          </p>
        </div>
      ))}
    </div>
  </div>
</section>

{/* WHY Tap Aiwens */}
<section className="bg-white px-6 py-20">
  <div className="mx-auto max-w-7xl">
    <div className="grid items-center gap-12 lg:grid-cols-2">
      <div>
        <p className="font-semibold uppercase tracking-wider text-blue-600">
          Why Tap Aiwens?
        </p>
        <h3 className="mt-3 text-3xl font-extrabold text-gray-900 md:text-4xl">
          Keeping Families Connected Across Borders
        </h3>
        <p className="mt-5 leading-8 text-gray-500">
          Tap Aiwens makes it convenient to send mobile airtime to
          supported destinations around the world.
        </p>
      </div>
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-5 sm:grid sm:grid-cols-2 sm:overflow-visible">
        <div className="w-[82%] shrink-0 snap-start rounded-2xl bg-blue-50 p-6 sm:w-auto">
          <span className="text-3xl">🌎</span>
          <h3 className="mt-4 font-bold text-gray-900">
            Global Destinations
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Discover supported mobile top-up destinations.
          </p>
        </div>

        <div className="w-[82%] shrink-0 snap-start rounded-2xl bg-purple-50 p-6 sm:w-auto">
          <span className="text-3xl">🔒</span>
          <h3 className="mt-4 font-bold text-gray-900">
            Secure Checkout
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Complete payments through our secure checkout process.
          </p>
        </div>

        <div className="w-[82%] shrink-0 snap-start rounded-2xl bg-emerald-50 p-6 sm:w-auto">
          <span className="text-3xl">📲</span>
          <h3 className="mt-4 font-bold text-gray-900">
            Easy Process
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Select a country, enter a number and choose an amount.
          </p>
        </div>

        <div className="w-[82%] shrink-0 snap-start rounded-2xl bg-orange-50 p-6 sm:w-auto">
          <span className="text-3xl">💙</span>
          <h3 className="mt-4 font-bold text-gray-900">
            Customer Support
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Find help when you need assistance with your recharge.
          </p>
        </div>
      </div>
    </div>
  </div>
</section>

{/* FREQUENTLY ASKED QUESTIONS */}
<section className="bg-[#f4f7fc] px-6 py-20">
  <div className="mx-auto max-w-4xl">
    <div className="mb-10 text-center">
      <h2 className="text-3xl font-extrabold text-gray-900 md:text-4xl">
        Frequently Asked Questions
      </h2>
      <p className="mt-4 text-gray-500">
        A few answers to help you get started.
      </p>
    </div>

    <div className="space-y-4">
      {[
        {
          question: "How do I send mobile airtime?",
          answer:
            "Choose a supported destination, enter the recipient's phone number, select an available recharge amount and continue to checkout.",
        },
        {
          question: "Which countries are supported?",
          answer:
            "Available destinations are loaded from Reloadly. The available operators and services depend on the destination.",
        },
        {
          question: "How do I know which mobile operator to select?",
          answer:
            "Tap Aiwens uses Reloadly to identify the mobile operator from the phone number and selected country.",
        },
        {
          question: "How can I check my recharge history?",
          answer:
            "Sign in to your customer account and visit My Transactions to review your recharge activity.",
        },
        {
          question: "What if my recharge has a problem?",
          answer:
            "Visit our Help page or contact customer support for assistance with your transaction.",
        },
      ].map((item) => (
        <details
          key={item.question}
          className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
        >
          <summary className="cursor-pointer list-none font-semibold text-gray-900">
            <span className="flex items-center justify-between gap-4">
              {item.question}
              <span className="text-xl text-blue-600 transition group-open:rotate-45">
                +
              </span>
            </span>
          </summary>
          <p className="mt-4 leading-7 text-gray-500">{item.answer}</p>
        </details>
      ))}
    </div>

    <div className="mt-10 text-center">
      <a
        href="/help"
        className="font-semibold text-blue-600 hover:text-blue-800"
      >
        Visit our Help Center →
      </a>
    </div>
  </div>
</section>

{/* FINAL CALL TO ACTION */}
<section className="bg-gradient-to-r from-[#071936] via-[#0b2450] to-[#1744a5] px-6 py-16 text-center text-white">
  <div className="mx-auto max-w-3xl">
    <h2 className="text-3xl font-extrabold md:text-4xl">
      Stay Connected, Wherever Life Takes You.
    </h2>
    <p className="mt-5 leading-7 text-blue-100">
      Send airtime to the people who matter most.
    </p>
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="mt-8 rounded-xl bg-white px-8 py-4 font-bold text-blue-700 shadow-lg transition hover:bg-blue-50"
    >
      Start a Recharge →
    </button>
  </div>
</section>



      

{/* FOOTER */}
<footer className="bg-[#06142b] px-5 pb-6 pt-12 text-white sm:px-8">
  <div className="mx-auto max-w-7xl">

   {/* Brand */}
<div className="mb-10 border-b border-white/10 pb-8 lg:mb-12">
  <Link
    href="/"
    aria-label="Tap Aiwens home"
    className="inline-flex items-center"
  >
    <div className="relative h-14 w-[190px] overflow-hidden">
      <Image
        src="/tap-aiwens-final.png"
        alt="Tap Aiwens"
        fill
        sizes="190px"
        className="object-contain object-left"
      />
    </div>
  </Link>

      <p className="mt-4 max-w-md text-sm leading-6 text-gray-400">
        Connecting families and friends through convenient international
        mobile top-ups.
      </p>
    </div>

    {/* Footer Links */}
    <div className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
          Explore
        </h3>
        <div className="space-y-3 text-sm text-gray-400">
          <a href="/" className="block transition hover:text-blue-400">Home</a>
          <a href="/recharge" className="block transition hover:text-blue-400">Mobile Recharge</a>
          <a href="/data-bundles" className="block transition hover:text-blue-400">Data Bundles</a>
          <a href="/countries" className="block transition hover:text-blue-400">Countries</a>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
          Your Account
        </h3>
        <div className="space-y-3 text-sm text-gray-400">
          <a href="/account" className="block transition hover:text-blue-400">Sign In / Register</a>
          <a href="/dashboard" className="block transition hover:text-blue-400">My Account</a>
          <a href="/help" className="block transition hover:text-blue-400">Help Center</a>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
          Information
        </h3>
        <div className="space-y-3 text-sm text-gray-400">
          <a href="/help" className="block transition hover:text-blue-400">Contact & Support</a>
          <a href="/privacy" className="block transition hover:text-blue-400">Privacy Policy</a>
          <a href="/terms" className="block transition hover:text-blue-400">Terms & Conditions</a>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
          Tap Aiwens
        </h3>
        <p className="text-sm leading-6 text-gray-400">
          Making international mobile connectivity simple, convenient and accessible.
        </p>
      </div>

    </div>

    {/* Copyright */}
    <div className="mt-10 border-t border-white/10 pt-6">
      <div className="flex flex-col items-center justify-between gap-3 text-center text-xs text-gray-500 sm:flex-row">
        <p>© 2026 Tap Aiwens. All rights reserved.</p>
        <p>Global connectivity made simple.</p>
      </div>
    </div>

  </div>
</footer>


    </main>
  );
}
