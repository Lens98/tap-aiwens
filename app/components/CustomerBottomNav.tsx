
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
const mobileLinks = [
  { label: "Dashboard", href: "/dashboard", icon: "⌂" },
  { label: "Recharge", href: "/recharge", icon: "▯" },
  { label: "Transactions", href: "/dashboard/transactions", icon: "▤" },
  { label: "Cards", href: "/dashboard/payment-methods", icon: "▱" },
  { label: "Settings", href: "/dashboard/settings", icon: "⚙" },
];

export default function CustomerBottomNav() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
const [checkingAuth, setCheckingAuth] = useState(true);

useEffect(() => {
  let mounted = true;

  const checkSession = async () => {
    const { data } = await supabase.auth.getSession();

    if (mounted) {
      setIsAuthenticated(!!data.session);
      setCheckingAuth(false);
    }
  };

  checkSession();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    if (mounted) {
      setIsAuthenticated(!!session);
      setCheckingAuth(false);
    }
  });

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);

if (checkingAuth || !isAuthenticated) return null;
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)] pt-2">
        {mobileLinks.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/dashboard" &&
              pathname.startsWith(`${link.href}/`));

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
              <span className="text-2xl leading-6">{link.icon}</span>
              <span className="text-[9px] font-bold sm:text-[10px]">
                {link.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
