
"use client";

import { useState } from "react";
import Navbar from "../components/Navbar";

const giftCards = [
  { name: "Amazon", icon: "🛒", description: "Shop millions of products", color: "from-orange-100 to-orange-50", accent: "bg-orange-100" },
  { name: "Google Play", icon: "🎮", description: "Games, apps and entertainment", color: "from-green-100 to-emerald-50", accent: "bg-green-100" },
  { name: "Apple Gift Card", icon: "🍎", description: "Apps, music and Apple products", color: "from-gray-100 to-slate-50", accent: "bg-gray-100" },
  { name: "Netflix", icon: "🎬", description: "Movies and streaming", color: "from-red-100 to-rose-50", accent: "bg-red-100" },
  { name: "Steam", icon: "🎮", description: "PC gaming and games", color: "from-blue-100 to-indigo-50", accent: "bg-blue-100" },
  { name: "PlayStation", icon: "🎯", description: "Games and entertainment", color: "from-indigo-100 to-purple-50", accent: "bg-indigo-100" },
];

export default function GiftCardsPage() {
  const [search, setSearch] = useState("");

  const filteredCards = giftCards.filter((card) =>
    card.name.toLowerCase().includes(search.toLowerCase())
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
              🎁 Digital gifts
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              Gift the Things
              <span className="block text-blue-300">
                They Love.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-8 text-blue-100/80">
              Shop digital gift cards for shopping, gaming, entertainment
              and more. Give someone a gift they can enjoy.
            </p>

            <div className="mt-8 flex flex-wrap gap-6 text-sm text-blue-100">
              <span>🎮 Gaming</span>
              <span>🛍️ Shopping</span>
              <span>🎬 Entertainment</span>
            </div>
          </div>
        </section>

        {/* GIFT CARDS */}
        <section className="px-6 py-12 md:py-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10">
              <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">
                Explore Gift Cards
              </h2>

              <p className="mt-2 text-gray-500">
                Find something special for someone.
              </p>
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
                  placeholder="Search gift cards..."
                  className="w-full rounded-2xl border border-gray-200 bg-white py-4 pl-12 pr-5 text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
                {filteredCards.length} gift cards available
              </div>
            </div>

            {/* CARD GRID */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCards.map((card) => (
                <div
                  key={card.name}
                  className="group relative overflow-hidden rounded-3xl border border-gray-100 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5"
                >
                  <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-50 transition group-hover:bg-blue-100/70" />

                  <div className="relative">
                    <div
                      className={`flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br ${card.color} text-5xl shadow-sm`}
                    >
                      {card.icon}
                    </div>

                    <h3 className="mt-6 text-xl font-bold text-gray-900">
                      {card.name}
                    </h3>

                    <p className="mt-3 text-gray-500">
                      {card.description}
                    </p>

                    <div className="mt-6 flex items-center gap-2 text-sm text-gray-400">
                      <span>🎁</span>
                      <span>Digital gift card</span>
                    </div>

                    <button
                      onClick={() =>
                        alert(
                          `${card.name} gift cards will be available in a future version.`
                        )
                      }
                      className="mt-7 flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:shadow-xl"
                    >
                      <span>Explore Gift Card</span>
                      <span>→</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* EMPTY STATE */}
            {filteredCards.length === 0 && (
              <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
                <div className="text-5xl">🎁</div>

                <h3 className="mt-4 text-xl font-bold text-gray-900">
                  No gift cards found
                </h3>

                <p className="mt-2 text-gray-500">
                  Try searching for another brand.
                </p>

                <button
                  onClick={() => setSearch("")}
                  className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  Clear Search
                </button>
              </div>
            )}

            {/* DEMO NOTICE */}
            <div className="mt-12 rounded-3xl border border-blue-100 bg-blue-50 p-7">
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl">
                  ℹ️
                </div>

                <div>
                  <h3 className="font-bold text-blue-900">
                    Gift Cards Coming Soon
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-blue-800">
                    Gift card selections are currently for demonstration.
                    Gift card providers, denominations, purchases and delivery
                    will be implemented in a future integration phase.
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
              <div className="text-3xl">🎁</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Thoughtful Gifts
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Digital gifts for special moments.
              </p>
            </div>

            <div className="text-center">
              <div className="text-3xl">🎮</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Entertainment
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Gaming and entertainment brands.
              </p>
            </div>

            <div className="text-center">
              <div className="text-3xl">🛍️</div>
              <h3 className="mt-3 font-bold text-gray-900">
                Shopping
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Gift cards for shopping and more.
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
