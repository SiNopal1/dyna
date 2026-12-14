import type { Metadata } from "next";
import Link from "next/link";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import "katex/dist/katex.min.css";
import { Navbar, type NavUser } from "@/components/ui/Navbar";
import { createClient } from "@/lib/supabase/server";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Dyna: Gamified Academic Learning Platform",
  description:
    "Master university coursework with active recall quizzes, explanations, AI-assisted question banks, strategic superpowers, and real-time 2-player PvP.",
};

// Neon defaults to pure dark mode unless user explicitly selects light mode
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('dyna-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}else{document.documentElement.classList.add('dark');document.documentElement.classList.remove('light');}}catch(e){document.documentElement.classList.add('dark');}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let navUser: NavUser | null = null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id, username, level, total_xp")
        .eq("id", user.id)
        .single();
      if (profile) {
        navUser = {
          id: profile.id,
          username: profile.username,
          level: profile.level,
          totalXp: profile.total_xp,
        };
      }
    }
  } catch {
    navUser = null;
  }

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${sans.variable} ${mono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh flex flex-col overflow-x-hidden bg-canvas text-ink selection:bg-[#285d49] selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-ink"
        >
          Skip to main content
        </a>
        <Navbar user={navUser} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <footer className="mt-16 border-t border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="font-display text-base font-semibold tracking-tight text-ink">
                Dyna<span className="text-[#cae6dc] light:text-[#285d49]">.</span>{" "}
                <span className="font-sans text-sm font-normal text-ink-muted">
                  Learning comes first. Gamification makes practice stick.
                </span>
              </p>
              <p className="mt-1 font-mono text-xs text-ink-muted">
                Active recall platform · JSON Schema v1.0.0
              </p>
            </div>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-5 text-xs font-medium text-ink-secondary"
            >
              <Link href="/explore" className="hover:text-ink transition-colors duration-150">
                Public Banks
              </Link>
              <Link href="/pvp" className="hover:text-ink transition-colors duration-150">
                PvP Arena
              </Link>
              <Link href="/ai-skill" className="hover:text-ink transition-colors duration-150">
                AI Skill
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
