
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";

const navigationLinks = [
  { label: "Home", href: "/" },
  { label: "Countries", href: "/countries" },
  { label: "Recharge", href: "/recharge" },
  { label: "Data Bundles", href: "/data-bundles" },
  { label: "Gift Cards", href: "/gift-cards" },
  { label: "Help", href: "/help" },
];

export default function Navbar() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      const { data } = await supabase.auth.getSession();

      if (!mounted) return;

      setUser(data.session?.user ?? null);
      setLoading(false);
    };

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setSigningOut(false);
      return;
    }

    setMenuOpen(false);
    setUser(null);
    router.replace("/");
    router.refresh();
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <nav className="relative z-50 bg-[#071936] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 md:py-5">

        {/* LOGO */}
        <Link
          href="/"
          onClick={closeMenu}
          className="flex min-w-0 items-center gap-2 sm:gap-3"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 to-blue-600 text-2xl sm:h-11 sm:w-11">
            🌎
          </div>

          <span className="whitespace-nowrap text-lg font-bold tracking-tight sm:text-xl">
            Global<span className="text-blue-400">Recharge</span>
          </span>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <div className="hidden items-center gap-5 text-sm font-medium text-gray-200 lg:flex xl:gap-7">
          {navigationLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap transition hover:text-blue-400"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* DESKTOP ACCOUNT BUTTONS */}
        <div className="hidden items-center gap-3 lg:flex">
          {!loading && user ? (
            <>
              <Link
                href="/dashboard"
                className="whitespace-nowrap rounded-xl border border-white/30 px-4 py-2 text-sm font-semibold transition hover:bg-white/10"
              >
                My Account
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </>
          ) : !loading ? (
            <>
              <Link
                href="/account"
                className="whitespace-nowrap rounded-xl border border-white/30 px-4 py-2 text-sm transition hover:bg-white/10"
              >
                Sign In
              </Link>

              <Link
                href="/account"
                className="whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-sm font-semibold transition hover:opacity-90"
              >
                Create Account
              </Link>
            </>
          ) : (
            <div className="h-9 w-28 animate-pulse rounded-xl bg-white/10" />
          )}
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 transition hover:bg-white/10 lg:hidden"
        >
          {menuOpen ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* MOBILE DROPDOWN MENU */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-white/10 bg-[#071936] px-4 pb-5 pt-3 shadow-xl lg:hidden"
        >
          <div className="flex flex-col">
            {navigationLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="rounded-lg px-3 py-3 text-sm font-medium text-gray-200 transition hover:bg-white/10 hover:text-blue-400"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4">
            {!loading && user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={closeMenu}
                  className="rounded-xl border border-white/30 px-4 py-3 text-center text-sm font-semibold transition hover:bg-white/10"
                >
                  My Account
                </Link>

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3 text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
                >
                  {signingOut ? "Signing out..." : "Sign Out"}
                </button>
              </>
            ) : !loading ? (
              <>
                <Link
                  href="/account"
                  onClick={closeMenu}
                  className="rounded-xl border border-white/30 px-4 py-3 text-center text-sm font-semibold transition hover:bg-white/10"
                >
                  Sign In
                </Link>

                <Link
                  href="/account"
                  onClick={closeMenu}
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3 text-center text-sm font-semibold transition hover:opacity-90"
                >
                  Create Account
                </Link>
              </>
            ) : (
              <div className="h-10 animate-pulse rounded-xl bg-white/10" />
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
