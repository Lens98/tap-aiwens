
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
        {/* COMPACT HERO */}
        <section className="bg-gradient-to-r from-[#071936] to-[#1744a5] px-5 py-9 text-white md:py-12">
          <div className="mx-auto max-w-7xl">
            <span className="text-sm font-medium text-blue-200">
              🌍 Global coverage
            </span>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
              Choose Your Destination
            </h1>

            <p className="mt-2 max-w-xl text-sm text-blue-100 md:text-base">
              Select a country to send mobile airtime to friends and family.
            </p>
          </div>
        </section>

        {/* COUNTRY DIRECTORY */}
        <section className="px-4 py-7 md:px-6 md:py-10">
          <div className="mx-auto max-w-7xl">
            {/* HEADER */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Available Countries
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Find your destination below.
                </p>
              </div>

              <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                {loading
                  ? "Loading..."
                  : `${filteredCountries.length} destinations`}
              </span>
            </div>

            {/* SEARCH */}
            <div className="mb-6">
              <div className="relative max-w-lg">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                  🔍
                </span>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by country name..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* LOADING */}
            {loading && (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 12 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-[76px] animate-pulse rounded-xl bg-white shadow-sm"
                  />
                ))}
              </div>
            )}

            {/* ERROR */}
            {!loading && error && (
              <div className="rounded-xl border border-red-100 bg-white p-8 text-center">
                <div className="text-3xl">⚠️</div>
                <h3 className="mt-3 font-bold text-gray-900">
                  Unable to load destinations
                </h3>
                <p className="mt-2 text-sm text-gray-500">{error}</p>

                <button
                  onClick={() => window.location.reload()}
                  className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* COMPACT COUNTRY CARDS */}
            {!loading && !error && (
              <>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                  {filteredCountries.map((country) => (
                    <button
                      key={country.isoName}
                      onClick={() =>
                        router.push(
                          `/recharge?country=${encodeURIComponent(country.name)}`
                        )
                      }
                      className="group flex min-h-[76px] items-center gap-3 rounded-xl border border-gray-100 bg-white px-3 py-3 text-left shadow-sm transition hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-md sm:px-4"
                    >
                      <div className="h-9 w-12 shrink-0 overflow-hidden rounded-md border border-gray-100 bg-gray-50">
                        <img
                          src={country.flag}
                          alt={`${country.name} flag`}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-bold text-gray-900 sm:text-sm">
                          {country.name}
                        </h3>

                        <p className="mt-1 truncate text-[11px] text-gray-500">
                          {country.callingCodes.join(", ")} · {country.currencyCode}
                        </p>
                      </div>

                      <span className="shrink-0 text-sm text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600">
                        →
                      </span>
                    </button>
                  ))}
                </div>

                {/* EMPTY STATE */}
                {filteredCountries.length === 0 && (
                  <div className="rounded-xl border border-gray-100 bg-white px-5 py-12 text-center">
                    <div className="text-3xl">🌍</div>
                    <h3 className="mt-3 font-bold text-gray-900">
                      No countries found
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Try searching for a different country.
                    </p>

                    <button
                      onClick={() => setSearch("")}
                      className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Clear Search
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-gray-200 bg-white px-5 py-5">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <span className="font-bold text-[#071936]">
              Global<span className="text-blue-600">Recharge</span>
            </span>

            <p className="text-xs text-gray-500">
              © 2026 Tap Aiwens. Global connectivity made simple.
            </p>
          </div>
        </footer>
      </main>
    </>
  );
}
