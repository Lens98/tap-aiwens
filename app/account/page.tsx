"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import { supabase } from "../../lib/supabase";
import type { User } from "@supabase/supabase-js";

type Mode = "login" | "signup" | "reset";

export default function AccountPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setError(error.message);
        return;
      }

     setUser(data.session?.user ?? null);

const params = new URLSearchParams(window.location.search);

if (params.get("mode") === "reset") {
  setMode("reset");
  setMessage("Choose a new password for your account.");
} else if (data.session?.user) {
  router.replace("/dashboard");
}
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      setUser(session?.user ?? null);

      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setMessage("Choose a new password for your account.");
        setError("");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const clearNotices = () => {
    setMessage("");
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearNotices();

    if (mode === "signup" && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (mode === "reset" && password !== confirmPassword) {
      setError("Your new passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/account`,
          },
        });

        if (signUpError) throw signUpError;

        if (data.session) {
          setUser(data.user);
          setMessage("Your account was created successfully. You are now signed in.");
        } else {
          setMessage(
            "Your registration was received. Check your email for the confirmation link before signing in."
          );
          setMode("login");
          setPassword("");
          setConfirmPassword("");
        }
      } else if (mode === "login") {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (signInError) throw signInError;

        setUser(data.user);
setMessage("You are signed in successfully.");

router.push("/dashboard");
router.refresh();
      } else {
        const { error: updateError } = await supabase.auth.updateUser({
          password,
        });

        if (updateError) throw updateError;

        setMessage("Your password has been updated. You can now use your new password.");
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        window.history.replaceState({}, "", "/account");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    clearNotices();

    if (!email.trim()) {
      setError("Enter your email address first, then select Forgot password.");
      return;
    }

    setLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/account?mode=reset`,
        }
      );

      if (resetError) throw resetError;

      setMessage(
        "If an account exists for that email, a password-reset link will be sent. Check your inbox."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't send the reset email.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    clearNotices();
    setLoading(true);

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError(signOutError.message);
    } else {
      setUser(null);
      setPassword("");
      setMessage("You have signed out.");
    }

    setLoading(false);
  };

  const changeMode = (nextMode: Mode) => {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    clearNotices();
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-blue-900 px-5 py-16 md:px-10 md:py-24">
        <div className="absolute -left-32 top-10 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
          <div className="text-white">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-white/10 px-4 py-2 text-sm text-blue-200">
              <span>🌍</span>
              <span>Global connections made simple</span>
            </div>

            <h1 className="mt-8 max-w-xl text-4xl font-bold leading-tight md:text-6xl">
              Your world.
              <span className="block text-blue-400">Your connections.</span>
              <span className="block">One account.</span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-blue-100/80">
              Stay connected to the people who matter. Manage your recharges,
              track your orders, and enjoy a simpler way to send mobile credit
              around the world.
            </p>

            <div className="mt-10 space-y-5">
              {[
                {
                  icon: "🌐",
                  title: "Recharge worldwide",
                  description: "Send mobile credit across borders.",
                },
                {
                  icon: "⚡",
                  title: "Simple and convenient",
                  description: "A streamlined recharge experience.",
                },
                {
                  icon: "🔐",
                  title: "Account management",
                  description: "Your account and orders in one place.",
                },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-2xl">
                    {item.icon}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{item.title}</p>
                    <p className="mt-1 text-sm text-blue-200/70">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 flex items-center gap-3 text-sm text-blue-200/70">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              <span>Connecting families and friends around the world.</span>
            </div>
          </div>

          <div className="w-full">
            <div className="rounded-[2rem] border border-white/10 bg-white p-6 shadow-2xl shadow-black/20 sm:p-10">
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-3xl text-white shadow-lg shadow-blue-500/30">
                  🌎
                </div>

                <h2 className="mt-5 text-3xl font-bold tracking-tight">
                  {user
                    ? "Your Tap Aiwens account"
                    : mode === "login"
                      ? "Welcome back"
                      : mode === "signup"
                        ? "Join Tap Aiwens"
                        : "Reset your password"}
                </h2>

                <p className="mt-3 text-sm text-slate-500">
                  {user
                    ? "You are securely signed in."
                    : mode === "login"
                      ? "Sign in to continue to your account"
                      : mode === "signup"
                        ? "Create an account to get started"
                        : "Enter and confirm your new password"}
                </p>
              </div>

              {message && (
                <div
                  role="status"
                  className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
                >
                  {message}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {user ? (
                <div className="mt-8 space-y-5">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Signed in as
                    </p>
                    <p className="mt-1 break-all font-semibold text-slate-800">
                      {user.email}
                    </p>
                    {typeof user.user_metadata?.full_name === "string" && (
                      <p className="mt-1 text-sm text-slate-500">
                        {user.user_metadata.full_name}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={loading}
                    className="w-full rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? "Please wait..." : "Sign Out"}
                  </button>
                </div>
              ) : (
                <>
                  {mode !== "reset" && (
                    <div className="mt-8 flex rounded-2xl bg-slate-100 p-1.5">
                      <button
                        type="button"
                        onClick={() => changeMode("login")}
                        className={`w-1/2 rounded-xl py-3 text-sm font-semibold transition ${
                          mode === "login"
                            ? "bg-white text-blue-700 shadow-sm"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => changeMode("signup")}
                        className={`w-1/2 rounded-xl py-3 text-sm font-semibold transition ${
                          mode === "signup"
                            ? "bg-white text-blue-700 shadow-sm"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  )}

                  <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
                    {mode === "signup" && (
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          Full name
                        </label>
                        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                          <span className="mr-3 text-lg">👤</span>
                          <input
                            type="text"
                            placeholder="Enter your full name"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            required
                            autoComplete="name"
                            className="w-full bg-transparent py-4 outline-none"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Email address
                      </label>
                      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                        <span className="mr-3 text-lg">✉️</span>
                        <input
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          required
                          autoComplete="email"
                          className="w-full bg-transparent py-4 outline-none"
                          disabled={mode === "reset"}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        {mode === "reset" ? "New password" : "Password"}
                      </label>
                      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                        <span className="mr-3 text-lg">🔒</span>
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder={
                            mode === "reset"
                              ? "Enter your new password"
                              : "Enter your password"
                          }
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          required
                          minLength={6}
                          autoComplete={
                            mode === "login" ? "current-password" : "new-password"
                          }
                          className="w-full bg-transparent py-4 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="ml-2 text-sm font-medium text-blue-700"
                        >
                          {showPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                      {(mode === "signup" || mode === "reset") && (
                        <p className="mt-2 text-xs text-slate-400">
                          Minimum 6 characters.
                        </p>
                      )}
                    </div>

                    {(mode === "signup" || mode === "reset") && (
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          Confirm password
                        </label>
                        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                          <span className="mr-3 text-lg">🔐</span>
                          <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Confirm your password"
                            value={confirmPassword}
                            onChange={(event) =>
                              setConfirmPassword(event.target.value)
                            }
                            required
                            minLength={6}
                            autoComplete="new-password"
                            className="w-full bg-transparent py-4 outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {mode === "login" && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          disabled={loading}
                          className="text-sm font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-60"
                        >
                          Forgot password?
                        </button>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="group w-full rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading
                        ? "Please wait..."
                        : mode === "login"
                          ? "Sign In to Your Account"
                          : mode === "signup"
                            ? "Create My Account"
                            : "Update Password"}
                      {!loading && <span className="ml-2">→</span>}
                    </button>
                  </form>

                  {mode === "reset" ? (
                    <div className="mt-7 text-center text-sm text-slate-500">
                      <button
                        type="button"
                        onClick={() => changeMode("login")}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        Back to sign in
                      </button>
                    </div>
                  ) : (
                    <div className="mt-7 text-center text-sm text-slate-500">
                      {mode === "login" ? (
                        <>
                          New to Tap Aiwens?{" "}
                          <button
                            type="button"
                            onClick={() => changeMode("signup")}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            Create an account
                          </button>
                        </>
                      ) : (
                        <>
                          Already have an account?{" "}
                          <button
                            type="button"
                            onClick={() => changeMode("login")}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            Sign in
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="mt-8 border-t border-slate-100 pt-6">
                <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                  <span>🔒</span>
                  <span>Your sign-in is handled securely by Supabase.</span>
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-blue-200/60">
              Global connections, one account.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
        © 2026 Tap Aiwens. Connecting the world, one recharge at a time.
      </footer>
    </main>
  );
}
