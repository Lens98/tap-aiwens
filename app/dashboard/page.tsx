
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";
import Navbar from "../components/Navbar";

const services = [
  {
    icon: "📱",
    title: "New Recharge",
    description: "Send airtime worldwide.",
    action: "Recharge now",
    href: "/recharge",
    accent: "bg-blue-100 text-blue-700",
  },
  {
    icon: "🌐",
    title: "Data Bundles",
    description: "Buy mobile data packages.",
    action: "Browse bundles",
    href: "/data-bundles",
    accent: "bg-emerald-100 text-emerald-700",
  },
  {
    icon: "📋",
    title: "My Transactions",
    description: "View your orders and history.",
    action: "View history",
    href: "/dashboard/transactions",
    accent: "bg-orange-100 text-orange-700",
  },
  {
    icon: "💳",
    title: "Payment Methods",
    description: "Manage your saved cards.",
    action: "Manage cards",
    href: "/dashboard/payment-methods",
    accent: "bg-violet-100 text-violet-700",
  },
  {
    icon: "🎧",
    title: "Customer Support",
    description: "Get help with your account.",
    action: "Get help",
    href: "/help",
    accent: "bg-pink-100 text-pink-700",
  },
];

const mobileLinks = [
  { label: "Dashboard", href: "/dashboard", icon: "⌂" },
  { label: "Recharge", href: "/recharge", icon: "▯" },
  { label: "Transactions", href: "/dashboard/transactions", icon: "▤" },
  { label: "Cards", href: "/dashboard/payment-methods", icon: "▱" },
  { label: "Support", href: "/help", icon: "♧" },
];

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        router.replace("/account");
        return;
      }

      setUser(data.session.user);
      setLoading(false);
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session) {
        router.replace("/account");
      } else {
        setUser(session.user);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />
          <p className="font-medium text-slate-600">
            Loading your dashboard...
          </p>
        </div>
      </main>
    );
  }

  const fullName =
    typeof user?.user_metadata?.full_name === "string" &&
    user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : user?.email?.split("@")[0] || "Customer";

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f3f7fd] pb-24 text-slate-900 md:pb-0">
      <Navbar />

      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-b-3xl bg-gradient-to-br from-[#061a3c] via-[#073b83] to-[#1749b8] px-5 pb-7 pt-8 text-white sm:px-8 md:rounded-none md:py-14">
        <div className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200/20 bg-white/10 px-3 py-2 text-xs font-bold tracking-wide text-blue-100">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            CUSTOMER DASHBOARD
          </div>

          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl">
            Welcome back,
            <br className="sm:hidden" /> {fullName}!
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
            Manage your account, send mobile credit, and keep track
            of your recharge activity.
          </p>

          <Link
            href="/recharge"
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-purple-600 px-6 py-4 text-base font-bold text-white shadow-lg transition hover:brightness-110 sm:w-fit sm:px-9"
          >
            <span className="text-2xl leading-none">＋</span>
            Start a Recharge
          </Link>
        </div>
      </section>

      {/* Main dashboard */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-10 md:py-10">

        {/* Customer account card */}
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-xl font-extrabold text-white shadow-md sm:h-16 sm:w-16">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                Account holder
              </p>
              <h2 className="mt-1 truncate text-base font-extrabold sm:text-xl">
                {fullName}
              </h2>
              <p className="truncate text-xs text-slate-500 sm:text-sm">
                {user?.email}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-2 text-[10px] font-bold text-green-700 sm:px-4 sm:text-xs">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Signed In
            </div>
          </div>
        </div>

        {/* Services heading */}
        <div className="mb-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
            Explore our services
          </p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl md:text-3xl">
            What would you like to do?
          </h2>
        </div>

        {/* Responsive service cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {services.map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className={`group flex min-h-[145px] flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:min-h-[170px] sm:p-5 md:min-h-[190px] ${
  service.title === "Customer Support"
    ? "col-span-2 lg:col-span-1"
    : ""
}`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl sm:h-12 sm:w-12 sm:text-2xl ${service.accent}`}
              >
                {service.icon}
              </div>

              <h3 className="mt-3 text-sm font-extrabold leading-tight group-hover:text-blue-700 sm:mt-4 sm:text-base">
                {service.title}
              </h3>

              <p className="mt-1.5 flex-1 text-xs leading-5 text-slate-500 sm:text-sm">
                {service.description}
              </p>

              <div className="mt-3 flex items-center gap-1 text-xs font-extrabold text-blue-700 sm:text-sm">
                {service.action}
                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Stay connected banner */}
        <div className="mt-7 overflow-hidden rounded-2xl bg-gradient-to-r from-[#071c45] via-[#104c9b] to-[#1470d5] p-5 text-white shadow-lg sm:mt-9 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-400/20 text-3xl sm:flex">
                📱
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200 sm:text-xs">
                  Stay connected
                </p>
                <h2 className="mt-1 text-lg font-extrabold sm:text-xl">
                  Send mobile credit worldwide.
                </h2>
                <p className="mt-2 max-w-lg text-xs leading-5 text-blue-100 sm:text-sm">
                  Airtime and data bundles for your family and
                  friends, anytime.
                </p>
              </div>
            </div>

            <Link
              href="/recharge"
              className="flex shrink-0 items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-blue-800 transition hover:bg-blue-50"
            >
              Recharge Now →
            </Link>
          </div>
        </div>
      </section>

      {/* Desktop footer */}
      <footer className="hidden border-t border-slate-200 bg-white px-6 py-7 text-center text-xs text-slate-500 md:block">
        © 2026 Tap Aiwens. Connecting the world, one recharge at a time.
      </footer>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)] pt-2">
          {mobileLinks.map((link) => {
            const active = link.href === "/dashboard";

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-center transition ${
                  active
                    ? "text-blue-700"
                    : "text-slate-500 hover:text-blue-700"
                }`}
              >
                <span className="text-2xl leading-6">
                  {link.icon}
                </span>
                <span className="text-[9px] font-bold sm:text-[10px]">
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </main>
  );
}
