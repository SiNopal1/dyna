"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const siteOrigin = (
        process.env.NEXT_PUBLIC_SITE_URL || window.location.origin
      ).replace(/\/$/, "");

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${siteOrigin}/auth/callback`,
          data: {
            username: username.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""),
          },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setNotice(
          "Account created! Check your email inbox for the confirmation link, then sign in.",
        );
      }
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      {/* Left: Focused Registration Column */}
      <div className="flex flex-col justify-center bg-surface px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <p className="font-display text-xl font-extrabold text-ink">
            Dyna<span className="text-signal">.</span>
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Build custom question banks, import AI-generated JSON packs, and track XP and levels.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
            >
              {error}
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="mt-5 rounded-lg border border-[#bbf7d0] bg-[#ecfdf3] px-3.5 py-2.5 text-sm text-[#14532d] dark:border-[#166534] dark:bg-[#0f291c] dark:text-[#bbf7d0]"
            >
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-ink">
                Username
              </label>
              <input
                id="username"
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a username"
                className="dyna-input mt-1.5 min-h-11 px-3.5 py-2"
              />
            </div>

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
                Password <span className="font-normal text-ink-muted">(min 6 characters)</span>
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="dyna-input mt-1.5 min-h-11 px-3.5 py-2"
              />
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {loading ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-ink-secondary">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-brand hover:underline dark:text-[#93bce8]"
            >
              Sign in
            </Link>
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
            Build your own study library, one question bank at a time.
          </p>
          <p className="mt-2 text-sm text-[#e2ddd2]">
            Create custom question banks, import JSON packs, and track XP as you revise.
          </p>
        </div>
      </div>
    </div>
  );
}
