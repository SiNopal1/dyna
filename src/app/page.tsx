import Link from "next/link";
import { ArrowRight, BookCheck, FileJson, ShieldCheck, Sparkles, Swords, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui/Card";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: featuredBanks } = await supabase
    .from("question_banks")
    .select("id, title, description, share_code, question_count, author_label")
    .eq("visibility", "PUBLIC")
    .gt("question_count", 0)
    .order("updated_at", { ascending: false })
    .limit(3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <Badge tone="blue" className="mb-4">
            Active Recall · Academic Quiz Platform
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.1]">
            Turn lecture notes into deliberate practice that sticks.
          </h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-slate-600 sm:text-lg">
            Dyna pairs explanation-first quizzes with strategic superpowers, XP progression, and
            real-time 2-player PvP. Play public sets immediately as a guest, or sign in to build
            keyword-organized question banks and import AI-generated JSON packs.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/explore"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              Play public quizzes
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={user ? "/dashboard" : "/register"}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-base font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {user ? "Open dashboard" : "Create free account"}
            </Link>
            <Link
              href="/ai-skill"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Download AI Skill
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Sample Learning Loop
              </span>
              <Badge tone="emerald">Immediate Feedback</Badge>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-semibold text-slate-900">1. Bring your study notes</p>
                <p className="mt-1 text-slate-600">
                  Use Dyna&apos;s downloadable Markdown AI Skill with any chatbot to convert PDFs or
                  slides into a validated JSON question pack—zero API keys needed.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-semibold text-slate-900">2. Practice with strategy</p>
                <p className="mt-1 text-slate-600">
                  Multiple Choice, Multiple Selection (with fair partial credit), and True/False—plus
                  stackable Streak Boost, Double Points, and 15s Score Boost.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-semibold text-slate-900">3. Close knowledge gaps</p>
                <p className="mt-1 text-slate-600">
                  Every answer shows a clear explanation, and each summary highlights missed concepts
                  to review next.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <FileJson className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900">AI Skill + JSON Import</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Download our standalone AI Skill, generate Schema v1.0.0 JSON in your favorite AI chat,
            and preview questions before saving.
          </p>
        </Card>
        <Card>
          <Zap className="h-5 w-5 text-amber-600" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Free Superpowers</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Activate Streak Boost, Double Points, and 15s Score Boost simultaneously with
            independent question cooldowns.
          </p>
        </Card>
        <Card>
          <Swords className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Synchronized 2P PvP</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Share a 6-character room code to duel a classmate on the exact same questions in real
            time with server-authoritative scoring.
          </p>
        </Card>
        <Card>
          <ShieldCheck className="h-5 w-5 text-slate-800" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Flexible Organization</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Organize banks with custom keywords and choose Public, Unlisted (direct link), or
            Private visibility.
          </p>
        </Card>
      </section>

      {featuredBanks && featuredBanks.length > 0 && (
        <section className="mt-14">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-950">Ready to Play Now</h2>
              <p className="text-sm text-slate-600">
                No sign-in required for public question banks.
              </p>
            </div>
            <Link
              href="/explore"
              className="text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              Browse all banks →
            </Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {featuredBanks.map((bank) => (
              <Card key={bank.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="slate">{bank.question_count} questions</Badge>
                    <span className="text-xs text-slate-500">{bank.author_label || "Dyna"}</span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{bank.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                    {bank.description || "Academic practice set."}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-2">
                  <Link
                    href={`/play/${bank.id}`}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    <BookCheck className="h-4 w-4" aria-hidden="true" />
                    Start quiz
                  </Link>
                  <Link
                    href={`/b/${bank.share_code}`}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
