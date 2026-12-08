"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";

type GiftCardProduct = {
  productId: number;
  productName: string;
  global?: boolean;
  status?: string;
  denominationType: "FIXED" | "RANGE";
  senderCurrencyCode: string;
  recipientCurrencyCode: string;
  minSenderDenomination?: number | null;
  maxSenderDenomination?: number | null;
  fixedSenderDenominations?: number[] | null;
  minRecipientDenomination?: number | null;
  maxRecipientDenomination?: number | null;
  fixedRecipientDenominations?: number[] | null;
  senderFee?: number;
  senderFeePercentage?: number;
  discountPercentage?: number;
  logoUrls?: string[];
  brand?: { brandName?: string; logoUrl?: string };
  category?: { id?: number; name?: string };
  country?: { isoName?: string; name?: string; flagUrl?: string };
};

type CatalogResponse = {
  success: boolean;
  products?: {
    content?: GiftCardProduct[];
    totalElements?: number;
    totalPages?: number;
    number?: number;
  };
  error?: string;
  page?: number;
  size?: number;
};

const PAGE_SIZE = 24;

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    maximumFractionDigits: 2,
  }).format(amount);

export default function GiftCardsPage() {
  const [products, setProducts] = useState<GiftCardProduct[]>([]);
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("US");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<GiftCardProduct | null>(null);
  const [selectedAmount, setSelectedAmount] = useState("");
  const [amountError, setAmountError] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        size: String(PAGE_SIZE),
        includeRange: "true",
        includeFixed: "true",
      });

      if (country !== "all") params.set("countryCode", country);
      if (search.trim()) params.set("productName", search.trim());

      const response = await fetch(`/api/giftcards/products?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
      });

      const data = (await response.json()) as CatalogResponse;

      if (!response.ok || !data.success || !data.products) {
        throw new Error(data.error || "Unable to load gift cards right now.");
      }

      const activeProducts = (data.products.content ?? []).filter(
        (product) => product.status === "ACTIVE"
      );

      setProducts(activeProducts);
      setTotalPages(Math.max(1, data.products.totalPages ?? 1));
      setTotalElements(data.products.totalElements ?? activeProducts.length);
    } catch (err) {
      setProducts([]);
      setTotalPages(1);
      setTotalElements(0);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading gift cards."
      );
    } finally {
      setLoading(false);
    }
  }, [page, country, search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadProducts();
    }, search.trim() ? 350 : 0);

    return () => window.clearTimeout(timeout);
  }, [loadProducts, search]);

  useEffect(() => {
    setPage(1);
  }, [country, search]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(products.map((product) => product.category?.name).filter(Boolean) as string[])
      ).sort(),
    [products]
  );

  const filteredProducts = useMemo(
    () =>
      category === "all"
        ? products
        : products.filter((product) => product.category?.name === category),
    [products, category]
  );

  const openProduct = (product: GiftCardProduct) => {
    setSelectedProduct(product);
    setAmountError("");

    if (product.denominationType === "FIXED") {
      const firstAmount = product.fixedSenderDenominations?.[0];
      setSelectedAmount(firstAmount !== undefined ? String(firstAmount) : "");
    } else {
      setSelectedAmount(
        product.minSenderDenomination !== null &&
          product.minSenderDenomination !== undefined
          ? String(product.minSenderDenomination)
          : ""
      );
    }
  };

  const closeModal = () => {
    setSelectedProduct(null);
    setSelectedAmount("");
    setAmountError("");
  };

  const validateAmount = () => {
    if (!selectedProduct) return false;

    const amount = Number(selectedAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setAmountError("Choose a valid gift card amount.");
      return false;
    }

    if (selectedProduct.denominationType === "FIXED") {
      const allowed = selectedProduct.fixedSenderDenominations ?? [];
      if (!allowed.includes(amount)) {
        setAmountError("Choose one of the available amounts.");
        return false;
      }
    } else {
      const minimum = selectedProduct.minSenderDenomination ?? 0;
      const maximum = selectedProduct.maxSenderDenomination ?? Number.POSITIVE_INFINITY;
      if (amount < minimum || amount > maximum) {
        setAmountError(
          `Enter an amount between ${money(minimum, selectedProduct.senderCurrencyCode)} and ${money(maximum, selectedProduct.senderCurrencyCode)}.`
        );
        return false;
      }
    }

    setAmountError("");
    return true;
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#f4f7fc]">
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071936] via-[#0b2450] to-[#1744a5] px-5 py-14 text-white md:px-6 md:py-20">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />

          <div className="relative mx-auto max-w-7xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-sm text-blue-100">
              🎁 Live digital gift cards
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              Gift the Things
              <span className="block text-blue-300">They Love.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-blue-100/80 md:text-lg md:leading-8">
              Explore digital gift cards for shopping, gaming, travel and entertainment,
              powered by our gift card catalog.
            </p>

            <div className="mt-8 flex flex-wrap gap-5 text-sm text-blue-100">
              <span>🎮 Gaming</span>
              <span>🛍️ Shopping</span>
              <span>🎬 Entertainment</span>
              <span>✈️ Travel</span>
            </div>
          </div>
        </section>

        <section className="px-4 py-9 sm:px-6 md:py-14">
          <div className="mx-auto max-w-7xl">
            <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">
                  Explore Gift Cards
                </h2>
                <p className="mt-2 text-sm text-gray-500 md:text-base">
                  Search the available brands and choose a gift card.
                </p>
              </div>
              <div className="w-fit rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700">
                {loading ? "Loading catalog…" : `${totalElements.toLocaleString()} products in catalog`}
              </div>
            </div>

            <div className="mb-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg">🔍</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search Amazon, Google Play, Netflix..."
                  className="w-full rounded-2xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <select
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3.5 text-gray-800 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                aria-label="Filter by country"
              >
                <option value="US">United States</option>
                <option value="all">All countries</option>
                <option value="GB">United Kingdom</option>
                <option value="CA">Canada</option>
                <option value="FR">France</option>
                <option value="DE">Germany</option>
                <option value="IT">Italy</option>
                <option value="ES">Spain</option>
              </select>
            </div>

            {categories.length > 0 && (
              <div className="mb-7 flex flex-wrap gap-2">
                <button
                  onClick={() => setCategory("all")}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    category === "all"
                      ? "bg-[#071936] text-white"
                      : "border border-gray-200 bg-white text-gray-600 hover:border-blue-300"
                  }`}
                >
                  All categories
                </button>
                {categories.map((item) => (
                  <button
                    key={item}
                    onClick={() => setCategory(item)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      category === item
                        ? "bg-[#071936] text-white"
                        : "border border-gray-200 bg-white text-gray-600 hover:border-blue-300"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                <p className="font-semibold">We couldn't load the gift cards.</p>
                <p className="mt-1">{error}</p>
                <button
                  onClick={() => void loadProducts()}
                  className="mt-3 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
                >
                  Try again
                </button>
              </div>
            )}

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="h-64 animate-pulse rounded-3xl bg-white shadow-sm" />
                ))}
              </div>
            ) : !error && filteredProducts.length > 0 ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredProducts.map((product) => {
                    const logo = product.logoUrls?.[0] || product.brand?.logoUrl;
                    const amountLabel =
                      product.denominationType === "FIXED"
                        ? (product.fixedSenderDenominations ?? [])
                            .map((amount) => money(amount, product.senderCurrencyCode))
                            .join(" · ")
                        : `${money(product.minSenderDenomination ?? 0, product.senderCurrencyCode)} – ${money(product.maxSenderDenomination ?? 0, product.senderCurrencyCode)}`;

                    return (
                      <article
                        key={product.productId}
                        className="group overflow-hidden rounded-3xl border border-gray-100 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-gray-100 bg-gray-50 p-2">
                            {logo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={logo} alt={`${product.brand?.brandName || product.productName} logo`} className="h-full w-full object-contain" />
                            ) : (
                              <span className="text-3xl">🎁</span>
                            )}
                          </div>
                          {product.country?.isoName && (
                            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                              {product.country.isoName}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-5 min-h-12 text-lg font-bold text-gray-900">
                          {product.productName}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          {product.category?.name || "Digital gift card"}
                        </p>

                        <div className="mt-4 rounded-xl bg-gray-50 px-3 py-3">
                          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                            Available amount
                          </p>
                          <p className="mt-1 text-sm font-bold text-gray-800">
                            {amountLabel || "See available amounts"}
                          </p>
                        </div>

                        <p className="mt-3 text-xs text-gray-400">
                          Charged in {product.senderCurrencyCode}
                          {product.senderFee ? ` · Provider fee ${money(product.senderFee, product.senderCurrencyCode)}` : ""}
                          {product.senderFeePercentage ? ` · ${product.senderFeePercentage}% fee` : ""}
                        </p>

                        <button
                          onClick={() => openProduct(product)}
                          className="mt-5 flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/15 transition hover:from-blue-700 hover:to-indigo-700"
                        >
                          <span>Choose gift card</span>
                          <span>→</span>
                        </button>
                      </article>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                    <button
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      disabled={page <= 1}
                      className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-sm font-medium text-gray-500">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                      disabled={page >= totalPages}
                      className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            ) : !error ? (
              <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
                <div className="text-5xl">🎁</div>
                <h3 className="mt-4 text-xl font-bold text-gray-900">No gift cards found</h3>
                <p className="mt-2 text-sm text-gray-500">
                  Try another search, country, or category.
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    setCategory("all");
                    setCountry("US");
                    setPage(1);
                  }}
                  className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  Reset filters
                </button>
              </div>
            ) : null}

            <div className="mt-10 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm leading-6 text-blue-900">
              <strong>Live catalog:</strong> Gift card availability, currencies, denominations and provider fees are supplied by Reloadly and may vary by country.
              Selecting a card here only previews the available amount. Checkout and gift card delivery will be connected after the secure order flow is implemented.
            </div>
          </div>
        </section>

        <section className="border-t border-gray-200 bg-white px-5 py-10 md:px-6">
          <div className="mx-auto grid max-w-7xl gap-7 sm:grid-cols-3">
            <div className="text-center">
              <div className="text-3xl">🎁</div>
              <h3 className="mt-3 font-bold text-gray-900">Thoughtful Gifts</h3>
              <p className="mt-2 text-sm text-gray-500">Digital gifts for special moments.</p>
            </div>
            <div className="text-center">
              <div className="text-3xl">🌍</div>
              <h3 className="mt-3 font-bold text-gray-900">Global Selection</h3>
              <p className="mt-2 text-sm text-gray-500">Browse gift cards available in different countries.</p>
            </div>
            <div className="text-center">
              <div className="text-3xl">🔒</div>
              <h3 className="mt-3 font-bold text-gray-900">Secure Checkout</h3>
              <p className="mt-2 text-sm text-gray-500">Payment and delivery will be handled through a secure order flow.</p>
            </div>
          </div>
        </section>

        <footer className="bg-[#071936] px-5 py-8 text-white md:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🌎</span>
              <span className="font-bold">
                Tap <span className="text-blue-400">Aiwens</span>
              </span>
            </div>
            <p className="text-sm text-gray-400">© 2026 Tap Aiwens. Global connectivity made simple.</p>
          </div>
        </footer>
      </main>

      {selectedProduct && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#071936]/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gift-card-modal-title"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Gift card selection</p>
                <h2 id="gift-card-modal-title" className="mt-2 text-2xl font-extrabold text-gray-900">
                  {selectedProduct.productName}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedProduct.country?.name || "Available country"} · Pay in {selectedProduct.senderCurrencyCode}
                </p>
              </div>
              <button
                onClick={closeModal}
                aria-label="Close"
                className="rounded-full bg-gray-100 px-3 py-2 text-gray-600 hover:bg-gray-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 rounded-2xl bg-gray-50 p-4">
              <p className="text-sm font-semibold text-gray-700">Choose your amount</p>
              {selectedProduct.denominationType === "FIXED" ? (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {(selectedProduct.fixedSenderDenominations ?? []).map((amount) => (
                    <button
                      key={amount}
                      onClick={() => {
                        setSelectedAmount(String(amount));
                        setAmountError("");
                      }}
                      className={`rounded-xl border px-3 py-3 font-bold transition ${
                        selectedAmount === String(amount)
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-gray-200 bg-white text-gray-800 hover:border-blue-400"
                      }`}
                    >
                      {money(amount, selectedProduct.senderCurrencyCode)}
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className="mt-3">
                    <label htmlFor="gift-card-amount" className="mb-2 block text-sm text-gray-600">
                      Amount ({selectedProduct.senderCurrencyCode})
                    </label>
                    <input
                      id="gift-card-amount"
                      type="number"
                      min={selectedProduct.minSenderDenomination ?? undefined}
                      max={selectedProduct.maxSenderDenomination ?? undefined}
                      step="0.01"
                      value={selectedAmount}
                      onChange={(event) => {
                        setSelectedAmount(event.target.value);
                        setAmountError("");
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-lg font-bold text-gray-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                    <p className="mt-2 text-xs text-gray-500">
                      Minimum {money(selectedProduct.minSenderDenomination ?? 0, selectedProduct.senderCurrencyCode)} · Maximum {money(selectedProduct.maxSenderDenomination ?? 0, selectedProduct.senderCurrencyCode)}
                    </p>
                  </div>
                </>
              )}
              {amountError && <p className="mt-3 text-sm font-medium text-red-600">{amountError}</p>}
            </div>

            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              This is a catalog preview. The purchase button is not active yet. We'll connect it to verified Stripe payment and Reloadly order processing next.
            </div>

            <button
              onClick={validateAmount}
              className="mt-5 w-full rounded-xl bg-[#071936] px-5 py-4 font-bold text-white transition hover:bg-blue-900"
            >
              Continue (preview only)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
