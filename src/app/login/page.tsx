"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";
  const callbackError = searchParams.get("error") === "auth_callback_failed";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    callbackError
      ? "Email confirmation link expired or could not be verified. Please sign in or request a new link."
      : null,
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(authError.message);
        return;
      }
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      {/* Left: Focused Sign-In Column */}
      <div className="flex flex-col justify-center bg-surface px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <p className="font-display text-xl font-extrabold text-ink">
            Dyna<span className="text-signal">.</span>
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">
            Sign in to your account
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Access your question banks, XP progression, and session history.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-ink">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                className="dyna-input mt-1.5 min-h-11 px-3.5 py-2"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-ink">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="dyna-input mt-1.5 min-h-11 px-3.5 py-2"
              />
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-ink-secondary">
            New to Dyna?{" "}
            <Link
              href="/register"
              className="font-semibold text-brand hover:underline dark:text-[#93bce8]"
            >
              Create an account
            </Link>{" "}
            or{" "}
            <Link href="/explore" className="font-semibold text-ink hover:underline">
              play as guest
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Right: Full-Bleed Edge-to-Edge Editorial Photography */}
      <div className="relative hidden min-h-[420px] overflow-hidden bg-[#14171a] lg:block">
        <img
          src="/images/auth-study-still.jpg"
          alt="Quiet study corner with cloth-bound academic books, a warm brass desk lamp, and afternoon window shadows"
          width={864}
          height={1152}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0f1215]/85 via-[#0f1215]/20 to-transparent"
        />
        <div className="absolute inset-x-10 bottom-10 max-w-md">
          <p className="font-display text-2xl font-bold leading-snug text-[#f7f5f0]">
            Learning comes first. Gamification makes practice stick.
          </p>
          <p className="mt-2 text-sm text-[#e2ddd2]">
            Active recall quizzes, immediate explanations, and live 2-player study duels.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-ink-secondary">Loading sign-in form...</div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
