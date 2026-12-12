"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  FileCode2,
  LayoutDashboard,
  LogOut,
  Menu,
  Swords,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export interface NavUser {
  id: string;
  username: string;
  level: number;
  totalXp: number;
}

export function Navbar({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = [
    { href: "/explore", label: "Public Banks", icon: Compass },
    { href: "/pvp", label: "PvP Arena", icon: Swords },
    { href: "/ai-skill", label: "AI Skill", icon: FileCode2 },
    ...(user
      ? [
          { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
          { href: "/profile", label: "Profile", icon: User },
        ]
      : []),
  ];

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-6 lg:gap-8">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded px-1 font-display text-xl font-semibold tracking-tight text-ink"
          >
            Dyna<span className="text-[#cae6dc] light:text-[#285d49]">.</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded px-3 py-2 text-sm transition-colors duration-150 ${
                    active
                      ? "bg-subtle font-semibold text-ink border border-line-strong"
                      : "font-medium text-ink-secondary hover:bg-subtle hover:text-ink border border-transparent"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? "text-[#cae6dc] light:text-[#285d49]" : ""}`}
                    aria-hidden="true"
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle />

          {user ? (
            <>
              <Link
                href="/profile"
                className="flex min-h-10 items-center gap-2 rounded border border-line-strong bg-surface px-3 text-sm transition-colors duration-150 hover:border-[#285d49]"
              >
                <span className="font-medium text-ink max-w-28 truncate">{user.username}</span>
                <span className="rounded-full bg-[#285d49] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  Lv.{user.level}
                </span>
                <span className="font-mono text-xs font-semibold text-[#cae6dc] light:text-[#285d49] tabular-nums">
                  {user.totalXp} XP
                </span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Sign out"
                className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line-strong bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden lg:inline">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-10 items-center rounded px-3.5 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors duration-150 hover:bg-brand-hover"
              >
                Create free account
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded border border-line-strong bg-surface px-2.5 text-xs font-semibold text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink active:scale-[0.98]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>{mobileOpen ? "Close" : "Menu"}</span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2.5 rounded px-3.5 text-sm transition-colors duration-150 ${
                    active
                      ? "bg-subtle font-semibold text-ink border border-line-strong"
                      : "font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-line pt-4">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{user.username}</p>
                  <p className="font-mono text-xs text-ink-secondary">
                    Level {user.level} · {user.totalXp} XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded border border-line-strong bg-surface px-3.5 text-sm font-medium text-ink-secondary hover:bg-subtle"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center justify-center rounded border border-line-strong bg-surface text-sm font-semibold text-ink hover:bg-subtle"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-ink hover:bg-brand-hover"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
