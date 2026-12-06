
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";
import Navbar from "../components/Navbar";

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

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

  const handleSignOut = async () => {
    setSigningOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setSigningOut(false);
      return;
    }

    router.replace("/account");
    router.refresh();
  };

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

  const services = [
    {
      icon: "📱",
      title: "New Recharge",
      description: "Send airtime to family and friends around the world.",
      action: "Recharge now",
      href: "/recharge",
      accent: "bg-blue-50 text-blue-700",
    },
    {
      icon: "🌐",
      title: "Data Bundles",
      description: "Discover mobile internet packages for supported countries.",
      action: "Browse bundles",
      href: "/data-bundles",
      accent: "bg-indigo-50 text-indigo-700",
    },
    {
      icon: "📋",
      title: "My Transactions",
      description: "Review your recharge orders and transaction history.",
      action: "View history",
      href: "/dashboard/transactions",
      accent: "bg-violet-50 text-violet-700",
    },
    {
      icon: "🎧",
      title: "Customer Support",
      description: "Find assistance with your account and recharge orders.",
      action: "Get help",
      href: "/help",
      accent: "bg-cyan-50 text-cyan-700",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f4f7fc] text-slate-900">
      <Navbar />

      {/* Welcome banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#07152e] via-[#102c60] to-[#234b9a] px-5 py-14 text-white md:px-10 md:py-20">
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider text-blue-200">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              CUSTOMER DASHBOARD
            </div>

            <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
              Welcome back, {fullName}!
            </h1>

            <p className="mt-4 max-w-2xl leading-7 text-blue-100/80">
              Your world is connected. Manage your account, send mobile
              credit, and keep track of your recharge activity.
            </p>
          </div>

          <Link
            href="/recharge"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 px-7 py-4 font-semibold text-white shadow-xl shadow-blue-950/30 transition hover:-translate-y-1 hover:shadow-blue-500/20"
          >
            <span>＋</span>
            Start a Recharge
          </Link>
        </div>
      </section>

      {/* Dashboard content */}
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-10 md:py-14">
        {/* Account heading */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
              Your personal space
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
              My Account
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Manage your GlobalRecharge account and services.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
          >
            {signingOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>

        {/* Customer profile */}
        <div className="mb-10 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-xl font-bold text-white shadow-lg shadow-blue-600/20">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account holder
              </p>
              <h3 className="mt-1 text-xl font-bold">{fullName}</h3>
              <p className="mt-1 break-all text-sm text-slate-500">
                {user?.email}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 sm:self-center">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Signed in
            </div>
          </div>
        </div>

        {/* Services */}
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Explore our services
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">
            What would you like to do?
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className="group flex min-h-[245px] flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5"
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl ${service.accent}`}
              >
                {service.icon}
              </div>

              <h3 className="mt-5 text-lg font-bold group-hover:text-blue-700">
                {service.title}
              </h3>

              <p className="mt-2 flex-1 text-sm leading-6 text-slate-500">
                {service.description}
              </p>

              <div className="mt-5 flex items-center gap-2 text-sm font-bold text-blue-700">
                {service.action}
                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Quick action section */}
        <div className="mt-10 overflow-hidden rounded-2xl bg-gradient-to-r from-[#102b60] to-[#2455a5] p-7 text-white shadow-lg shadow-blue-950/10 md:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-200">
                Stay connected
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                Send mobile credit worldwide.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80">
                Keep your family and friends connected with convenient
                international airtime and data bundle services.
              </p>
            </div>

            <Link
              href="/recharge"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-6 py-4 text-sm font-bold text-blue-800 transition hover:bg-blue-50"
            >
              Recharge Now →
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
        © 2026 GlobalRecharge. Connecting the world, one recharge at a time.
      </footer>
    </main>
  );
}
