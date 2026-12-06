
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";

type Country = {
  isoName: string;
  name: string;
  continent: string;
  currencyCode: string;
  currencyName: string;
  currencySymbol: string;
  flag: string;
  callingCodes: string[];
};

export default function CountriesPage() {
  const [search, setSearch] = useState("");
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const router = useRouter();

  useEffect(() => {
    async function loadCountries() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/reloadly/countries");

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load countries.");
        }

        setCountries(data.countries);
      } catch (err) {
        console.error("Countries loading error:", err);
        setError("We couldn't load countries. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadCountries();
  }, []);

  const filteredCountries = countries.filter((country) =>
    country.name.toLowerCase().includes(search.toLowerCase())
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
              🌍 Global coverage
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              Connect Across
              <span className="block text-blue-300">Every Border.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-8 text-blue-100/80">
              Choose your destination and send mobile airtime to friends and
              family around the world.
            </p>

            <div className="mt-8 flex flex-wrap gap-6 text-sm text-blue-100">
              <span>🌐 International connectivity</span>
              <span>📱 Mobile recharge</span>
              <span>💙 Easy to use</span>
            </div>
          </div>
        </section>

        {/* COUNTRIES */}
        <section className="px-6 py-12 md:py-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">
                  Choose Your Destination
                </h2>

                <p className="mt-2 text-gray-500">
                  Select a country to begin your mobile recharge.
                </p>
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
                {loading ? "Loading destinations..." : `${filteredCountries.length} destinations available`}
              </div>
            </div>

            {/* SEARCH */}
            <div className="mb-10">
              <div className="relative max-w-xl">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl">
                  🔍
                </span>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search for a country..."
                  className="w-full rounded-2xl border border-gray-200 bg-white py-4 pl-12 pr-5 text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* LOADING */}
            {loading && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div
                    key={item}
                    className="h-64 animate-pulse rounded-3xl bg-white shadow-sm"
                  />
                ))}
              </div>
            )}

            {/* ERROR */}
            {!loading && error && (
              <div className="rounded-3xl border border-red-100 bg-white px-6 py-16 text-center shadow-sm">
                <div className="text-5xl">⚠️</div>
                <h3 className="mt-4 text-xl font-bold text-gray-900">
                  Unable to load destinations
                </h3>
                <p className="mt-2 text-gray-500">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* COUNTRY CARDS */}
            {!loading && !error && (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCountries.map((country) => (
                    <button
                      key={country.isoName}
                      onClick={() =>
                        router.push(
                          `/recharge?country=${encodeURIComponent(country.name)}`
                        )
                      }
                      className="group relative overflow-hidden rounded-3xl border border-gray-100 bg-white p-7 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5"
                    >
                      <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-blue-50 transition group-hover:bg-blue-100/70" />

                      <div className="relative">
                        <div className="flex items-center justify-between">
                          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 shadow-sm">
                            <img
                              src={country.flag}
                              alt={`${country.name} flag`}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            Available
                          </div>
                        </div>

                        <h3 className="mt-6 text-xl font-bold text-gray-900">
                          {country.name}
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                          {country.continent}
                        </p>

                        <div className="mt-5 flex flex-wrap gap-2">
                          <span className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
                            📞 {country.callingCodes.join(", ")}
                          </span>

                          <span className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
                            {country.currencyCode}
                          </span>
                        </div>

                        <div className="mt-7 flex items-center justify-between border-t border-gray-100 pt-5">
                          <span className="font-semibold text-blue-600">
                            Recharge now
                          </span>

                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                            →
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* EMPTY STATE */}
                {filteredCountries.length === 0 && (
                  <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
                    <div className="text-5xl">🌍</div>

                    <h3 className="mt-4 text-xl font-bold text-gray-900">
                      No countries found
                    </h3>

                    <p className="mt-2 text-gray-500">
                      Try searching for a different country.
                    </p>

                    <button
                      onClick={() => setSearch("")}
                      className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                    >
                      Clear Search
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* TRUST SECTION */}
        <section className="border-t border-gray-200 bg-white px-6 py-10">
          <div className="mx-auto grid max-w-7xl gap-6 sm:grid-cols-3">
            <div className="text-center">
              <div className="text-3xl">⚡</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Simple Process
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Choose a destination and start.
              </p>
            </div>

            <div className="text-center">
              <div className="text-3xl">🌍</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Global Connections
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Designed to connect people worldwide.
              </p>
            </div>

            <div className="text-center">
              <div className="text-3xl">📱</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Mobile Recharge
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Recharge mobile phones conveniently.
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
