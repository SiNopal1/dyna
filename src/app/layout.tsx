import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar, type NavUser } from "@/components/ui/Navbar";
import { createClient } from "@/lib/supabase/server";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Dyna — Gamified Academic Learning Platform",
  description:
    "Master university coursework with active recall quizzes, explanations, AI-assisted question banks, strategic superpowers, and real-time 2-player PvP.",
};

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
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#f7f8fa] text-slate-900">
        <Navbar user={navUser} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-6 text-sm text-slate-600">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="font-medium text-slate-800">
              Dyna — Learning comes first. Gamification makes practice stick.
            </p>
            <p className="text-xs text-slate-500">
              Built for university active recall · JSON Schema v1.0.0
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
