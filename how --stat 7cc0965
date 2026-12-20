
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Mode = "login" | "signup" | "reset";

export default function AppLoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();

      if (!mounted) return;

      const params = new URLSearchParams(window.location.search);

      if (params.get("mode") === "reset") {
        setMode("reset");
        setMessage("Choose a new password for your account.");
      } else if (data.session?.user) {
        router.replace("/dashboard");
      }
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setMessage("Choose a new password for your account.");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  function clearNotices() {
    setMessage("");
    setError("");
  }

  function changeMode(next: Mode) {
    setMode(next);
    setPassword("");
    setConfirmPassword("");
    clearNotices();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearNotices();

    if (
      (mode === "signup" || mode === "reset") &&
      password !== confirmPassword
    ) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        router.replace("/dashboard");
        router.refresh();
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/app-login`,
          },
        });

        if (error) throw error;

        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
        } else {
          setMessage(
            "Account created! Check your email to confirm your account before signing in."
          );
          setMode("login");
          setPassword("");
        }
      }

      if (mode === "reset") {
        const { error } = await supabase.auth.updateUser({ password });

        if (error) throw error;

        setMessage("Your password has been updated successfully.");
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        window.history.replaceState({}, "", "/app-login");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    clearNotices();

    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/app-login?mode=reset`,
        }
      );

      if (error) throw error;

      setMessage("If your account exists, a password-reset link has been sent. Check your inbox.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send the reset email."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex h-[100dvh] min-h-[100dvh] items-center justify-center overflow-hidden bg-gradient-to-b from-[#001b4d] via-[#003b91] to-[#001b4d] px-4 py-2 text-slate-900">

      {/* Decorative world background */}
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <div className="absolute -left-20 top-24 h-80 w-80 rounded-full border border-blue-300" />
        <div className="absolute -right-32 top-48 h-96 w-96 rounded-full border border-blue-300" />
        <div className="absolute bottom-0 left-0 h-48 w-full bg-gradient-to-t from-cyan-400/30 to-transparent" />
      </div>

      <div className="relative z-10 w-full max-w-md">

        {/* Logo and brand */}
        <header className="mb-3 text-center text-white">
          <img
            src="/icon-512.png"
            alt="Tap Aiwens"
            className="mx-auto mb-2 h-16 w-16 rounded-2xl object-contain shadow-xl shadow-blue-950/50"
          />

          <h1 className="text-2xl font-extrabold tracking-tight">
            Tap Aiwens
          </h1>

          <p className="mt-1 text-base font-bold text-yellow-400">
            Global Recharge
          </p>

          <p className="mx-auto mt-1 max-w-sm text-xs leading-4 text-blue-100">
            Recharge phones, send airtime, and buy data bundles worldwide.
          </p>
        </header>

        {/* Login card */}
        <section className="rounded-3xl bg-white p-4 shadow-2xl shadow-black/30 sm:p-6">

          <div className="mb-3 text-center">
            <h2 className="text-3xl font-extrabold text-[#071d49]">
              {mode === "login"
                ? "Welcome Back"
                : mode === "signup"
                  ? "Create Account"
                  : "Reset Password"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {mode === "login"
                ? "Sign in to your Tap Aiwens account"
                : mode === "signup"
                  ? "Join Tap Aiwens and stay connected"
                  : "Choose a new password for your account"}
            </p>
          </div>

          {message && (
            <div className="mb-5 rounded-xl bg-green-50 p-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div role="alert" className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">

            {mode === "signup" && (
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Full name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email address
              </label>

              <div className="flex items-center rounded-2xl border border-slate-300 px-4 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                <span className="mr-3 text-xl">✉</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  autoComplete="email"
                  required
                  disabled={mode === "reset"}
                  className="w-full bg-transparent py-3 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                {mode === "reset" ? "New password" : "Password"}
              </label>

              <div className="flex items-center rounded-2xl border border-slate-300 px-4 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                <span className="mr-3 text-xl">🔒</span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={6}
                  required
                  className="w-full bg-transparent py-4 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-sm font-semibold text-blue-700"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {(mode === "signup" || mode === "reset") && (
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Confirm password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  className="w-full rounded-2xl border border-slate-300 px-4 py-4 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            )}

            {mode === "login" && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={loading}
                  className="text-sm font-semibold text-blue-700"
                >
                  Forgot your password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-blue-700 to-blue-950 py-3 text-base font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "→  Sign In"
                  : mode === "signup"
                    ? "Create an Account"
                    : "Update Password"}
            </button>
          </form>

          {mode === "login" && (
            <>
              <div className="my-6 flex items-center gap-4 text-sm text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                or
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                onClick={() => changeMode("signup")}
                className="w-full rounded-full border-2 border-blue-700 py-3 font-bold text-blue-900 transition hover:bg-blue-50"
              >
                ♙ &nbsp; Create an Account
              </button>
            </>
          )}

          {mode === "signup" && (
            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{" "}
              <button
                onClick={() => changeMode("login")}
                className="font-bold text-blue-700"
              >
                Sign In
              </button>
            </p>
          )}

          {mode === "reset" && (
            <p className="mt-6 text-center text-sm">
              <button
                onClick={() => changeMode("login")}
                className="font-bold text-blue-700"
              >
                Back to Sign In
              </button>
            </p>
          )}

          <div className="mt-7 border-t border-slate-100 pt-5 text-center text-xs text-slate-400">
            🔒 Secure sign-in powered by Tap Aiwens
          </div>
        </section>

        <footer className="mt-7 text-center text-xs text-blue-100/70">
          © 2026 Tap Aiwens. Connecting the world, one recharge at a time.
        </footer>

      </div>
    </main>
  );
}
