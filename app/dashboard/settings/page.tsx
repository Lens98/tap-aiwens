
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/app-login");
        return;
      }

      setUser(data.user);
      setLoading(false);
    }

    loadProfile();
  }, [router]);

  async function handleSignOut() {
    setSigningOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setSigningOut(false);
      alert("Unable to sign out. Please try again.");
      return;
    }

    router.replace("/app-login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-semibold text-slate-500">
          Loading settings...
        </p>
      </main>
    );
  }

  const email = user?.email || "";
  const name =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    email.split("@")[0] ||
    "Customer";

  const initial = name.charAt(0).toUpperCase();

  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-28 pt-8">
      <div className="mx-auto max-w-lg">

        <header className="mb-7">
          <p className="text-sm font-bold uppercase tracking-wider text-blue-700">
            Tap Aiwens
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Settings
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage your account and get help.
          </p>
        </header>

        <section className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">
            Profile Information
          </h2>

          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-2xl font-bold text-white">
              {initial}
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold text-slate-900">
                {name}
              </h3>
              <p className="truncate text-sm text-slate-500">
                {email}
              </p>
              <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                Signed In
              </span>
            </div>
          </div>
        </section>

        <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <h2 className="px-5 pb-2 pt-5 text-sm font-bold uppercase tracking-wide text-slate-500">
            Help & Support
          </h2>

          <Link
            href="/help"
            className="flex items-center justify-between px-5 py-5 transition hover:bg-slate-50"
          >
            <div className="flex items-center gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
                ?
              </span>
              <div>
                <p className="font-bold text-slate-900">
                  Customer Support
                </p>
                <p className="text-sm text-slate-500">
                  Get help with your account and recharges
                </p>
              </div>
            </div>
            <span className="text-xl text-slate-400">›</span>
          </Link>
        </section>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full rounded-2xl border border-red-200 bg-white px-5 py-4 text-left font-bold text-red-600 shadow-sm transition hover:bg-red-50 disabled:opacity-50"
        >
          {signingOut ? "Signing out..." : "Sign Out"}
        </button>

        <p className="mt-6 text-center text-xs text-slate-400">
          Tap Aiwens · Global Recharge
        </p>

      </div>
    </main>
  );
}
